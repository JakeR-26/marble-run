import type { MarbleLook, PlayerInfo, RaceResult, SessionLike, SimEvent, Track, Transport } from '../types.ts';
import { DT, HOST_ID, IN_ALL, MAX_PLAYERS, MAX_RACES, STATUS, STEER_DEFAULT, TICK_RATE } from '../types.ts';
import { F, SIZE_IDS, STRIDE, World, hopHeight, rechargeTime, steerForce } from '../sim/world.ts';
import { botInput } from '../sim/bot.ts';
import { TrackIndex } from '../track/query.ts';
import { getTrack, trackIds } from '../track/tracks/index.ts';
import { CATALOG } from '../track/tracks/catalog.ts';
import { randomLook, sanitizeLook } from '../render/skins.ts';
import * as P from './protocol.ts';
import type { Award, MatchState, RaceInfo, Snapshot } from './protocol.ts';
import { Ratings, packRatings, unpackRatings } from './ratings.ts';
import type { Sheet } from './ratings.ts';
export { isDouble, matchOf, nextTrackId } from './protocol.ts';

export interface SessionOptions {
  name: string; look: MarbleLook;
  /** Secret that proves "I am the same player" when rejoining. Default: kept in sessionStorage, so a reload gets the marble back. */
  token?: string;
  /** Start with voting on the tracks (host). */
  vote?: boolean;
  /** The track ratings known here. Default: a fresh set that nobody keeps. */
  ratings?: Ratings;
  /** The lobby as it was before the host refreshed the page. */
  setup?: Setup;
  /** Source of randomness for the starting order, bots, looks and the first line-up (tests). */
  rand?: () => number;
}
/** What the host has set up, as plain data, to open the same lobby again. May come from another version of the game. */
export interface Setup { voting?: boolean; rounds?: number; knockout?: boolean; koWish?: number; hand?: string[]; ballot?: string[]; raced?: string[]; bots?: number; steer?: number; hop?: number; dash?: number; banned?: string[] }
export function createSession(transport: Transport, o: SessionOptions): SessionLike { return transport.isHost ? new HostSession(transport, o) : new ClientSession(transport, o); }

/** Does marble i take part in the current race? Others are parked far away: do not draw, list or follow them. */
export function isActive(session: SessionLike, i: number): boolean {
  if (!session.world || i < 0 || i >= MAX_PLAYERS) return false;
  return session instanceof Base ? !!(session.race!.mask & (1 << i)) : true;
}

const NO_VOTES: number[] = new Array(MAX_PLAYERS).fill(-1), ALL_IN: number[] = new Array(MAX_PLAYERS).fill(0), LATE = 99;
const N = MAX_PLAYERS, RATE = TICK_RATE / 1000; // ticks per ms
const COUNTDOWN = (P.PREVIEW + 3.5) * TICK_RATE, LINGER = 2 * TICK_RATE, STRAGGLERS = 6 * TICK_RATE; // once all people are home: how long the bots get
const SNAP_EVERY = 4; // ticks, = 30 Hz
const MAX_STALL = 500; // ms of simulation made up after a stall
const RESIM_BUDGET = 40; // ticks per frame
const SMOOTH = 0.1; // s, time constant of the correction offset
const SNAP_DIST = 4;
const KEEP = 128, KEEP_MASK = KEEP - 1; // ticks of history

const indexes = new WeakMap<Track, TrackIndex>();
export function indexOf(t: Track): TrackIndex { let x = indexes.get(t); if (!x) indexes.set(t, (x = new TrackIndex(t))); return x; }
const load = (id: string): Track | null => { try { return getTrack(id); } catch { return null; } };

/** One tick for all marbles, the same on host and clients. Inputs of people must be in w.inputs already; bots are computed here. */
function advance(w: World, race: RaceInfo, bots: number) {
  const k = w.tick + 1;
  for (let i = 0; i < N; i++) {
    const bit = 1 << i;
    if (!(race.mask & bit)) park(w, i);
    else if (bots & bit && (k & 3) === 0) { const st = w.s[i * STRIDE + F.STATUS]; w.inputs[i] = st === STATUS.RACING || st === STATUS.FALLING ? botInput(w, i, race.skill[i]) : 0; }
  }
  w.step();
}
/** Unused marbles sit apart from each other, far from the track, and sort last in World.order(). */
function park(w: World, i: number) {
  const s = w.s, o = i * STRIDE; s.fill(0, o, o + STRIDE);
  s[o + F.X] = 1e5 + i * 64; s[o + F.Y] = 1e4; s[o + F.STATUS] = STATUS.FINISHED; s[o + F.FINISH] = 2e9; s[o + F.GHOST] = 1; w.inputs[i] = 0;
}

/** Shows each event once, although prediction and re-simulation may produce it several times at slightly different ticks. */
const EV = ['hit', 'land', 'wall', 'peg', 'bumper', 'pad', 'hop', 'dash', 'fall', 'respawn', 'shortcut', 'finish', 'go'];
class EventGate {
  private at = new Int32Array(EV.length * N * (N + 1)).fill(-1e6);
  reset() { this.at.fill(-1e6); }
  pass(e: SimEvent): boolean {
    const t = EV.indexOf(e.type); if (t < 0) return true;
    let a = e.i, b = 0; if (e.type === 'hit') { a = Math.min(e.i, e.j); b = Math.max(e.i, e.j) + 1; }
    const k = (t * N + a) * (N + 1) + b, gap = t >= 10 ? 1e5 : t >= 7 ? 100 : 24;
    if (Math.abs(e.tick - this.at[k]) < gap) return false; this.at[k] = e.tick; return true;
  }
}

abstract class Base implements SessionLike {
  state: MatchState; mySlot = -1; world: World | null = null; track: Track | null = null;
  abstract readonly isHost: boolean;
  /** Current race, or null in the lobby. */
  race: RaceInfo | null = null;
  onEvent: (e: SimEvent) => void = () => {}; onChange: () => void = () => {};
  onEmote: (slot: number, emote: number) => void = () => {}; onClosed: (message: string) => void = () => {}; onMismatch: () => void = () => {};
  readonly ratings: Ratings;
  protected readonly net: Transport; protected readonly rand: () => number; protected token: string;
  protected bits = 0; protected last = -1; protected closed = false;
  /** Shown time in ticks. The picture lies between world.tick-1 and world.tick. */
  protected simT = 0;
  protected prev = new Float64Array(N * 7); // pose one tick ago: x,y,z,q
  protected off = new Float64Array(N * 3); // visual offset that hides corrections
  protected gate = new EventGate();
  private emoteAt = -1e9;

  constructor(net: Transport, o: SessionOptions) {
    this.net = net; this.ratings = o.ratings ?? new Ratings(); this.rand = o.rand ?? Math.random; this.token = P.validToken(o.token) || savedToken();
    this.state = { skips: [], phase: 'lobby', code: net.code, playlist: trackIds().slice(0, 1), voting: false, ballot: [], votes: NO_VOTES, drawn: -1, knockout: false, out: ALL_IN, cuts: 0, trackId: trackIds()[0] ?? '', bots: 6, steer: STEER_DEFAULT, hop: STEER_DEFAULT, dash: STEER_DEFAULT, rounds: 1, round: 1, players: [], results: [], won: [], awards: [], places: [] };
  }

  raceTime(): number { return this.race && this.world ? (this.world.tick - 1 + this.alpha() - this.race.start) * DT : 0; }
  setInput(bits: number) { this.bits = bits & IN_ALL; }
  protected alpha(): number { const a = this.simT - this.world!.tick; return a > 0 ? (a < 1 ? a : 1) : 0; }

  pose(i: number, out: Float32Array): void {
    const w = this.world;
    if (!w || i < 0 || i >= N || !(this.race!.mask & (1 << i))) { out.fill(0, 0, 10); out[1] = -1e4; out[6] = 1; return; }
    const a = this.alpha(), b = 1 - a, s = w.s, o = i * STRIDE, p = this.prev, j = i * 7, q = w.q, k = i * 4;
    out[0] = p[j] * b + s[o] * a + this.off[i * 3]; out[1] = p[j + 1] * b + s[o + 1] * a + this.off[i * 3 + 1]; out[2] = p[j + 2] * b + s[o + 2] * a + this.off[i * 3 + 2];
    const c = p[j + 3] * q[k] + p[j + 4] * q[k + 1] + p[j + 5] * q[k + 2] + p[j + 6] * q[k + 3] < 0 ? -a : a;
    const x = p[j + 3] * b + q[k] * c, y = p[j + 4] * b + q[k + 1] * c, z = p[j + 5] * b + q[k + 2] * c, v = p[j + 6] * b + q[k + 3] * c, l = 1 / (Math.hypot(x, y, z, v) || 1);
    out[3] = x * l; out[4] = y * l; out[5] = z * l; out[6] = v * l; out[7] = s[o + F.VX]; out[8] = s[o + F.VY]; out[9] = s[o + F.VZ];
  }

  /** Remember the pose before a tick, and do not interpolate across a teleport afterwards. */
  protected remember(w: World) { const p = this.prev; for (let i = 0; i < N; i++) { const o = i * STRIDE, j = i * 7, k = i * 4; p[j] = w.s[o]; p[j + 1] = w.s[o + 1]; p[j + 2] = w.s[o + 2]; p[j + 3] = w.q[k]; p[j + 4] = w.q[k + 1]; p[j + 5] = w.q[k + 2]; p[j + 6] = w.q[k + 3]; } }
  protected noTeleport(w: World) { const p = this.prev; for (let i = 0; i < N; i++) { const o = i * STRIDE, j = i * 7, x = w.s[o] - p[j], y = w.s[o + 1] - p[j + 1], z = w.s[o + 2] - p[j + 2]; if (x * x + y * y + z * z > 1.5) { p[j] = w.s[o]; p[j + 1] = w.s[o + 1]; p[j + 2] = w.s[o + 2]; this.off[i * 3] = this.off[i * 3 + 1] = this.off[i * 3 + 2] = 0; } } }

  /** False if the track is unknown here. */
  protected build(race: RaceInfo): World | null {
    const t = load(race.track); if (!t) return null;
    const w = new World(t, N, indexOf(t)); w.startTick = race.start; w.steer = steerForce(race.steer); w.hopUp = hopHeight(race.hop); w.recharge = rechargeTime(race.dash);
    for (let i = 0; i < N; i++) w.setSize(i, SIZE_IDS[race.sizes[i]]);
    for (let i = 0; i < N; i++) if (race.mask & (1 << i)) w.place(i, race.grid[i]); else park(w, i);
    return w;
  }
  protected enter(race: RaceInfo, w: World) { this.race = race; this.world = w; this.track = w.track; this.simT = w.tick; this.off.fill(0); this.gate.reset(); this.remember(w); }
  protected exit() { this.race = null; this.world = null; this.track = null; }
  protected show(e: SimEvent) {
    if (!this.race || (e.type !== 'go' && !(this.race.mask & (1 << e.i))) || !this.gate.pass(e)) return;
    this.onEvent(e);
  }
  private warm = ''; private warmId = ''; private warmAt = 0;
  /** Build the next track while nobody is racing (lobby and results), so that the countdown starts without a hitch. Waits for the choice, and the first seconds of the results, to settle. */
  protected prepare(now: number) {
    if (this.world && this.state.phase !== 'results') return;
    const id = P.nextTrackId(this.state) ?? (this.state.voting ? '' : this.state.playlist[0]); if (!id || id === this.warm) return;
    if (id !== this.warmId) { this.warmId = id; this.warmAt = now + (this.world ? 1200 : 250); }
    if (now < this.warmAt) return; this.warm = id; const t = load(id); if (t) indexOf(t);
  }
  protected patch(p: Partial<MatchState>) { this.state = { ...this.state, ...p }; this.onChange(); }
  protected end(message: string) { if (this.closed) return; this.closed = true; this.exit(); this.net.close(); this.onClosed(message); }
  protected canEmote(n: number): boolean { if (this.closed || !Number.isInteger(n) || n < 0 || n >= P.EMOTES || this.mySlot < 0 || this.last - this.emoteAt < 700) return false; this.emoteAt = this.last; return true; }

  abstract update(now: number): void;
  abstract setName(name: string): void; abstract setLook(look: MarbleLook): void; abstract setReady(r: boolean): void; abstract emote(n: number): void; abstract vote(track: string): void; abstract leave(): void;
  rate(track: string, stars: number) { const sheet = this.closed ? null : this.ratings.rate(track, stars); if (!sheet) return; this.tellRatings([sheet]); this.onChange(); }
  /** Pass ratings on to the others in the room. */
  protected abstract tellRatings(sheets: Sheet[]): void;
  /** The state after this vote, or null if it changes nothing or cannot be cast now. */
  protected ticked(slot: number, track: string): number[] | null {
    const s = this.state, k = s.ballot.indexOf(track); if (this.closed || k < 0 || slot < 0 || s.votes[slot] === k || s.drawn >= 0 || (s.phase !== 'lobby' && s.phase !== 'results')) return null;
    const votes = s.votes.slice(); votes[slot] = k; return votes;
  }
  setPlaylist(_ids: string[]) {} setVoting(_on: boolean) {} setRounds(_n: number) {} setKnockout(_on: boolean) {} setBots(_n: number) {} setFeel(_f: { steer?: number; hop?: number; dash?: number }) {} start() {} next() {} toLobby() {} kick(_slot: number) {}
}

function savedToken(): string {
  const make = () => { let t = ''; for (const b of crypto.getRandomValues(new Uint8Array(12))) t += (b % 36).toString(36); return t; };
  try { const k = 'marble-run-token', old = P.validToken(sessionStorage.getItem(k)); if (old) return old; const t = make(); sessionStorage.setItem(k, t); return t; } catch { return make(); }
}

/** ------------------------------------------------------------------ host ------------------------------------------------------------------ */

const BOT_NAMES = ['Bonk', 'Wobbles', 'Dizzy', 'Pebble', 'Skidmark', 'Turbo Ted', 'Clonk', 'Gutterball', 'Sir Rolls', 'Bumbles', 'Zoomer', 'Oops', 'Rollo', 'Nudge', 'Marbellous', 'Big Dave', 'Pinball', 'Whoopsie', 'Jawbreaker', 'Lost One'];

/** Allows `cap` at once and `perSec` in the long run. */
class Bucket { n: number; readonly cap: number; readonly perSec: number; constructor(cap: number, perSec: number) { this.n = this.cap = cap; this.perSec = perSec; } fill(ms: number) { this.n = Math.min(this.cap, this.n + (ms * this.perSec) / 1000); } take(): boolean { if (this.n < 1) return false; this.n--; return true; } }

class Peer {
  readonly id: string; readonly slot: number;
  silent = 0; /** how often it wanted to compare ratings */ compared = 0; pending: P.Hello | null = null;
  messages = new Bucket(40, 20); profiles = new Bucket(4, 3); emotes = new Bucket(3, 1);
  private bits = new Uint8Array(256); private stamp = new Int32Array(256).fill(-1);
  private newest = -1; private held = 0; margin = 127;
  constructor(id: string, slot: number) { this.id = id; this.slot = slot; }
  resetInput() { this.stamp.fill(-1); this.newest = -1; this.held = 0; this.margin = 127; }
  receive(d: Uint8Array, raceId: number, tick: number) {
    const top = P.inputTick(d, raceId); if (top < 0 || top > tick + 1e5) return;
    if (top <= this.newest && top > this.newest - 60) return; // old news (much older = the client has set its clock back)
    for (let b = 0; b < P.HISTORY; b++) { const k = top - b; if (k > tick && k <= tick + 240) { this.stamp[k & 255] = k; this.bits[k & 255] = P.inputBits(d, b); } }
    this.newest = top; this.held = P.inputBits(d, 0);
  }
  /** Input for the step that ends on tick k. Late inputs: hold the last known one, but not for ever. */
  input(k: number): number {
    if (this.newest < 0) return 0;
    const early = this.newest - k; this.margin = Math.min(this.margin, Math.max(-127, Math.min(126, early)));
    return this.stamp[k & 255] === k ? this.bits[k & 255] : early < -60 ? 0 : this.held;
  }
}

/** What a marble has done in this match, for the awards. */
class Tally { races = 0; falls = 0; missed = 0; knocks = 0; cut = 0; cutRace = 0; }

export class HostSession extends Base {
  /** consecutive seeds give a varied field */
  private botSeed = Math.floor(Math.random() * 1e6);
  readonly isHost = true;
  private peers = new Map<string, Peer>(); private refused = new Set<string>(); private banned = new Set<string>();
  /** Connected but not playing (said nothing yet, or were refused): ms until we hang up. Each one occupies a seat in the transport. */
  private guests = new Map<string, number>();
  private tokens: string[] = new Array(N).fill(''); private bank = new Map<string, number>(); // cup points of people who left
  private bySlot: (Peer | null)[] = new Array(N).fill(null);
  private botMask = 0; private raceId = 0; private tally = Array.from({ length: N }, () => new Tally()); private wins: Award[] = [];
  private dirty = false; private urgent = false; private roomAt = -1e9; private pingAt = 0; private snapTick = 0;
  private firstFinish = -1; private allDone = -1; private finished = 0;
  private snap: Snapshot = P.newSnapshot(); private skips: P.Cut[] = []; private chain = new Map<number, P.Cut>();
  private bucket = new Bucket(5, 4);
  private hand: string[] = []; private raced: string[] = []; // the host's own line-up, also while voting is on; what was raced lately
  private koWish = P.KO_RACES; private field = N; // races the host wants in a knockout; how many started it

  constructor(net: Transport, o: SessionOptions) {
    super(net, o); this.mySlot = 0; this.tokens[0] = this.token;
    this.state.players = [{ slot: 0, name: P.sanitizeName(o.name), look: sanitizeLook(o.look), bot: false, host: true, ready: false, points: 0, ping: 0, connected: true }];
    const mix = P.mixTracks(4, this.rand, CATALOG.filter((c) => trackIds().includes(c.id)), ['short', 'medium', 'medium', 'long']); if (mix.length) this.state = { ...this.state, playlist: mix, trackId: mix[0], rounds: mix.length };
    this.hand = this.state.playlist; if (o.vote) this.state = { ...this.state, ...this.poll() };
    if (o.setup) this.restore(o.setup);
    this.fillBots(); if (o.setup) this.state = { ...this.state, ...this.fit({}) };
    net.onMessage = (from, d) => { if (!this.closed && d instanceof Uint8Array && d.length) this.receive(from, d); };
    net.onJoin = (peer) => { if (!this.peers.has(peer)) this.guests.set(peer, 20000); };
    net.onLeave = (peer) => { this.refused.delete(peer); this.guests.delete(peer); this.drop(peer); };
    net.onClosed = (m) => this.end(m);
  }
  get setup(): Setup {
    const s = this.state; return { voting: s.voting, rounds: s.rounds, knockout: s.knockout, koWish: this.koWish, hand: this.hand, ballot: s.phase === 'lobby' ? s.ballot : [], raced: this.raced, bots: s.bots, steer: s.steer, hop: s.hop, dash: s.dash, banned: [...this.banned] };
  }
  private restore(u: Setup) {
    const s = this.state, texts = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []), hand = P.cleanPlaylist(u.hand); if (hand.length) this.hand = hand;
    this.raced = texts(u.raced).slice(-24); this.banned = new Set(texts(u.banned)); this.koWish = P.int(u.koWish, 1, MAX_RACES, this.koWish);
    this.state = { ...s, knockout: u.knockout === true, bots: P.int(u.bots, 0, N, s.bots), steer: P.unit(u.steer, s.steer), hop: P.unit(u.hop, s.hop), dash: P.unit(u.dash, s.dash) };
    const ballot = P.cleanPlaylist(u.ballot);
    this.state = { ...this.state, ...(u.voting === false ? { voting: false, playlist: this.hand, trackId: this.hand[0], rounds: this.hand.length, ballot: [], votes: NO_VOTES, drawn: -1 } : { ...this.poll(), rounds: P.int(u.rounds, 1, MAX_RACES, s.rounds), ...(ballot.length === P.BALLOT ? { ballot } : {}) }) };
  }
  private hangUp(peer: string) { this.guests.delete(peer); (this.net as Transport & { kick?: (peer: string) => void }).kick?.(peer); }

  /** ---- players ---- */
  protected override patch(p: Partial<MatchState>, urgent = false) { this.dirty = true; if (urgent) this.urgent = true; super.patch(this.fit(p)); }
  /** In the lobby the length of a knockout follows the size of the field. */
  private fit(p: Partial<MatchState>): Partial<MatchState> {
    const s = { ...this.state, ...p }; if (!s.knockout || s.phase !== 'lobby') return p;
    const [min, max] = P.koRounds(s.players.length), rounds = Math.max(min, Math.min(max, this.koWish)); if (s.voting) return { ...p, rounds };
    if (this.hand.length < rounds) this.hand = [...this.hand, ...P.mixTracks(rounds - this.hand.length, this.rand, CATALOG.filter((c) => trackIds().includes(c.id) && !this.hand.includes(c.id)), undefined, this.hand)];
    return { ...p, rounds, playlist: this.hand.slice(0, rounds), trackId: this.hand[0] };
  }
  private player(slot: number): PlayerInfo | undefined { return this.state.players.find((p) => p.slot === slot); }
  private setPlayer(slot: number, p: PlayerInfo | null) { const l = this.state.players.filter((x) => x.slot !== slot); if (p) l.push(p); l.sort((a, b) => a.slot - b.slot); this.state = { ...this.state, players: l }; this.dirty = true; this.botMask = 0; for (const x of l) if (x.bot) this.botMask |= 1 << x.slot; }
  private unique(name: string, slot: number): string {
    const used = new Set(this.state.players.filter((p) => p.slot !== slot).map((p) => p.name.toLowerCase())); let out = name;
    for (let k = 2; used.has(out.toLowerCase()); k++) out = P.sanitizeName(name.slice(0, 13)) + ' ' + k;
    return out;
  }
  /** Forget people who have gone, then add or remove bots until the field is `bots` strong. Never during a race. A knockout under way gets no new blood. */
  private fillBots() {
    for (const p of this.state.players) if (!p.connected) { if (this.tokens[p.slot]) this.bank.set(this.tokens[p.slot], p.points); this.tokens[p.slot] = ''; this.setPlayer(p.slot, null); }
    if (this.state.knockout && this.state.phase !== 'lobby') return;
    const bots = this.state.players.filter((p) => p.bot), want = Math.max(0, this.state.bots - (this.state.players.length - bots.length));
    while (bots.length > want) this.setPlayer(bots.pop()!.slot, null);
    for (let i = 0, have = bots.length; have < want && i < N; i++) if (!this.player(i)) {
      const free = BOT_NAMES.filter((n) => !this.state.players.some((p) => p.name === n)), name = free[Math.floor(this.rand() * free.length)];
      this.setPlayer(i, { slot: i, name, look: randomLook(this.botSeed + i), bot: true, host: false, ready: true, points: 0, ping: -1, connected: true }); this.tally[i] = new Tally(); have++;
    }
  }

  private refuse(peer: string, why: number) { this.net.send(peer, new Uint8Array([P.M_REFUSED, why]), true); this.refused.add(peer); this.guests.set(peer, 2000); }
  private join(id: string, h: P.Hello) {
    if (h.version !== P.GAME_PROTOCOL || h.tracks !== P.trackKey()) { this.refuse(id, P.R_VERSION); this.onMismatch(); return; }
    if (h.token && this.banned.has(h.token)) return this.refuse(id, P.R_KICKED);
    let slot = h.token ? this.tokens.indexOf(h.token, 1) : -1, back = false;
    if (slot > 0) { // the same player again: after a drop, or a reload that we have not noticed yet
      const old = this.bySlot[slot]; if (old && old.silent > 1500) { this.refused.add(old.id); this.guests.set(old.id, 2000); this.drop(old.id); slot = this.tokens.indexOf(h.token, 1); }
      if (slot > 0 && !this.bySlot[slot]) back = true; else slot = -1;
    }
    const lobby = this.state.phase === 'lobby'; // there people come first and bots make room
    const heir = this.state.knockout && !lobby && slot < 0 ? this.state.players.filter((p) => p.bot && p.connected && !this.state.out[p.slot]).sort((a, b) => ((this.finished >> a.slot) & 1) - ((this.finished >> b.slot) & 1) || b.slot - a.slot)[0] : undefined; if (heir) slot = heir.slot; // too late to enter a knockout, but a bot can hand over its place
    if (slot < 0) for (let i = 1; i < N && slot < 0; i++) { const q = this.player(i); if (!q || (lobby && q.bot)) slot = i; }
    if (slot < 0) { // a full field: take over a bot, on the spot; one that is still rolling, and not one keeping a seat warm, if there is a choice
      const rank = (p: PlayerInfo) => (p.connected ? 0 : 2) + (this.world && this.finished & (1 << p.slot) ? 1 : 0);
      const bots = this.state.players.filter((p) => p.bot && p.slot > 0).sort((a, b) => rank(a) - rank(b) || b.slot - a.slot); if (bots.length) slot = bots[0].slot;
    }
    if (slot < 0) return this.refuse(id, P.R_FULL);
    const points = back || heir ? this.player(slot)!.points : this.state.phase === 'lobby' ? 0 : (this.bank.get(h.token) ?? 0);
    const gone = this.player(slot); if (!back && gone && !gone.connected && this.tokens[slot]) this.bank.set(this.tokens[slot], gone.points); // whose seat this was may still return
    const p = new Peer(id, slot); this.peers.set(id, p); this.guests.delete(id); this.bySlot[slot] = p; this.tokens[slot] = h.token;
    if (this.state.knockout && !lobby && !back && !heir && !this.state.out[slot]) this.state = { ...this.state, out: this.state.out.map((v, i) => (i === slot ? LATE : v)) };
    this.setPlayer(slot, { slot, name: this.unique(h.name, slot), look: h.look, bot: false, host: false, ready: false, points, ping: -1, connected: true });
    if (!back) { this.tally[slot] = new Tally(); this.state = { ...this.state, places: this.state.places.map((r) => r.map((v, i) => (i === slot ? 0 : v))) }; } if (this.world) this.world.inputs[slot] = 0;
    if (this.state.phase === 'lobby') this.fillBots();
    this.welcome(p); this.patch({}, true);
  }
  private welcome(p: Peer) { this.net.send(p.id, new Uint8Array([P.M_WELCOME, p.slot]), true); this.net.send(p.id, P.packRoom(this.state, this.race), true); }
  /** A connection is gone. In a race a bot takes the wheel and the seat stays reserved; otherwise the seat is free. */
  private drop(id: string) {
    const p = this.peers.get(id); if (!p || this.closed) return; this.peers.delete(id); this.bySlot[p.slot] = null;
    const info = this.player(p.slot);
    if (this.state.drawn < 0) this.state = { ...this.state, votes: this.state.votes.map((v, i) => (i === p.slot ? -1 : v)) };
    if (info) this.setPlayer(p.slot, { ...info, bot: true, connected: false, ready: true, ping: -1 });
    if (this.world) this.world.inputs[p.slot] = 0;
    if (this.state.phase === 'lobby') this.fillBots();
    this.patch({}, true);
  }

  private receive(from: string, d: Uint8Array) {
    const p = this.peers.get(from);
    if (!p) { if (d[0] === P.M_HELLO && !this.refused.has(from)) { const h = P.unpackProfile(d); if (h) this.join(from, h); } return; }
    if (d[0] === P.M_INPUT) { p.silent = 0; if (this.race && this.world) p.receive(d, this.race.id, this.world.tick); return; }
    if (!p.messages.take()) return;
    p.silent = 0;
    switch (d[0]) {
      case P.M_HELLO: this.welcome(p); break;
      case P.M_PROFILE: { const h = P.unpackProfile(d); if (h) p.pending = h; break; }
      case P.M_VOTE: { const v = P.unpackJson(d, 200); if (typeof v?.track === 'string') this.cast(p.slot, v.track); break; }
      case P.M_RATE: {
        const r = unpackRatings(d); if (!r) break; const fresh = this.ratings.merge(r.sheets); if (fresh.length) { this.tellRatings(fresh); this.onChange(); }
        if (r.have && p.compared++ < 3) for (const m of packRatings(P.M_RATED, this.ratings.missing(r.have), this.ratings.have())) this.net.send(from, m, true);
        break;
      }
      case P.M_EMOTE: if (d.length === 2 && d[1] < P.EMOTES && p.emotes.take()) this.emoted(p.slot, d[1]); break;
    }
  }
  protected tellRatings(sheets: Sheet[]) { if (this.peers.size) for (const m of packRatings(P.M_RATED, sheets)) this.net.send(null, m, true); }
  private emoted(slot: number, n: number) { this.net.send(null, new Uint8Array([P.M_EMOTED, slot, n]), true); this.onEmote(slot, n); }
  private profile(slot: number, name: string, look: MarbleLook, ready: boolean) {
    const p = this.player(slot); if (!p) return;
    this.setPlayer(slot, { ...p, name: P.sanitizeName(name) === p.name ? p.name : this.unique(P.sanitizeName(name), slot), look: sanitizeLook(look), ready }); this.patch({});
  }

  /** ---- voting ---- */
  /** Three tracks from three worlds, none of them raced lately or on offer just now. */
  private deal(): string[] {
    const all = CATALOG.filter((c) => trackIds().includes(c.id)), fresh = all.filter((c) => !this.raced.includes(c.id) && !this.state.ballot.includes(c.id));
    return P.mixTracks(P.BALLOT, this.rand, fresh.length >= P.BALLOT ? fresh : all);
  }
  /** The lobby with voting on. */
  private poll(): Partial<MatchState> { return { voting: true, playlist: [], trackId: '', ballot: this.deal(), votes: NO_VOTES, drawn: -1 }; }
  /** Time left until the race of the track just drawn, so that everybody can watch the draw. */
  private drawLeft = 0;
  /** Votes are chances: draw the track, then start. Without any doubt about the outcome there is nothing to watch. */
  private settle() {
    const s = this.state; if (this.closed || s.drawn >= 0) return; if (!s.voting) return this.begin();
    const drawn = P.drawTrack(s, this.rand()), sure = P.chances(s)[drawn] === 1; this.drawLeft = P.DRAW_TIME; this.patch({ drawn }, true); if (sure) this.begin();
  }
  private cast(slot: number, track: string) { const votes = this.ticked(slot, track); if (votes) this.patch({ votes }); }

  /** How long everybody in the lobby has been ready. */
  private set = 0;
  /** With company, the match starts by itself once the host and all the others are ready. The moment before gives a slip of the finger a chance. */
  private gather(dt: number) {
    const people = this.state.players.filter((p) => !p.bot);
    if (this.state.phase !== 'lobby' || this.state.drawn >= 0 || people.length < 2 || !people.every((p) => p.ready)) { this.set = 0; return; }
    if ((this.set += dt) < P.READY_TIME) return;
    this.set = 0; this.setReady(false); this.start(); // so that calling the draw off does not start it all over again
  }

  /** ---- races ---- */
  private startRace(round: number) {
    if (this.closed) return;
    this.fillBots();
    const ko = this.state.knockout, final = ko && round === this.state.rounds, left = this.state.players.filter((p) => !this.state.out[p.slot]); if (round === 1) this.field = left.length;
    const racers = left.map((p) => ({ slot: p.slot, luck: this.rand() })); let mask = 0; for (const r of racers) mask |= 1 << r.slot;
    // all lanes are level: a fresh shuffle for every race, and a small field stands together in the middle
    const grid = new Array(N).fill(0), first = (N - racers.length) >> 1, order = racers.sort((a, b) => a.luck - b.luck).map((r) => r.slot); for (let i = 0; i < N; i++) if (!(mask & (1 << i))) order.push(i);
    order.forEach((slot, k) => (grid[slot] = (first + k) % N));
    const skill = grid.map(() => Math.round((0.2 + 0.78 * this.rand()) * 100) / 100);
    const race: RaceInfo = { id: (this.raceId = (this.raceId % 255) + 1), track: (this.state.voting ? this.state.ballot[this.state.drawn] : this.state.playlist[round - 1]) ?? '', start: COUNTDOWN, mask, grid, steer: this.state.steer, hop: this.state.hop, dash: this.state.dash, sizes: grid.map((_, i) => Math.max(0, SIZE_IDS.indexOf(this.player(i)?.look.size ?? 'medium'))), skill };
    const w = this.build(race); if (!w) return;
    this.enter(race, w); this.snapTick = -SNAP_EVERY; this.firstFinish = this.allDone = -1; this.finished = 0; for (const p of this.peers.values()) p.resetInput();
    this.raced = [...this.raced, race.track].slice(-24);
    this.skips = []; this.chain.clear(); this.patch({ skips: [], phase: 'countdown', round, playlist: this.state.voting ? [...this.state.playlist.slice(0, round - 1), race.track] : this.state.playlist, trackId: race.track, results: [], cuts: ko ? P.koCuts(this.field, left.length, this.state.rounds - round) : 0, players: this.state.players.map((p) => ({ ...p, points: final && !this.state.out[p.slot] ? 0 : p.points, ready: p.bot })) }, true);
  }
  private results(all: boolean): RaceResult[] {
    const w = this.world!, list = this.state.players.filter((p) => this.race!.mask & (1 << p.slot) && (all || this.finished & (1 << p.slot)));
    const at = (p: PlayerInfo, f: number) => w.s[p.slot * STRIDE + f], done = (p: PlayerInfo) => at(p, F.STATUS) === STATUS.FINISHED;
    list.sort((a, b) => (done(a) !== done(b) ? (done(a) ? -1 : 1) : done(a) ? at(a, F.FINISH) - at(b, F.FINISH) : at(b, F.PROG) - at(a, F.PROG)) || a.slot - b.slot);
    return list.map((p, k) => ({ slot: p.slot, name: p.name, place: k + 1, time: done(p) ? Math.round((at(p, F.FINISH) * 1000) / TICK_RATE) : -1, falls: at(p, F.FALLS), points: P.POINTS[k] * (P.isDouble(this.state) ? 2 : 1) }));
  }
  private referee() {
    const w = this.world!, race = this.race!, tick = w.tick;
    if (this.state.phase === 'countdown' && tick > race.start) this.patch({ phase: 'race' }, true);
    if (this.state.phase !== 'race') return;
    const was = this.finished; let waiting = false; const nobody = !this.state.players.some((p) => !p.bot && race.mask & (1 << p.slot)); // all people are out: then the bots count
    for (const p of this.state.players) { const bit = 1 << p.slot; if (!(race.mask & bit)) continue;
      const done = w.s[p.slot * STRIDE + F.STATUS] === STATUS.FINISHED; if (done) this.finished |= bit;
      if (!p.bot || nobody) { if (!done) waiting = true; else if (this.firstFinish < 0) this.firstFinish = tick; } }
    if (!waiting && this.allDone < 0) this.allDone = tick; if (waiting) this.allDone = -1; // somebody rejoined
    const par = w.track.parTime, over = (this.allDone >= 0 && tick >= this.allDone + (this.finished === race.mask ? LINGER : STRAGGLERS)) || (this.firstFinish >= 0 && tick >= this.firstFinish + P.gracePeriod(par) * TICK_RATE) || tick >= race.start + P.raceCap(par) * TICK_RATE;
    if (over) {
      const results = this.results(true); const [first, second] = results, last = this.state.round === this.state.rounds;
      for (const r of results) { const t = this.tally[r.slot]; t.races++; t.falls += r.falls; if (r.time < 0) t.missed++; }
      if (second && second.time >= 0) this.wins.push({ kind: 'margin', slot: first.slot, name: first.name, value: second.time - first.time, race: this.state.round });
      const players = this.state.players.map((p) => ({ ...p, points: p.points + (results.find((r) => r.slot === p.slot)?.points ?? 0) })), out = this.state.out.slice();
      if (this.state.cuts) { // whoever has left the room goes first, then the lowest on points; of equals, the one who came home later
        const place = (p: PlayerInfo) => results.find((r) => r.slot === p.slot)?.place ?? 99, low = players.filter((p) => race.mask & (1 << p.slot)).sort((a, b) => +a.connected - +b.connected || a.points - b.points || place(b) - place(a));
        low.slice(0, this.state.cuts).forEach((p, k) => (out[p.slot] = low.length - k));
      }
      const places = new Array(N).fill(0); for (const r of results) places[r.slot] = r.time < 0 ? -r.place : r.place;
      this.patch({ phase: 'results', results, places: [...this.state.places, places], out, ballot: this.state.voting && !last ? this.deal() : [], votes: NO_VOTES, drawn: -1, won: [...this.state.won, { slot: first?.time >= 0 ? first.slot : -1, name: first?.time >= 0 ? first.name : 'Nobody' }], awards: last ? this.awards() : [], players }, true);
    } else if (this.finished !== was) this.patch({ results: this.results(false) }, true);
  }

  /** Up to four, for four different marbles if possible. */
  private awards(): Award[] {
    const here = this.state.players.filter((p) => this.tally[p.slot].races), T = (p: PlayerInfo) => this.tally[p.slot], all: Award[] = [];
    const most = (f: (p: PlayerInfo) => number) => here.reduce<PlayerInfo | null>((a, p) => (f(p) > (a ? f(a) : 0) ? p : a), null), add = (kind: Award['kind'], p: PlayerInfo | null, value: number, race = 0) => { if (p) all.push({ kind, slot: p.slot, name: p.name, value, race }); };
    const cut = most((p) => T(p).cut), falls = most((p) => T(p).falls), knocks = most((p) => T(p).knocks), clean = here.filter((p) => !T(p).falls && !T(p).missed && T(p).races === this.state.round).sort((a, b) => b.points - a.points)[0] ?? null;
    const wins = this.wins.filter((x) => here.some((p) => p.slot === x.slot && p.name === x.name)).sort((a, b) => a.value - b.value), near = wins[0], far = wins.at(-1);
    if (cut) add('shortcut', cut, Math.round(T(cut).cut), T(cut).cutRace); if (falls) add('falls', falls, T(falls).falls);
    if (near && near.value < 400) all.push({ ...near, kind: 'photo' }); if (far && far.value >= 1000) all.push(far);
    add('clean', clean, this.state.round); if (knocks) add('knocks', knocks, T(knocks).knocks);
    const out: Award[] = []; for (const fresh of [true, false]) for (const a of all) if (out.length < 4 && !out.includes(a) && (!fresh || !out.some((b) => b.slot === a.slot))) out.push(a);
    return out;
  }
  /** Everybody records these as soon as the list says so: what a guest's own machine predicts may never have happened. */
  private skipped(e: SimEvent, race: RaceInfo) {
    const at = Math.round(((e.tick - race.start) * 1000) / TICK_RATE), p = this.player(e.i), last = this.chain.get(e.i), one = last && at - last.at < P.CHAIN ? last : null;
    const c: P.Cut = { slot: e.i, name: p?.name ?? '', metres: e.strength + (one?.metres ?? 0), from: one?.from ?? at, at }, t = this.tally[e.i]; this.chain.set(e.i, c);
    if (c.metres > t.cut) { t.cut = c.metres; t.cutRace = this.state.round; }
    if (!p || p.bot || c.metres < P.bigCut(this.track!.length)) return;
    const best = [...this.skips.filter((x) => x !== one), c].sort((a, b) => b.metres - a.metres).slice(0, P.REPLAYS); if (!best.includes(c)) return;
    this.skips = best; this.patch({ skips: best.map((x) => ({ ...x, metres: Math.round(x.metres) })) });
  }
  private note(e: SimEvent, race: RaceInfo) {
    if (!(race.mask & (1 << e.i)) || this.state.phase !== 'race') return;
    if (e.type === 'shortcut') this.skipped(e, race);
    else if (e.type === 'hit' && e.strength > 1.5) { this.tally[e.i].knocks++; if (e.j >= 0) this.tally[e.j].knocks++; }
  }

  update(now: number): void {
    if (this.closed) return; if (this.last < 0) this.last = now;
    const real = now - this.last; if (!(real > 0)) return; this.last = now; const dt = Math.min(real, MAX_STALL);
    this.bucket.fill(dt);
    for (const p of this.peers.values()) {
      p.messages.fill(dt); p.emotes.fill(dt); p.profiles.fill(dt); p.silent += Math.min(dt, 250);
      if (p.pending && p.profiles.take()) { const h = p.pending; p.pending = null; this.profile(p.slot, h.name, h.look, h.ready); }
      if (p.silent > 15000) { this.refuse(p.id, P.R_LOST); this.drop(p.id); }
    }
    if (this.guests.size) for (const [id, left] of this.guests) if (left > dt) this.guests.set(id, left - dt); else this.hangUp(id);
    this.prepare(now); this.gather(dt);
    if (this.state.drawn >= 0 && (this.state.phase === 'lobby' || this.state.phase === 'results') && (this.drawLeft -= dt) <= 0) this.begin();
    const w = this.world, race = this.race;
    if (w && race) {
      this.simT += dt * RATE;
      while (w.tick < Math.floor(this.simT)) {
        const k = w.tick + 1; w.inputs[0] = this.bits;
        for (let i = 1; i < N; i++) { const p = this.bySlot[i]; if (p) w.inputs[i] = p.input(k); }
        this.remember(w); advance(w, race, this.botMask); this.noTeleport(w);
      }
      for (let i = 0; i < N; i++) if (!Number.isFinite(w.s[i * STRIDE] + w.s[i * STRIDE + 1] + w.s[i * STRIDE + 2] + w.s[i * STRIDE + F.VX] + w.s[i * STRIDE + F.VY] + w.s[i * STRIDE + F.VZ] + w.q[i * 4 + 3])) { w.respawn(i); w.q.fill(0, i * 4, i * 4 + 3); w.q[i * 4 + 3] = 1; } // never let one bad marble spoil a race
      if (this.net.isHost && this.peers.size && w.tick - this.snapTick >= SNAP_EVERY) this.sendSnapshot(w, race);
      const ev = w.events; w.events = []; for (const e of ev) this.note(e, race);
      this.referee(); for (const e of ev) this.show(e);
    }
    if (this.dirty && this.peers.size && (this.urgent || now - this.roomAt >= 100)) { this.net.send(null, P.packRoom(this.state, this.race), true); this.roomAt = now; this.dirty = this.urgent = false; }
    if (now - this.pingAt >= 2000) { this.pingAt = now; if (this.peers.size) this.pings(); }
  }
  private sendSnapshot(w: World, race: RaceInfo) {
    const n = this.snap; this.snapTick = w.tick - (w.tick % SNAP_EVERY); n.raceId = race.id; n.tick = w.tick; n.mask = race.mask; n.bots = this.botMask & race.mask; n.s = w.s; n.grounded = w.grounded; n.inputs = w.inputs;
    for (let i = 0; i < N; i++) { const p = this.bySlot[i]; n.margin[i] = p ? p.margin : 127; if (p) p.margin = 127; }
    this.net.send(null, P.packSnapshot(n), false);
  }
  private pings() {
    const d = new Uint8Array(1 + 2 * N), v = new DataView(d.buffer); d[0] = P.M_PINGS;
    const ping = (i: number) => { const p = this.bySlot[i]; return p ? Math.max(-1, Math.min(9999, Math.round(this.net.rtt(p.id)))) : i ? -1 : 0; };
    for (let i = 0; i < N; i++) v.setInt16(1 + 2 * i, ping(i));
    this.net.send(null, d, false); super.patch({ players: this.state.players.map((p) => ({ ...p, ping: ping(p.slot) })) });
  }

  /** ---- controls ---- */
  setName(name: string) { const p = this.player(0)!; this.profile(0, name, p.look, p.ready); }
  setLook(look: MarbleLook) { const p = this.player(0)!; this.profile(0, p.name, look, p.ready); }
  setReady(r: boolean) { const p = this.player(0)!; this.profile(0, p.name, p.look, !!r); }
  emote(n: number) { if (this.canEmote(n)) this.emoted(0, n); }
  vote(track: string) { this.cast(0, track); }
  /** Races that have started keep their track. Whether the current race is the last one (double points) is settled when it starts, so the list can then no longer grow past it or shrink to it. */
  override setPlaylist(ids: string[]) {
    const s = this.state, fixed = s.phase === 'lobby' ? 0 : s.round; if (this.closed || s.voting || !Array.isArray(ids) || (fixed && fixed >= s.rounds)) return;
    const rest = P.cleanPlaylist(ids.slice(fixed, MAX_RACES)); if (!rest.length) return;
    const playlist = [...s.playlist.slice(0, fixed), ...rest].slice(0, MAX_RACES); if (fixed && s.knockout && playlist.length !== s.rounds) return; if (!fixed) { this.hand = playlist; if (s.knockout) this.koWish = playlist.length; } if (playlist.join() === s.playlist.join()) return;
    this.patch({ playlist, rounds: playlist.length, trackId: playlist[s.round - 1] });
  }
  override setVoting(on: boolean) {
    const s = this.state; if (this.closed || s.phase !== 'lobby' || on === s.voting) return;
    this.patch(on ? this.poll() : { voting: false, playlist: this.hand, trackId: this.hand[0], rounds: this.hand.length, ballot: [], votes: NO_VOTES, drawn: -1 });
  }
  override setRounds(n: number) { const s = this.state; if (this.closed || !s.voting || s.phase !== 'lobby') return; n = P.int(n, 1, MAX_RACES, s.rounds); if (s.knockout) this.koWish = n; this.patch({ rounds: n }); }
  override setKnockout(on: boolean) { const s = this.state; if (this.closed || s.phase !== 'lobby' || on === s.knockout) return; this.patch({ knockout: on, ...(on || s.voting ? {} : { playlist: this.hand, trackId: this.hand[0], rounds: this.hand.length }) }); }
  /** Counts from the next race on. */
  override setFeel(f: { steer?: number; hop?: number; dash?: number }) { const s = this.state; this.patch({ steer: P.unit(f.steer, s.steer), hop: P.unit(f.hop, s.hop), dash: P.unit(f.dash, s.dash) }); }
  override setBots(n: number) { this.state = { ...this.state, bots: P.int(n, 0, N, this.state.bots) }; if (this.state.phase === 'lobby') this.fillBots(); this.patch({}); }
  override start() { if (this.state.phase === 'lobby') this.settle(); }
  /** The match in the lobby, the next race after that. */
  private begin() {
    if (this.state.phase !== 'lobby') return this.startRace(this.state.round + 1);
    this.bank.clear(); this.wins = []; this.tally = this.tally.map(() => new Tally()); this.state = { ...this.state, won: [], awards: [], places: [], out: ALL_IN, players: this.state.players.map((p) => ({ ...p, points: 0 })) }; this.startRace(1);
  }
  override next() { if (this.state.phase !== 'results') return; if (this.state.round < this.state.rounds) this.settle(); else this.toLobby(); }
  override toLobby() { if (this.closed || this.state.phase === 'lobby') return; this.exit(); this.state = { ...this.state, phase: 'lobby' }; this.fillBots(); this.patch({ phase: 'lobby', out: ALL_IN, cuts: 0, round: 1, trackId: this.state.playlist[0], results: [], won: [], awards: [], places: [], ...(this.state.voting ? this.poll() : {}) }, true); }
  override kick(slot: number) {
    const info = this.player(slot); if (!info || slot === 0 || this.closed) return;
    const p = this.bySlot[slot];
    if (!p) { if (this.state.phase === 'lobby' && info.bot) { this.setPlayer(slot, null); this.state = { ...this.state, bots: this.state.players.length }; this.patch({}); } return; }
    if (this.tokens[slot]) this.banned.add(this.tokens[slot]); this.tokens[slot] = '';
    this.refuse(p.id, P.R_KICKED); this.drop(p.id); this.hangUp(p.id);
  }
  leave() { if (this.closed) return; this.net.send(null, new Uint8Array([P.M_REFUSED, P.R_CLOSED]), true); this.closed = true; this.exit(); this.net.close(); }
}

/** ------------------------------------------------------------------ client ------------------------------------------------------------------ */

/**
 * Prediction: `world` runs ahead of the host by about one round trip, own input applied at once. A snapshot is loaded into
 * a second world, `work`, which re-simulates up to the present and then replaces the state of `world`; the jump is spread
 * over time by `off`. Orientation (q) only ever advances in `world`, once per shown tick.
 */
export class ClientSession extends Base {
  readonly isHost = false;
  /** For tests and a debug overlay. onReconcile gets the raw error of the own marble, metres, for every snapshot used. */
  readonly stats = { snapshots: 0, agreed: 0, resimTicks: 0, lead: 0, margin: 0, jumps: 0 };
  onReconcile: ((own: number) => void) | null = null;
  private me: { name: string; look: MarbleLook; ready: boolean };
  private work: World | null = null; private segs = 0;
  private snap = P.newSnapshot(); private spare = P.newSnapshot(); private fresh = false; private snapTick = -1; private bots = 0;
  private resim = false; private hard = true; // hard: `world` is not worth continuing, wait for a snapshot
  private myBits = new Uint8Array(256); private myTop = 0;
  private pastS = new Float64Array(KEEP * N * STRIDE); private pastIn = new Uint8Array(KEEP * N); private pastTick = new Int32Array(KEEP).fill(-1);
  private silent = 0; private helloAt = -1e9; private welcomed = false; private compared = false; private profileDirty = false; private profileAt = -1e9; private sentAt = -1e9;
  // clock
  private line = -Infinity; private lineBefore = -Infinity; private lineAt = 0; private late = 0; private lead = -1; private worst = 127; private worstN = 0; private worstAt = 0;
  private finishSeen = 0;

  constructor(net: Transport, o: SessionOptions) {
    super(net, o); this.me = { name: P.sanitizeName(o.name), look: sanitizeLook(o.look), ready: false };
    net.onMessage = (_from, d) => { if (!this.closed && d instanceof Uint8Array && d.length) this.receive(d); };
    net.onLeave = (p) => { if (p === HOST_ID) this.end(P.REFUSED[P.R_CLOSED]); };
    net.onClosed = (m) => this.end(m);
  }

  private receive(d: Uint8Array) {
    this.silent = 0;
    switch (d[0]) {
      case P.M_SNAP: {
        const r = this.race; if (!r || !P.unpackSnapshot(d, this.spare, r.id, r.mask, this.segs) || this.spare.tick <= this.snapTick) return;
        const n = this.spare; this.spare = this.snap; this.snap = n; this.snapTick = n.tick; this.fresh = true;
        const m = n.margin[this.mySlot]; if (m !== undefined && m !== 127) { this.worst = Math.min(this.worst, m); this.worstN++; }
        break;
      }
      case P.M_ROOM: { const r = P.unpackRoom(d, this.net.code); if (r) this.room(r.state, r.race); break; }
      case P.M_WELCOME: if (d.length === 2 && d[1] < N) { this.welcomed = true; this.mySlot = d[1]; this.onChange(); } break;
      case P.M_EMOTED: if (d.length === 3 && d[1] < N && d[2] < P.EMOTES && d[1] !== this.mySlot) this.onEmote(d[1], d[2]); break;
      case P.M_RATED: {
        const r = unpackRatings(d); if (!r) break; if (r.have) this.tellRatings(this.ratings.missing(r.have));
        if (this.ratings.merge(r.sheets).length) this.onChange(); break;
      }
      case P.M_PINGS: if (d.length === 1 + 2 * N) { const v = new DataView(d.buffer, d.byteOffset, d.length); this.patch({ players: this.state.players.map((p) => ({ ...p, ping: v.getInt16(1 + 2 * p.slot) })) }); } break;
      case P.M_REFUSED: this.end(P.REFUSED[d[1]] ?? P.REFUSED[P.R_CLOSED]); break;
    }
  }
  protected tellRatings(sheets: Sheet[]) { for (const m of packRatings(P.M_RATE, sheets)) this.net.send(HOST_ID, m, true); }
  private room(state: MatchState, race: RaceInfo | null) {
    let joined = false;
    if (!race) this.exit();
    else if (!this.race || this.race.id !== race.id) {
      const w = this.build(race); if (!w) return this.end(P.REFUSED[P.R_VERSION]);
      this.enter(race, w); this.work = new World(w.track, N, w.index); this.work.like(w); this.segs = w.index.segI.length;
      this.fresh = this.resim = false; this.hard = true; this.snapTick = -1; this.pastTick.fill(-1); this.myTop = 0; this.myBits.fill(0); this.bots = 0; for (const p of state.players) if (p.bot) this.bots |= 1 << p.slot;
      this.line = this.lineBefore = -Infinity; this.late = 0; this.worst = 127; this.worstN = 0; this.finishSeen = 0; joined = true;
    }
    if (state.phase === 'countdown' && this.world && this.world.tick > race!.start) state.phase = 'race'; // our gate is open already
    this.state = state;
    const mine = state.players.find((p) => p.slot === this.mySlot); if (mine && !this.profileDirty) this.me.ready = mine.ready; // the host clears it after each race
    if (race && this.world) for (const r of state.results) { // finishes of the others are news from the host, not guesses
      const bit = 1 << r.slot; if (r.time < 0 || this.finishSeen & bit) continue; this.finishSeen |= bit; if (joined) continue;
      const o = r.slot * STRIDE, s = this.world.s; this.show({ type: 'finish', tick: this.world.tick, i: r.slot, j: -1, strength: (r.time * TICK_RATE) / 1000, x: s[o], y: s[o + 1], z: s[o + 2] });
    }
    this.onChange();
  }

  update(now: number): void {
    if (this.closed) return; if (this.last < 0) { this.last = now; this.worstAt = now; }
    const first = this.helloAt < 0, dt = now - this.last; if (!(dt > 0) && !first) return; this.last = now;
    this.silent += Math.min(dt, 250); if (this.silent > 12000) return this.end(P.REFUSED[P.R_LOST]);
    if (!this.welcomed && now - this.helloAt >= 1500) { this.helloAt = now; this.net.send(HOST_ID, P.packJson(P.M_HELLO, { v: P.GAME_PROTOCOL, tracks: P.trackKey(), token: this.token, ...this.me }), true); }
    if (this.profileDirty && this.welcomed && now - this.profileAt >= 350) { this.profileDirty = false; this.profileAt = now; this.net.send(HOST_ID, P.packJson(P.M_PROFILE, this.me), true); }
    if (this.welcomed && !this.compared && this.state.players.length && (this.state.phase === 'lobby' || this.state.phase === 'results')) { this.compared = true; for (const m of packRatings(P.M_RATE, [], this.ratings.have())) this.net.send(HOST_ID, m, true); } // not while racing
    if (this.welcomed) this.prepare(now);
    if (this.world) this.play(now, dt);
    const steering = this.world && this.mySlot >= 0 && this.race!.mask & (1 << this.mySlot) && this.myTop > 0;
    if (steering ? now - this.sentAt >= 15 : now - this.sentAt >= 1000) { this.sentAt = now; this.net.send(HOST_ID, steering ? P.packInput(this.race!.id, this.myTop, this.bitsAt) : new Uint8Array([P.M_ALIVE]), false); }
  }
  private bitsAt = (k: number): number => (k > 0 ? this.myBits[k & 255] : 0);

  /** Which tick should we be showing? Host tick as the fastest recent snapshots tell it + the lead our inputs need to be in time. */
  private clock(now: number, dt: number): boolean {
    if (this.fresh) {
      const v = this.snapTick - now * RATE;
      if (now - this.lineAt > 1000) { this.lineBefore = this.line; this.line = -Infinity; this.lineAt = now; }
      this.late = v < Math.max(this.line, this.lineBefore) - 40 ? this.late + 1 : 0; // the host stood still for a while
      if (this.late > 5) { this.line = this.lineBefore = -Infinity; this.late = 0; }
      this.line = Math.max(this.line, v);
    }
    const line = Math.max(this.line, this.lineBefore); if (line === -Infinity) return false;
    const rtt = this.net.rtt(HOST_ID); if (this.lead < 0) this.lead = 4 + (rtt >= 0 ? Math.min(rtt, 800) : 100) * RATE;
    const target = now * RATE + line + this.lead, err = target - this.simT, gate = this.race!.start - 12;
    if (this.hard || Math.abs(err) > 60 || (this.simT < gate && target < gate && Math.abs(err) > 1)) {
      if (Math.abs(err) > 60 && !this.hard) { this.hard = true; this.resim = false; this.stats.jumps++; }
      this.simT = target;
    } else this.simT += dt * RATE * (1 + Math.max(-0.1, Math.min(0.1, err / 30)));
    this.simT = Math.min(this.simT, this.snapTick + this.lead + 90); // nothing heard: guess a little, then wait
    if (Math.abs(err) > 4) { this.worst = 127; this.worstN = 0; this.worstAt = now; } // measure only when we are where we want to be
    else if (now - this.worstAt > Math.max(500, 1.5 * rtt) && this.worstN > 4) {
      if (this.worst < 1) this.lead += Math.min(10, 2 - this.worst); else if (this.worst > 4) this.lead -= Math.min(3, (this.worst - 3) * 0.3);
      this.lead = Math.max(0, Math.min(150, this.lead)); this.stats.margin = this.worst; this.worst = 127; this.worstN = 0; this.worstAt = now;
    }
    this.stats.lead = this.lead;
    return true;
  }

  private play(now: number, dt: number) {
    const w = this.world!, work = this.work!, race = this.race!;
    const k = Math.exp(-dt / 1000 / SMOOTH); for (let i = 0; i < N * 3; i++) this.off[i] *= k;
    if (!this.clock(now, dt)) return;
    let goal = Math.floor(this.simT);
    for (let t = Math.max(this.myTop + 1, goal - 255); t <= goal; t++) this.myBits[t & 255] = this.bits;
    this.myTop = goal;
    if (goal - w.tick > 60) { this.hard = true; this.resim = false; }
    if (!this.hard) while (w.tick < goal) { this.remember(w); this.step(w, race); this.noTeleport(w); }
    if (this.fresh && !this.resim) {
      this.fresh = false; this.stats.snapshots++; const n = this.snap;
      if (n.tick > goal || n.tick > w.tick) { this.hard = true; if (n.tick > goal) { this.simT = n.tick; goal = n.tick; } }
      if (!this.hard && n.bots === this.bots && this.agrees(n)) { this.stats.agreed++; this.onReconcile?.(0); }
      else { work.load(n.s, n.tick); work.grounded.set(n.grounded); work.inputs.set(n.inputs); for (let i = 0; i < N; i++) if (!(race.mask & (1 << i))) park(work, i); this.bots = n.bots; this.resim = true; this.keep(work); }
    }
    if (this.resim) {
      const to = this.hard ? goal : w.tick;
      for (let b = RESIM_BUDGET; b > 0 && work.tick < to; b--) { if (work.tick === to - 1) this.savePrev(work); this.step(work, race); this.stats.resimTicks++; }
      if (work.tick >= to) this.commit(w, work);
    }
    let ev = work.events; if (ev.length) { work.events = []; for (const e of ev) if (w.tick - e.tick < (e.type === 'fall' || e.type === 'respawn' || e.type === 'shortcut' || e.type === 'go' ? 110 : 40)) this.predicted(e); }
    if (this.world !== w) return;
    ev = w.events; if (ev.length) { w.events = []; for (const e of ev) this.predicted(e); }
    if (this.world === w && this.state.phase === 'countdown' && w.tick > race.start) this.patch({ phase: 'race' });
  }
  private predicted(e: SimEvent) { if (e.type === 'finish') { if (e.i !== this.mySlot) return; this.finishSeen |= 1 << e.i; } this.show(e); }

  private step(w: World, race: RaceInfo) {
    if (this.mySlot >= 0 && !(this.bots & (1 << this.mySlot))) w.inputs[this.mySlot] = this.myBits[(w.tick + 1) & 255];
    advance(w, race, this.bots); this.keep(w);
  }
  private keep(w: World) { const k = w.tick & KEEP_MASK; this.pastS.set(w.s, k * N * STRIDE); this.pastIn.set(w.inputs, k * N); this.pastTick[k] = w.tick; }
  /** Did we predict this snapshot (almost) exactly? Then there is nothing to re-simulate. */
  private agrees(n: Snapshot): boolean {
    const k = n.tick & KEEP_MASK; if (this.pastTick[k] !== n.tick) return false;
    const a = this.pastS, b = n.s, base = k * N * STRIDE;
    for (let i = 0; i < N; i++) {
      if (!(n.mask & (1 << i))) continue; const o = i * STRIDE, p = base + o;
      if (a[p + F.STATUS] !== b[o + F.STATUS] || a[p + F.FALLS] !== b[o + F.FALLS] || (i !== this.mySlot && this.pastIn[k * N + i] !== n.inputs[i])) return false;
      for (let c = 0; c < 3; c++) if (!(Math.abs(a[p + c] - b[o + c]) <= 0.01 && Math.abs(a[p + F.VX + c] - b[o + F.VX + c]) <= 0.03 && Math.abs(a[p + F.WX + c] - b[o + F.WX + c]) <= 0.15)) return false; // written so that NaN disagrees
      for (let c = 9; c < STRIDE; c++) if (Math.abs(a[p + c] - b[o + c]) > (c === F.LOST ? 0.001 : 0.05)) return false;
    }
    return true;
  }
  private workPrev = new Float64Array(N * 3); private workPrevTick = -1;
  private savePrev(work: World) { for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) this.workPrev[i * 3 + c] = work.s[i * STRIDE + c]; this.workPrevTick = work.tick; }
  /** Take over the re-simulated state; what was on screen stays where it was and glides to the new place. */
  private commit(w: World, work: World) {
    this.resim = false; const a = this.alpha(), b = 1 - a, p = this.prev, off = this.off, was = this.hard, me = this.mySlot, tick = w.tick, exact = this.workPrevTick === work.tick - 1;
    if (!was && me >= 0 && this.race!.mask & (1 << me)) { const o = me * STRIDE; this.onReconcile?.(Math.hypot(w.s[o] - work.s[o], w.s[o + 1] - work.s[o + 1], w.s[o + 2] - work.s[o + 2])); }
    const shown = this.workShown; for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) shown[i * 3 + c] = p[i * 7 + c] * b + w.s[i * STRIDE + c] * a + off[i * 3 + c];
    for (let i = 0; i < N; i++) this.fell[i] = w.s[i * STRIDE + F.FALLS] !== work.s[i * STRIDE + F.FALLS] ? 1 : 0;
    w.s.set(work.s); w.tick = work.tick; w.inputs.set(work.inputs); w.grounded.set(work.grounded); w.normal.set(work.normal); this.hard = false;
    const a2 = this.alpha(), b2 = 1 - a2;
    for (let i = 0; i < N; i++) {
      const o = i * STRIDE, j = i * 7; let d = 0;
      for (let c = 0; c < 3; c++) { const cur = w.s[o + c]; p[j + c] = exact ? this.workPrev[i * 3 + c] : cur - w.s[o + F.VX + c] * DT; if (Math.abs(p[j + c] - cur) > 1) p[j + c] = cur; }
      for (let c = 0; c < 3; c++) { const e = shown[i * 3 + c] - (p[j + c] * b2 + w.s[o + c] * a2); off[i * 3 + c] = e; d += e * e; }
      if (!(d < SNAP_DIST * SNAP_DIST) || this.fell[i] || (was && tick === 0)) off[i * 3] = off[i * 3 + 1] = off[i * 3 + 2] = 0;
      if (was) for (let c = 0; c < 4; c++) p[j + 3 + c] = w.q[i * 4 + c];
    }
  }
  private workShown = new Float64Array(N * 3); private fell = new Uint8Array(N);

  setName(name: string) { this.me.name = P.sanitizeName(name); this.profileDirty = true; }
  setLook(look: MarbleLook) { this.me.look = sanitizeLook(look); this.profileDirty = true; }
  setReady(r: boolean) { this.me.ready = !!r; this.profileDirty = true; }
  emote(n: number) { if (!this.canEmote(n)) return; this.net.send(HOST_ID, new Uint8Array([P.M_EMOTE, n]), true); this.onEmote(this.mySlot, n); }
  /** Shown at once; the host's next room message has the last word. */
  vote(track: string) { const votes = this.ticked(this.mySlot, track); if (!votes) return; this.net.send(HOST_ID, P.packJson(P.M_VOTE, { track }), true); this.patch({ votes }); }
  leave() { if (this.closed) return; this.closed = true; this.exit(); this.net.close(); }
}
