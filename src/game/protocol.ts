import type { MarbleLook, Phase, PlayerInfo, RaceResult, RoomState } from '../types.ts';
import { IN_ALL, MAX_PLAYERS, MAX_RACES, STATUS, STEER_DEFAULT } from '../types.ts';
import { F, STRIDE } from '../sim/world.ts';
import { sanitizeLook } from '../render/skins.ts';
import { trackIds } from '../track/tracks/index.ts';
import { CATALOG } from '../track/tracks/catalog.ts';
import type { TrackCard } from '../track/tracks/catalog.ts';

/**
 * Wire format of the session layer. First byte = message type.
 * Rare things are JSON on the reliable channel; inputs and snapshots are binary on the unreliable one.
 * Every parser returns null (or false) for anything malformed and never throws.
 */
export const GAME_PROTOCOL = 16;
export const M_HELLO = 1, M_PROFILE = 2, M_INPUT = 3, M_EMOTE = 4, M_ALIVE = 5, M_VOTE = 6, M_RATE = 7; // client -> host
export const M_WELCOME = 20, M_ROOM = 21, M_SNAP = 22, M_EMOTED = 23, M_PINGS = 24, M_REFUSED = 25, M_RATED = 26; // host -> client

/** Reasons for M_REFUSED. Only the number travels. */
export const REFUSED: Record<number, string> = {
  1: 'This room is full.',
  2: 'You and the host have different versions of the game. Refresh the page and try again.',
  3: 'The host removed you from the room.',
  4: 'The host closed the room.',
  5: 'Lost the connection to the host.',
};
export const R_FULL = 1, R_VERSION = 2, R_KICKED = 3, R_CLOSED = 4, R_LOST = 5;

export const EMOTES = 8;
export const POINTS = [15, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0];
/** ---- The match: one track per race ---- */
/** Known track ids only, at most MAX_RACES. May come back empty: the caller decides what to do then. */
export function cleanPlaylist(v: unknown): string[] { const ids = trackIds(); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && ids.includes(x)).slice(0, MAX_RACES) : []; }
/** The last race of a match of three or more pays double, except in a knockout. */
export const isDouble = (s: { round: number; rounds: number; knockout?: boolean }, round = s.round): boolean => !s.knockout && s.rounds >= 3 && round === s.rounds;
/** ---- Knockout: one or two go out after each race until the final ---- */
export const KO_RACES = 5;
/** The smallest final, and how many may go out at once, for a field of this size. */
const koTarget = (field: number) => (field > 6 ? 4 : field > 3 ? 3 : 2), koStep = (field: number) => (field > 6 ? 2 : 1);
/** Fewest and most races: a big field needs a few to get down to a final of six, a small one runs out of marbles to drop. */
export function koRounds(field: number): [number, number] { return [field > 6 ? Math.ceil((field - 6) / 2) + 1 : Math.min(2, Math.max(1, field - 1)), Math.max(1, Math.min(KO_RACES, field - koTarget(field) + 1))]; }
/** How many of the `alive` go out after this race, with `left` races to come after it. Single exits come first, so that fewer people watch for long. If somebody has left the room, fewer need to go. */
export function koCuts(field: number, alive: number, left: number): number { if (left < 1) return 0; const e = Math.min(Math.max(0, alive - koTarget(field)), koStep(field) * left); return Math.max(e >= left ? 1 : 0, e - koStep(field) * (left - 1)); }
/** Exits after each race of a whole match in which nobody leaves; the last entry is the size of the final. */
export function koPlan(field: number, rounds: number): number[] { const out: number[] = []; let alive = field; for (let left = rounds - 1; left > 0; left--) { const k = koCuts(field, alive, left); out.push(k); alive -= k; } return [...out, alive]; }
/** Everybody in the order of the match so far: those still in by points, then those knocked out, the last to go first. */
export function standing(s: Pick<RoomState, 'players' | 'results' | 'out'>): PlayerInfo[] {
  const place = (p: PlayerInfo) => s.results.find((r) => r.slot === p.slot)?.place ?? 99;
  return [...s.players].sort((a, b) => s.out[a.slot] - s.out[b.slot] || b.points - a.points || place(a) - place(b) || a.slot - b.slot);
}
export const BALLOT = 3;
/** How long the draw is on show, ms. */
export const DRAW_TIME = 3200;
/** ms between the last player saying they are ready and the start. */
export const READY_TIME = 1200;
/** Votes for each track of the ballot. */
export const countVotes = (s: Pick<RoomState, 'ballot' | 'votes'>): number[] => s.ballot.map((_, k) => s.votes.filter((v) => v === k).length);
/** How likely each track of the ballot is to be drawn: its share of the votes, or the same for all when nobody has voted. */
export function chances(s: Pick<RoomState, 'ballot' | 'votes'>): number[] { const n = countVotes(s), all = n.reduce((a, b) => a + b, 0); return n.map((x) => (all ? x / all : 1 / n.length)); }
/** Index of the track that luck (0..1) picks. */
export function drawTrack(s: Pick<RoomState, 'ballot' | 'votes'>, luck: number): number {
  const c = chances(s); let k = -1; for (let i = 0; i < c.length && (k < 0 || luck >= 0); i++) if (c[i] > 0) { k = i; luck -= c[i]; } return k;
}
/** The likeliest track, to have it ready early. Ties go by a draw fixed by the ballot. */
export function voteLeader(s: Pick<RoomState, 'ballot' | 'votes'>): string | null {
  if (!s.ballot.length) return null; const n = countVotes(s), top = Math.max(...n), tied = s.ballot.filter((_, k) => n[k] === top);
  let draw = 7; for (const c of s.ballot.join()) draw = (Math.imul(draw, 31) + c.charCodeAt(0)) >>> 0; draw = Math.imul(draw ^ (draw >>> 15), 0x2c1b3c6d) >>> 0; return tied[(draw >>> 8) % tied.length];
}
/** Track of the race that comes up: the first one in the lobby, the following one from then on; null when the last race is under way or over. When voting: the one drawn, before that the likeliest. */
export const nextTrackId = (s: RoomState): string | null => s.voting ? (s.phase === 'lobby' || s.phase === 'results' ? s.ballot[s.drawn] ?? voteLeader(s) : null) : (s.phase === 'lobby' ? s.playlist[0] : s.playlist[s.round]) ?? null;
/** Up to n different tracks in random order. Neighbours differ in world where possible, and worlds come round evenly. `sizes`: wanted length class of each race, as far as there are any. */
export function mixTracks(n: number, rand: () => number, pool: readonly TrackCard[], sizes?: readonly string[], used: readonly string[] = []): string[] {
  const left = pool.map((c) => ({ c, luck: rand() })), worlds = new Map<string, number>(), out: string[] = []; let last = '';
  for (const id of used) { const c = CATALOG.find((x) => x.id === id); if (c) { worlds.set(c.theme, (worlds.get(c.theme) ?? 0) + 1); last = c.theme; } }
  while (out.length < n && left.length) {
    const cost = (e: (typeof left)[number]) => (worlds.get(e.c.theme) ?? 0) * 4 + (e.c.theme === last ? 2 : 0) + (sizes && e.c.size !== sizes[out.length] ? 3 : 0) + e.luck;
    let k = 0; for (let i = 1; i < left.length; i++) if (cost(left[i]) < cost(left[k])) k = i;
    const c = left.splice(k, 1)[0].c; out.push(c.id); last = c.theme; worlds.set(last, (worlds.get(last) ?? 0) + 1);
  }
  return out;
}
/** Fingerprint of the track list: two players whose tracks differ cannot race each other. */
export function trackKey(): number { let k = 7; for (const c of trackIds().join() + CATALOG.map((e) => e.id + e.length + '/' + e.par).join()) k = (Math.imul(k, 31) + c.charCodeAt(0)) | 0; return k >>> 0; }
/** Seconds after which a race is stopped whatever happens, and how long the rest have once the first person is home. */
export const raceCap = (par: number): number => 60 + 1.8 * par;
export const gracePeriod = (par: number): number => 20 + 0.15 * par;

export const AWARDS = ['falls', 'shortcut', 'photo', 'margin', 'clean', 'knocks'] as const;
/** value: falls: how many; shortcut: metres; photo, margin: ms ahead of the second; clean: races without a fall; knocks: how many. race: 1-based, 0 = the whole match */
export interface Award { kind: (typeof AWARDS)[number]; slot: number; name: string; value: number; race: number }
export interface Winner { slot: number; name: string }
/** What session.state also carries: the winner of every race so far, and after the last race a few awards. */
/** A shortcut worth seeing again after a race. from, at: ms on the race clock when it first and last landed; several in one go count as one. */
export interface Cut { slot: number; name: string; metres: number; from: number; at: number }
/** How many of them are shown, and how soon (ms) the next one must follow to be part of the same. */
export const REPLAYS = 3, CHAIN = 2500;
/** From this many metres skipped a shortcut is big enough for a replay. */
export const bigCut = (length: number) => Math.max(70, length * 0.05);
/** Seconds of looking over the course before the marbles are shown on the grid: down it from gate to finish, then home. */
export const PREVIEW = 10;
export interface MatchState extends RoomState { /** the biggest of this race by people, best first */ skips: Cut[]; won: Winner[]; awards: Award[]; /** for every race so far: slot -> place, negative if it did not get home, 0 if it was not in it */ places: number[][] }
export const matchOf = (s: RoomState): Pick<MatchState, 'won' | 'awards' | 'places'> => { const m = s as Partial<MatchState>; return { won: m.won ?? [], awards: m.awards ?? [], places: m.places ?? [] }; };

export const PHASES: readonly Phase[] = ['lobby', 'countdown', 'race', 'results'];

/** Everything a client needs to build the world of the current race. Travels inside the room message. */
export interface RaceInfo {
  id: number; // 1..255, wraps
  track: string;
  start: number; // tick at which the gate opens
  mask: number; // bit i = marble i takes part; the others are parked
  grid: number[]; // slot -> spot on the start grid
  steer: number; hop: number; dash: number; // the host's sliders when the race began
  sizes: number[]; // slot -> index in SIZE_IDS, as chosen when the race began
  skill: number[]; // slot -> bot skill 0..1, used when a bot drives it
}

const enc = new TextEncoder(), dec = new TextDecoder();
export function packJson(type: number, v: unknown): Uint8Array { const b = enc.encode(JSON.stringify(v)), o = new Uint8Array(b.length + 1); o[0] = type; o.set(b, 1); return o; }
export function unpackJson(d: Uint8Array, max: number): Record<string, unknown> | null {
  if (d.length < 3 || d.length > max) return null;
  try { const v = JSON.parse(dec.decode(d.subarray(1))); return v !== null && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}

/** Printable, single-line, at most 16 characters. Drops control, bidi, zero-width and private characters and stacked accents. */
export function sanitizeName(v: unknown, fallback = 'Marble'): string {
  if (typeof v !== 'string') return fallback;
  const s = v.slice(0, 256).normalize('NFC').replace(/[\s\u2800\u3164\u115f\u1160\uffa0]+/gu, ' ').replace(/[\p{C}\u034f\ufe00-\ufe0f]/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim();
  let out = '';
  for (const c of s) { if (out.length + c.length > 16) break; out += c; }
  return out.trim() || fallback;
}
export const validToken = (v: unknown): string => (typeof v === 'string' && /^[a-z0-9]{8,40}$/i.test(v) ? v : '');

export function int(v: unknown, lo: number, hi: number, fallback: number): number { return typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : fallback; }
const list = (v: unknown, max: number): Record<string, unknown>[] => (Array.isArray(v) ? v.slice(0, max).filter((x) => x !== null && typeof x === 'object') : []);

/** ---- Room: the whole lobby state in one idempotent message ---- */
/** A slider value in steps of 0.05. */
export const unit = (v: unknown, d = STEER_DEFAULT) => (typeof v === 'number' && v >= 0 && v <= 1 ? Math.round(v * 20) / 20 : d);
export const packRoom = (s: MatchState, race: RaceInfo | null): Uint8Array => packJson(M_ROOM, { ...s, race });
export function unpackRoom(d: Uint8Array, code: string): { state: MatchState; race: RaceInfo | null } | null {
  const v = unpackJson(d, 60000); if (!v || !PHASES.includes(v.phase as Phase)) return null;
  const players: PlayerInfo[] = [], results: RaceResult[] = []; let seen = 0;
  const slot = (x: unknown) => (Number.isInteger(x) && (x as number) >= 0 && (x as number) < MAX_PLAYERS ? (x as number) : -1);
  for (const p of list(v.players, MAX_PLAYERS)) {
    const i = slot(p.slot); if (i < 0 || seen & (1 << i)) continue; seen |= 1 << i;
    players.push({ slot: i, name: sanitizeName(p.name), look: sanitizeLook(p.look), bot: p.bot === true, host: p.host === true, ready: p.ready === true, points: int(p.points, 0, 9999, 0), ping: int(p.ping, -1, 9999, -1), connected: p.connected !== false });
  }
  seen = 0;
  for (const r of list(v.results, MAX_PLAYERS)) {
    const i = slot(r.slot); if (i < 0 || seen & (1 << i)) continue; seen |= 1 << i;
    results.push({ slot: i, name: sanitizeName(r.name), place: int(r.place, 1, MAX_PLAYERS, MAX_PLAYERS), time: int(r.time, -1, 36e5, -1), falls: int(r.falls, 0, 999, 0), points: int(r.points, 0, 99, 0) });
  }
  const voting = v.voting === true, ballot = voting ? [...new Set(cleanPlaylist(v.ballot))].slice(0, BALLOT) : [], ticks = Array.isArray(v.votes) ? v.votes : [], votes = Array.from({ length: MAX_PLAYERS }, (_, i) => int(ticks[i], -1, ballot.length - 1, -1));
  let playlist = cleanPlaylist(v.playlist); if (!playlist.length && !voting) playlist = trackIds().slice(0, 1);
  const rounds = voting ? int(v.rounds, 1, MAX_RACES, 1) : playlist.length, round = int(v.round, 1, rounds, 1), won: Winner[] = [], awards: Award[] = [];
  for (const w of list(v.won, MAX_RACES)) won.push({ slot: slot(w.slot), name: sanitizeName(w.name) });
  for (const a of list(v.awards, 6)) if (slot(a.slot) >= 0 && AWARDS.includes(a.kind as Award['kind'])) awards.push({ kind: a.kind as Award['kind'], slot: slot(a.slot), name: sanitizeName(a.name), value: int(a.value, 0, 1e6, 0), race: int(a.race, 0, rounds, 0) });
  const skips: Cut[] = (Array.isArray(v.skips) ? v.skips.slice(0, REPLAYS) : []).filter((c) => c && typeof c === 'object').map((c: Record<string, unknown>) => ({ slot: int(c.slot, 0, MAX_PLAYERS - 1, 0), name: sanitizeName(c.name), metres: int(c.metres, 0, 1e5, 0), from: int(c.from, 0, 1e7, 0), at: int(c.at, 0, 1e7, 0) }));
  const state: MatchState = { skips, phase: v.phase as Phase, code, playlist, voting, ballot, votes, drawn: int(v.drawn, -1, ballot.length - 1, -1), knockout: v.knockout === true, out: Array.from({ length: MAX_PLAYERS }, (_, i) => (Array.isArray(v.out) ? int(v.out[i], 0, 99, 0) : 0)), cuts: int(v.cuts, 0, 2, 0), trackId: playlist[round - 1] ?? '', bots: int(v.bots, 0, MAX_PLAYERS, 0), steer: unit(v.steer), hop: unit(v.hop), dash: unit(v.dash), rounds, round, players, results, won, awards, places: (Array.isArray(v.places) ? v.places.slice(0, MAX_RACES) : []).map((r) => Array.from({ length: MAX_PLAYERS }, (_, i) => (Array.isArray(r) ? int(r[i], -MAX_PLAYERS, MAX_PLAYERS, 0) : 0))) };
  let race: RaceInfo | null = null;
  const q = v.race as Record<string, unknown> | null;
  if (state.phase !== 'lobby') {
    if (q === null || typeof q !== 'object' || typeof q.track !== 'string' || !Array.isArray(q.grid) || !Array.isArray(q.skill)) return null;
    const grid = q.grid, skill = q.skill, sizes = Array.isArray(q.sizes) ? q.sizes : [], twelve = Array.from({ length: MAX_PLAYERS }, (_, i) => i);
    race = { id: int(q.id, 1, 255, 1), track: q.track.slice(0, 40), start: int(q.start, 0, 1e5, 0), mask: int(q.mask, 0, (1 << MAX_PLAYERS) - 1, 0), steer: unit(q.steer), hop: unit(q.hop), dash: unit(q.dash), sizes: twelve.map((i) => int(sizes[i], 0, 2, 1)),
      grid: twelve.map((i) => int(grid[i], 0, MAX_PLAYERS - 1, i)), skill: twelve.map((i) => (typeof skill[i] === 'number' && skill[i] >= 0 && skill[i] <= 1 ? skill[i] : 0.5)) };
  }
  return { state, race };
}
export interface Hello { version: number; name: string; look: MarbleLook; token: string; ready: boolean; /** trackKey() */ tracks: number }
export function unpackProfile(d: Uint8Array): Hello | null {
  const v = unpackJson(d, 2048); if (!v) return null;
  return { version: int(v.v, 0, 1e6, 0), name: sanitizeName(v.name), look: sanitizeLook(v.look), token: validToken(v.token), ready: v.ready === true, tracks: int(v.tracks, 0, 2 ** 32, 0) };
}

/** ---- Inputs: the last HISTORY ticks, a byte each, newest first, sent again and again so that loss does not matter ---- */
export const HISTORY = 40;
const INPUT_BYTES = 7 + HISTORY;
const inBuf = new Uint8Array(INPUT_BYTES), inView = new DataView(inBuf.buffer);
/** `at(tick)` gives the bits used in the step that ended on that tick. Returns a shared buffer: send (or copy) at once. */
export function packInput(raceId: number, tick: number, at: (tick: number) => number): Uint8Array {
  inBuf[0] = M_INPUT; inBuf[1] = raceId; inBuf[2] = 0; inView.setUint32(3, tick >>> 0);
  for (let k = 0; k < HISTORY; k++) inBuf[7 + k] = at(tick - k) & IN_ALL;
  return inBuf;
}
/** Newest tick of an input packet, or -1. */
export function inputTick(d: Uint8Array, raceId: number): number { return d.length === INPUT_BYTES && d[1] === raceId ? ((d[3] << 24) | (d[4] << 16) | (d[5] << 8) | d[6]) >>> 0 : -1; }
/** Bits for `back` ticks before the newest. */
export const inputBits = (d: Uint8Array, back: number): number => d[7 + back] & IN_ALL;

/** ---- Snapshots ----
 * Built from the names in F, so the physics may add fields: unknown ones travel as float32, left out while zero.
 * Ranges: positions +-8191 m, progress +-16383 m, 65534 segments, speeds +-128 m/s (the sim stops at 48): roomy for 4500 m courses.
 * Fixed part of a marble, then one flag bit per "usually zero" field, then the non-zero ones.
 */
type Codec = { off: number; kind: 'pos' | 'vel' | 'spin' | 'prog' | 'seg' | 'byte' | 'timer' | 'signed' | 'exact' | 'f32' };
const FIXED: Codec[] = [], SPARSE: Codec[] = [];
// 'exact': rounding would move the respawn by a tick, which is a visible jump. All three are 0 while rolling.
const KIND: Record<string, Codec['kind']> = { X: 'pos', Y: 'pos', Z: 'pos', VX: 'vel', VY: 'vel', VZ: 'vel', WX: 'spin', WY: 'spin', WZ: 'spin', PROG: 'prog', SAFE: 'seg', SEG: 'seg', HIGH: 'prog', AIR: 'exact', LOST: 'exact', BOOST: 'timer', GHOST: 'timer', AGAIN: 'exact', DASH: 'timer', TAP: 'signed', LAND: 'timer', KEEP: 'timer', STUCK: 'exact', STALL: 'timer', FINISH: 'f32', FALLS: 'byte' };
{
  const named = new Set<number>();
  for (const [name, off] of Object.entries(F) as [string, number][]) {
    named.add(off); if (off === F.STATUS) continue;
    const kind = KIND[name] ?? 'f32'; (kind === 'timer' || kind === 'signed' || kind === 'exact' || kind === 'f32' || kind === 'byte' ? SPARSE : FIXED).push({ off, kind });
  }
  for (let off = 0; off < STRIDE; off++) if (!named.has(off)) SPARSE.push({ off, kind: 'f32' }); // vectors: F.NX with NY, NZ implied
}
const FLAG_BYTES = Math.ceil(SPARSE.length / 8);
const SIZE = { pos: 3, vel: 2, spin: 2, prog: 3, seg: 2, byte: 1, timer: 2, signed: 2, exact: 8, f32: 4 } as const;
const HEAD = 14 + MAX_PLAYERS + MAX_PLAYERS;
const FIXED_BYTES = 1 + FLAG_BYTES + FIXED.reduce((a, c) => a + SIZE[c.kind], 0);
export const SNAP_MAX = HEAD + MAX_PLAYERS * (FIXED_BYTES + SPARSE.reduce((a, c) => a + SIZE[c.kind], 0));
const Q = { pos: 1024, vel: 256, spin: 128, prog: 512, timer: 4096 } as const;
const clampInt = (v: number, m: number) => { const r = Math.round(v); return r > m ? m : r < -m ? -m : r || 0; }; // NaN -> 0

export interface Snapshot { raceId: number; tick: number; mask: number; bots: number; s: Float64Array; grounded: Uint8Array; inputs: Uint8Array; /** per slot: ticks its inputs were early (+) or late (-) at worst; 127 = unknown */ margin: Int8Array }
export const newSnapshot = (): Snapshot => ({ raceId: 0, tick: -1, mask: 0, bots: 0, s: new Float64Array(MAX_PLAYERS * STRIDE), grounded: new Uint8Array(MAX_PLAYERS), inputs: new Uint8Array(MAX_PLAYERS), margin: new Int8Array(MAX_PLAYERS) });

const outBuf = new Uint8Array(SNAP_MAX), out = new DataView(outBuf.buffer);
const put24 = (p: number, v: number) => { outBuf[p] = v >> 16; outBuf[p + 1] = v >> 8; outBuf[p + 2] = v; };
/** Returns a view of a shared buffer: send (or copy) at once. */
export function packSnapshot(n: Snapshot): Uint8Array {
  let p = HEAD, ground = 0;
  for (let i = 0; i < MAX_PLAYERS; i++) if (n.grounded[i]) ground |= 1 << i;
  outBuf[0] = M_SNAP; outBuf[1] = n.raceId; out.setUint32(2, n.tick >>> 0); out.setUint16(6, n.mask); out.setUint16(8, n.bots); out.setUint16(10, ground); outBuf[12] = STRIDE; outBuf[13] = 0;
  for (let i = 0; i < MAX_PLAYERS; i++) out.setInt8(14 + i, n.margin[i]);
  for (let i = 0; i < MAX_PLAYERS; i++) outBuf[14 + MAX_PLAYERS + i] = n.inputs[i] & IN_ALL;
  for (let i = 0; i < MAX_PLAYERS; i++) {
    if (!(n.mask & (1 << i))) continue; const o = i * STRIDE, s = n.s;
    outBuf[p++] = s[o + F.STATUS];
    const flags = p; for (let k = 0; k < FLAG_BYTES; k++) outBuf[p++] = 0;
    for (const c of FIXED) { const v = s[o + c.off];
      if (c.kind === 'pos' || c.kind === 'prog') { put24(p, clampInt(v * Q[c.kind], 0x7fffff)); p += 3; }
      else if (c.kind === 'seg') { out.setUint16(p, v < 0 ? 65535 : Math.min(65534, v)); p += 2; }
      else { out.setInt16(p, clampInt(v * (c.kind === 'vel' ? Q.vel : Q.spin), 32767)); p += 2; } }
    for (let k = 0; k < SPARSE.length; k++) { const c = SPARSE[k], v = s[o + c.off]; if (v === 0) continue; outBuf[flags + (k >> 3)] |= 1 << (k & 7);
      if (c.kind === 'timer') { out.setUint16(p, Math.max(1, Math.min(65535, Math.round(v * Q.timer)))); p += 2; }
      else if (c.kind === 'signed') { out.setInt16(p, Math.round(v * Q.timer)); p += 2; }
      else if (c.kind === 'byte') outBuf[p++] = Math.max(0, Math.min(255, v)); else if (c.kind === 'exact') { out.setFloat64(p, v); p += 8; } else { out.setFloat32(p, v); p += 4; } }
  }
  return outBuf.subarray(0, p);
}
/** Reads into `n`. False = malformed, and `n` must then not be used. `segs` = number of track segments. */
export function unpackSnapshot(d: Uint8Array, n: Snapshot, raceId: number, mask: number, segs: number): boolean {
  if (d.length < HEAD || d.length > SNAP_MAX || d[1] !== raceId || d[12] !== STRIDE) return false;
  const v = new DataView(d.buffer, d.byteOffset, d.length); if (v.getUint16(6) !== mask) return false;
  n.raceId = raceId; n.tick = v.getUint32(2); n.mask = mask; n.bots = v.getUint16(8) & mask; const ground = v.getUint16(10);
  if (n.tick > 1e7) return false;
  for (let i = 0; i < MAX_PLAYERS; i++) { n.margin[i] = v.getInt8(14 + i); n.grounded[i] = (ground >> i) & 1; n.inputs[i] = d[14 + MAX_PLAYERS + i] & IN_ALL; }
  let p = HEAD; n.s.fill(0);
  for (let i = 0; i < MAX_PLAYERS; i++) {
    if (!(mask & (1 << i))) continue; const o = i * STRIDE, s = n.s;
    if (p + FIXED_BYTES > d.length) return false;
    s[o + F.STATUS] = d[p++]; if (s[o + F.STATUS] > STATUS.FINISHED) return false;
    const flags = p; p += FLAG_BYTES;
    for (const c of FIXED) {
      if (c.kind === 'pos' || c.kind === 'prog') { s[o + c.off] = (((d[p] << 24) >> 8) | (d[p + 1] << 8) | d[p + 2]) / Q[c.kind]; p += 3; }
      else if (c.kind === 'seg') { const g = v.getUint16(p); p += 2; if (g !== 65535 && g >= segs) return false; s[o + c.off] = g === 65535 ? -1 : g; }
      else { s[o + c.off] = v.getInt16(p) / (c.kind === 'vel' ? Q.vel : Q.spin); p += 2; }
    }
    if (s[o + F.SAFE] < 0) return false;
    for (let k = 0; k < SPARSE.length; k++) { if (!(d[flags + (k >> 3)] & (1 << (k & 7)))) continue; const c = SPARSE[k], z = SIZE[c.kind]; if (p + z > d.length) return false;
      if (c.kind === 'timer') s[o + c.off] = v.getUint16(p) / Q.timer; else if (c.kind === 'signed') s[o + c.off] = v.getInt16(p) / Q.timer; else if (c.kind === 'byte') s[o + c.off] = d[p]; else { const x = c.kind === 'exact' ? v.getFloat64(p) : v.getFloat32(p); if (!Number.isFinite(x)) return false; s[o + c.off] = x; }
      p += z; }
  }
  return p === d.length;
}
