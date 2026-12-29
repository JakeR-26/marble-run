import { buildAway } from './mesher.ts'; // first: see there
import type { MarbleLook, SessionLike, SimEvent, Track, Transport } from '../types.ts';
import { IN_BOOST, IN_BRAKE, IN_DASH, IN_HOP, IN_LEFT, IN_RESET, IN_RIGHT, MARBLE_R, MAX_PLAYERS, START, STATUS } from '../types.ts';
import { World, F, STRIDE } from '../sim/world.ts';
import { botInput } from '../sim/bot.ts';
import { surfaceBelow } from '../track/query.ts';
import { getTrack, trackIds } from '../track/tracks/index.ts';
import { ChaseCam, planShot, warmCamera } from '../render/camera.ts';
import { raysFor } from '../render/meshkit.ts';
import { Fx } from '../render/fx.ts';
import { DEFAULT_LOOK, randomLook } from '../render/skins.ts';
import { Sound } from '../audio/sound.ts';
import { createLoopback, createTransportClient, createTransportHost } from '../net/index.ts';
import { createUI } from '../ui/index.ts';
import type { UIHooks } from '../ui/index.ts';
import { hashCode } from '../ui/menu.ts';
import { MSG } from '../net/messages.ts';
import { cleanName } from '../ui/store.ts';
import { HostSession, createSession, indexOf, isActive, nextTrackId } from './session.ts';
import type { MatchState } from './protocol.ts';
import { Drama } from './drama.ts';
import type { Callout } from './drama.ts';
import { Ears } from './ears.ts';
import { startTicker } from './ticker.ts';
import type { RaceView } from '../ui/hud.ts';
import { View } from './view.ts';
import { PREVIEW } from './protocol.ts';
import { claim, dropStay, keepStay, readStay, showInAddress, unclaim } from './room.ts';
import type { Stay } from './room.ts';
import { Recorder, Replay } from './replay.ts';
import type { Clip } from './replay.ts';

const KEYS: Record<string, number> = { KeyW: IN_BOOST, ArrowUp: IN_BOOST, KeyS: IN_BRAKE, ArrowDown: IN_BRAKE, KeyA: IN_LEFT, ArrowLeft: IN_LEFT, KeyD: IN_RIGHT, ArrowRight: IN_RIGHT, Space: IN_HOP, KeyR: 256, KeyQ: 512, KeyE: 1024 }; // 256: reset, 512 and 1024: dash left and right, see pressed()
/** Input bits for the keys held down. Opposites cancel out, since both at once means something else in the simulation; a dash key brings its own direction. */
export function pressed(keys: number): number {
  let b = keys & 255; if ((b & IN_RESET) === IN_RESET) b &= ~IN_RESET; if ((b & IN_DASH) === IN_DASH) b &= ~IN_DASH;
  const d = keys & 1536; if (d === 512 || d === 1024) b = (b & ~IN_RESET) | IN_DASH | (d === 512 ? IN_LEFT : IN_RIGHT); return keys & 256 ? b | IN_RESET : b;
}
const COUNT = 3.5; // seconds of countdown
const AWAY_MS = 60_000, UPDATE_MS = 180_000; // how long guests wait for a host who is refreshing the page, or who has yet to
const GONE: string[] = [MSG.hostAway, MSG.lost], NOT_YET: string[] = [...GONE, MSG.noRoom, MSG.unreachable, MSG.blocked];

/** Bots racing behind the menu. */
class Attract {
  readonly track: Track; readonly world: World; private acc = 0; t = 0;
  constructor(track: Track, looks: MarbleLook[]) { this.track = track; this.world = new World(track, MAX_PLAYERS, indexOf(track)); looks.forEach((l, i) => { this.world.setSize(i, l.size); this.world.place(i, i); }); this.world.startTick = 60; this.world.emitEvents = false; }
  update(dt: number) {
    this.t += dt; this.acc = Math.min(0.1, this.acc + dt); const w = this.world;
    while (this.acc >= 1 / 120) { this.acc -= 1 / 120; if ((w.tick & 3) === 0) for (let i = 0; i < w.n; i++) w.inputs[i] = botInput(w, i, 0.6); w.step(); }
  }
  pose(i: number, o: Float32Array) { const s = this.world.s, a = i * STRIDE, q = this.world.q, b = i * 4; o[0] = s[a]; o[1] = s[a + 1]; o[2] = s[a + 2]; for (let k = 0; k < 4; k++) o[3 + k] = q[b + k]; o[7] = s[a + 3]; o[8] = s[a + 4]; o[9] = s[a + 5]; }
}

export function startApp(canvas: HTMLCanvasElement, root: HTMLElement) {
  const view = new View(canvas), cam = new ChaseCam(), fx = new Fx(600), sound = new Sound();
  let session: SessionLike | null = null, attempt = 0, keys = 0, touch = 0, watching = -1, looksKey: unknown = null, shown: World | null = null;
  let menuId = trackIds()[Math.floor(Math.random() * trackIds().length)], attract: Attract | null = null;
  const menuLooks = Array.from({ length: MAX_PLAYERS }, (_, i) => randomLook(i * 7 + 3)), pose = new Float32Array(10), mine = new Float32Array(10), ground = new Float32Array(7);

  /** online: a room with friends, and for its host the secret and the settings that bring it back after a refresh. */
  const adopt = (t: Transport, online?: Partial<NonNullable<Stay['host']>>) => {
    let seated = false; inRoom = !!online;
    const s = (session = createSession(t, { name: ui.name, look: ui.look, vote: !!online, setup: online?.setup, ratings: ui.ratings })); warmId = ''; jobs.length = 0; watching = -1; looksKey = null; attract = null; beep = 0;
    const keep = () => { if (online) keepStay({ code: t.code, ...(s instanceof HostSession && online.key ? { host: { key: online.key, setup: s.setup } } : {}) }); };
    s.onChange = () => {
      if (s !== session) return; if (s.isHost) keep(); else if (!seated) { if (s.mySlot < 0 || !s.state.players.length) return; seated = true; until = 0; keep(); }
      judge(s); ui.sync();
    };
    replay = null; judged = false;
    s.onEvent = (e) => { if (s === session) onEvent(s, e); };
    s.onEmote = (slot, n) => { if (s === session) ui.emote(slot, n); };
    let told = -1e9; s.onMismatch = () => { if (s !== session || performance.now() - told < 20000) return; told = performance.now(); ui.toast('A friend has a different version of the game. Refresh the page to get the latest: the room stays open.', 9000); };
    s.onClosed = (m) => { if (s !== session || leaving) return; session = null; if (s.isHost) forget(m); else trouble(t.code, m, seated); };
    if (online) showInAddress(t.code); if (!s.isHost) return; // guests keep the cover until they have a seat
    keep(); ui.showLobby();
  };
  const reason = (e: unknown) => (e instanceof Error ? e.message : 'That did not work. Try again?');
  /** Give up on a room. */
  const forget = (m: string) => { until = 0; dropStay(); unclaim(); ui.showError(m); };
  const openRoom = (old?: Stay) => {
    const id = ++attempt; if (!old) unclaim();
    createTransportHost(old?.host && { code: old.code, key: old.host.key }).then((t) => { if (id !== attempt) return t.close(); if (!old) void claim(t.code); adopt(t, { key: t.key, setup: old?.host?.setup }); }, (e) => { if (id === attempt) ui.showError(reason(e)); });
  };
  /** Until when guests keep trying to get back into their room; 0 = one try. */
  let until = 0, leaving = false, inRoom = false;
  const joinRoom = (code: string) => {
    const id = ++attempt;
    createTransportClient(code, until && Math.max(8000, until - performance.now())).then((t) => { if (id !== attempt) t.close(); else adopt(t, {}); }, (e) => { if (id === attempt) trouble(code, reason(e), false); });
  };
  /** Turned away or cut off. Often it is only the host refreshing the page for an update: follow, and wait where that helps. */
  const trouble = (code: string, m: string, seated: boolean) => {
    const now = performance.now(), later = (ms: number) => { const id = attempt; setTimeout(() => { if (id === attempt) joinRoom(code); }, ms); };
    if (m === MSG.version) {
      if (!readStay()?.reloaded && keepStay({ code, reloaded: true })) { showInAddress(code); leaving = true; ui.setConnecting('Getting the latest version'); location.reload(); return; }
      if (!waitsForUpdate) { waitsForUpdate = true; until = now + UPDATE_MS; }
      if (now < until) { ui.setConnecting('You and the host have different versions of the game. Waiting for the host to refresh the page'); return later(4000); }
    } else if (seated && GONE.includes(m)) { until = now + AWAY_MS; waitsForUpdate = false; ui.showMenu(); ui.setConnecting('Lost the host of room ' + code + '. Waiting for them to come back'); return later(700); }
    else if (now < until && NOT_YET.includes(m)) return later(1500);
    if (m === MSG.kicked || m === MSG.hostLeft) showInAddress('');
    waitsForUpdate = false; forget(until && m === MSG.noRoom ? MSG.hostAway : m);
  };
  let waitsForUpdate = false;
  /** After a refresh: back to the room this tab was in, if the address still says so. */
  const comeBack = async () => {
    const old = readStay(); if (!old || old.code !== hashCode()) return;
    const id = ++attempt; ui.setConnecting('Getting you back into room ' + old.code);
    const runs = !!old.host && (await claim(old.code)); if (id !== attempt) return; if (runs) return openRoom(old);
    until = performance.now() + AWAY_MS; joinRoom(old.code);
  };
  addEventListener('pagehide', () => { leaving = true; }); addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted) location.reload(); }); // brought back by the back button, but its connections are gone
  /** The race is over: are there shortcuts worth another look? The best comes first, for those who skip the rest. Everybody watches it at their own pace, before their own results. */
  const rec = new Recorder(); let replay: Replay | null = null, reel: Clip[] = [], judged = false;
  const skipsOf = (s: SessionLike) => (s.state as MatchState).skips;
  function judge(s: SessionLike) {
    if (s.state.phase !== 'results') { judged = false; if (replay) { replay = null; cam.snap(); } return; }
    if (judged) return; judged = true; reel = s.world === shown && !document.hidden ? rec.take(skipsOf(s)) : []; if (reel.length && s.world) { replay = new Replay(reel[0], s.world); cam.snap(); fx.clear(); }
  }
  const endReplay = () => { if (!replay) return; replay = null; cam.snap(); fx.clear(); ui.sync(); };
  const nextReplay = () => { const c = replay && reel[reel.indexOf(replay.clip) + 1]; if (!c || !session?.world) return endReplay(); replay = new Replay(c, session.world); cam.snap(); fx.clear(); ui.sync(); };
  const quit = () => { attempt++; until = 0; waitsForUpdate = false; dropStay(); unclaim(); };
  const leave = () => { quit(); if (inRoom) showInAddress(''); const s = session; session = null; s?.leave(); fx.clear(); cam.snap(); ui.showMenu(); };
  const hooks: UIHooks = {
    playSolo() { quit(); adopt(createLoopback()); }, host() { quit(); openRoom(); }, join(code) { quit(); joinRoom(code); }, cancelConnect() { const s = session; quit(); session = null; s?.leave(); }, leave,
    profile(name, look) { session?.setName(name); session?.setLook(look); },
    settings(s) { sound.setVolume(s.volume); music = s.music; view.setQuality(s.quality); },
    session: () => session, touchInput(b) { const pressed = b & ~touch; touch = b; if (pressed & (IN_LEFT | IN_RIGHT) && session?.world && spectating(session)) cycle(session, pressed & IN_LEFT ? -1 : 1); }, sound(k) { sound.unlock(); sound.ui(k); },
    replay: () => (replay && session ? { ...replay.clip.cut, nr: reel.indexOf(replay.clip) + 1, of: reel.length } : null), skipReplay: endReplay, nextReplay,
  };
  let music = false;
  const ui = createUI(root, hooks);

  function onEvent(s: SessionLike, e: SimEvent) {
    if (replay) return;
    ui.event(e); if (e.type !== 'finish' || e.i !== s.mySlot || !drama.myPlace) drama.event(e); const l = lookOf(s, e.i), dx = e.x - cam.eye[0], dy = e.y - cam.eye[1], dz = e.z - cam.eye[2], d = Math.hypot(dx, dy, dz);
    if (document.hidden && e.type !== 'go') return; // nobody is looking; effects would pile up until the tab comes back
    const eye = Math.max(0, watching), mineToo = e.i === eye || (e.type === 'hit' && e.j === eye);
    if (d < 90 && l) fx.event(e, l); sound.event(e, mineToo, Math.max(0, d - 7)); if (mineToo) feel(s.world!, e, eye);
    if (e.type === 'go' && s.track) { const t = s.track, a = t.spawns[0], b = t.spawns[t.spawns.length - 1], sy = Math.sin(t.spawnYaw), cy = Math.cos(t.spawnYaw); fx.gate((a[0] + b[0]) / 2 + sy * 0.9, (a[1] + b[1]) / 2 - MARBLE_R, (a[2] + b[2]) / 2 + cy * 0.9, -cy, sy, START.lane * 6); cam.surge(0.5); }
    if (e.type === 'finish') { const me = e.i === s.mySlot; if (me) party = drama.myPlace === 1 ? 2.2 : drama.myPlace <= 3 ? 1 : 0.3; if (me || drama.home === 1) sound.cheer(me ? (drama.myPlace === 1 ? 1 : drama.myPlace <= 3 ? 0.75 : 0.5) : 0.35); }
  }
  /** Knocks to the marble on screen are felt as well as seen. */
  function feel(w: World, e: SimEvent, i: number) {
    const o = i * STRIDE, v = w.s; let k = 0, x = -v[o + F.VX], y = 0, z = -v[o + F.VZ];
    if (e.type === 'hit') { const p = (e.i === i ? e.j : e.i) * STRIDE; k = (e.strength - 2.5) / 9; x = v[o] - v[p]; y = v[o + 1] - v[p + 1]; z = v[o + 2] - v[p + 2]; }
    else if (e.type === 'peg') k = (e.strength - 3) / 14; else if (e.type === 'wall') { k = (e.strength - 5) / 18; x = v[o + F.VZ]; z = -v[o + F.VX]; if (!e.j) { x = -x; z = -z; } }
    else if (e.type === 'land') { k = (e.strength - 5) / 14; x = z = 0; y = -1; } else if (e.type === 'bumper') { k = e.j === -2 ? 1 : 0.45; if (e.j === -2) cam.surge(1); if (e.j === -1) { x = z = 0; y = -1; } }
    if (k > 0) cam.kick(Math.min(1, k), x, y, z);
  }
  const looks: MarbleLook[] = [];
  const lookOf = (s: SessionLike, i: number) => looks[i] ?? s.state.players.find((p) => p.slot === i)?.look;
  function syncLooks(s: SessionLike) {
    if (looksKey === s.state.players) return; looksKey = s.state.players;
    for (let i = 0; i < MAX_PLAYERS; i++) looks[i] = DEFAULT_LOOK; for (const p of s.state.players) looks[p.slot] = p.look; view.setLooks(looks.slice());
  }

  addEventListener('keydown', (e: KeyboardEvent) => {
    sound.unlock(); const b = KEYS[e.code]; if (!b || e.ctrlKey || e.metaKey || e.altKey || ui.capturing) return; e.preventDefault(); keys |= b;
    if (!e.repeat && session?.world && (b === IN_LEFT || b === IN_RIGHT) && spectating(session)) cycle(session, b === IN_LEFT ? -1 : 1);
  });
  addEventListener('keyup', (e: KeyboardEvent) => { const b = KEYS[e.code]; if (b) keys &= ~b; });
  addEventListener('blur', () => { keys = 0; }); addEventListener('pointerdown', () => sound.unlock());

  const done = (w: World, i: number) => w.s[i * STRIDE + F.STATUS] === STATUS.FINISHED;
  const spectating = (s: SessionLike) => !isActive(s, s.mySlot) || (done(s.world!, s.mySlot) && s.raceTime() > s.world!.s[s.mySlot * STRIDE + F.FINISH] / 120 + 3);
  function cycle(s: SessionLike, d: number) { handsOff = 14; for (let k = 1; k <= MAX_PLAYERS; k++) { const i = (watching + d * k + MAX_PLAYERS * 2) % MAX_PLAYERS; if (isActive(s, i)) { watching = i; return; } } }
  function target(s: SessionLike): number {
    if (!spectating(s)) return (watching = s.mySlot);
    // nobody at the controls: follow the best marble still out there, move on once it is home, and look round the others every few seconds
    const w = s.world!, out = watching < 0 || !isActive(s, watching), home = !out && done(w, watching); if (home) homeFor += frameDt; else homeFor = 0; handsOff -= frameDt; stay += frameDt;
    if (out || (handsOff <= 0 && (home ? homeFor > 1.3 : stay > 7))) {
      let pick = -1, first = -1, seen = out || home; for (let a = 0; a < drama.count; a++) { const i = drama.order[a]; if (done(w, i)) continue; if (first < 0) first = i; if (seen && pick < 0) pick = i; if (i === watching) seen = true; }
      if (pick < 0) pick = first; if (pick >= 0) watching = pick; else if (out) watching = drama.order[0]; stay = homeFor = 0;
    }
    return watching;
  }
  let stay = 0, handsOff = 0, homeFor = 0, frameDt = 0, party = 0, popT = 0, tow = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), calls: Callout[] = [], ears = new Ears();
  const drama = new Drama((c) => { if (calls.length < 8) calls.push(c); }, (i) => { const n = session?.state.players.find((p) => p.slot === i)?.name; return n ? cleanName(n) : 'A stranger'; });
  function mask(s: SessionLike) { let m = 0; for (let i = 0; i < MAX_PLAYERS; i++) if (isActive(s, i)) m |= 1 << i; return m; }
  function begin(w: World, t: Track) { shown = w; rec.reset(); replay = null; fx.clear(); cam.snap(); beep = 0; party = tow = 0; watching = -1; handsOff = 0; calls.length = 0; drama.reset(t); sound.tense(false); warmId = ''; jobs.length = 0; warmed.clear(); }

  /** The next race's track, meshes and tables, one part every few frames while nobody is driving, so that the countdown starts without a hitch. */
  let warmId = '', jobAt = 0; const warmed = new Set<string>(), jobs: (() => void)[] = [], slow = [0, ''] as [number, string];
  function plan(id: string, wait: number) {
    if (id === warmId) return; warmId = id; jobs.length = 0; jobAt = performance.now() + wait; let t: Track | null = null; const later = (f: (t: Track) => void) => jobs.push(() => { if (t) f(t); });
    jobs.push(() => { try { t = getTrack(id); } catch { /* not a track we know */ } });
    later(indexOf); later((t) => new World(t, MAX_PLAYERS, indexOf(t))); later(warmCamera); later((t) => view.warm(t, 2));
    const show = (t: Track) => { warmed.add(id); if (session && !session.world) view.setTrack(t); };
    const shot = (t: Track) => planShot(t, view.warm(t, 1).scenery!);
    later((t) => buildAway(id, (r) => { if (id !== warmId) return; if (r) { view.adopt(t, r.mesh, r.scenery); later(shot); later(show); } else { later(raysFor); later((t) => view.warm(t, 0)); later((t) => view.warm(t, 1)); later(shot); later(show); } }));
  }
  function work(now: number) { if (!jobs.length || now < jobAt) return; const n = jobs.length, t = performance.now(); jobs.shift()!(); const ms = performance.now() - t; if (ms > slow[0]) { slow[0] = ms; slow[1] = warmId + ' jobs left ' + (n - 1); } jobAt = performance.now() + Math.max(50, ms * 1.5); }

  let last = performance.now(), lastSim = last, followed = -1, followDist = 7;
  const follow = (i: number) => { followed = i; followDist = Math.min(9, Math.hypot(mine[0] - cam.eye[0], mine[1] - cam.eye[1], mine[2] - cam.eye[2])); };
  /** s = null: the bots behind the menu. */
  function drawMarbles(w: World, s: { pose(i: number, out: Float32Array): void } | null, m: number, lk: MarbleLook[], dt: number) {
    seen.fill(0);
    for (let i = 0; i < w.n; i++) {
      if (s) { if (!(m & (1 << i))) continue; s.pose(i, pose); } else attract!.pose(i, pose); const x = pose[0] - cam.eye[0], y = pose[1] - cam.eye[1], z = pose[2] - cam.eye[2]; if (x * x + y * y + z * z > 62500) continue;
      seen[i] = 1; spots[i * 3] = pose[0]; spots[i * 3 + 1] = pose[1]; spots[i * 3 + 2] = pose[2];
      const near = x * x + y * y + z * z < 8100, o = i * STRIDE, ghost = w.s[o + F.GHOST] > 0 && w.s[o + F.STATUS] === STATUS.RACING; let g: Float32Array | null = null;
      if (near) {
        if (w.grounded[i]) { for (let k = 0; k < 3; k++) { ground[3 + k] = w.normal[i * 3 + k]; ground[k] = pose[k] - ground[3 + k] * w.rad[i]; } ground[6] = 0; g = ground; }
        else if (surfaceBelow(w.index, pose[0], pose[1], pose[2], ground) && ground[6] < 14) { ground[6] = Math.max(0, ground[6] - w.rad[i]); g = ground; }
        const l = lk[i]; if (l) fx.trail(i, l, pose[0], pose[1], pose[2], pose[7], pose[8], pose[9], dt);
      }
      // only a marble right in front of the lens AND in line with ours turns see-through; all others stay solid, because they are
      const d = Math.hypot(x, y, z), fx0 = mine[0] - cam.eye[0], fy0 = mine[1] - cam.eye[1], fz0 = mine[2] - cam.eye[2], al = (x * fx0 + y * fy0 + z * fz0) / followDist, off = Math.sqrt(Math.max(0, d * d - al * al));
      const clear = i === followed || al <= 0 || al > followDist * 0.6 || off > 1 ? 1 : 0.4;
      view.marble(i, pose, ghost ? Math.min(0.55, clear) : clear, g, clear === 1);
    }
  }

  function frame(now: number) {
    requestAnimationFrame(frame);
    const t0 = performance.now(), gap = now - last, dt = (frameDt = Math.min(0.1, gap / 1000)); last = now; if (document.hidden) return;
    const s = session; if (s) step(s, now); if (session !== s) return;
    sound.update(dt);
    const w = s?.world ?? null, t = s?.track ?? null;
    if (s && w && t) {
      if (w !== shown) begin(w, t); // no trails or confetti from the last place
      view.pace(gap, t0); view.setTrack(t); syncLooks(s); cam.aspect = innerWidth / (innerHeight || 1); const time = s.raceTime(), m = mask(s); if (s.state.phase === 'race' && time > 0) { rec.want(skipsOf(s)); rec.push(s, w, time); }
      if (replay) { again(s, replay, t, dt, now); return; }
      drama.update(w, time, dt, m, s.mySlot); const i = target(s); s.pose(i, mine); cam.still = still.matches;
      if (time < -COUNT) { planShot(t, view.warm(t, 1).scenery!); cam.preview(time + COUNT + PREVIEW, t, PREVIEW); view.lit = cam.trail(time + COUNT + PREVIEW, t, PREVIEW, view.lights); }
      else if (time < -0.9) { cam.lineup(time + COUNT, t, COUNT - 0.9); if (time > -3 && Math.ceil(-time) !== beep) sound.countdown((beep = Math.ceil(-time))); }
      else { if (time < 0 && beep !== 1) sound.countdown((beep = 1)); if (time > 0) beep = 0; cam.update(dt, mine, w, i); }
      follow(time < 0 ? -1 : i); if (time < 0) followDist = 3;
      const o = i * STRIDE, racing = w.s[o + F.STATUS] === STATUS.RACING, sp = Math.hypot(mine[7], mine[8], mine[9]), clock = time + w.startTick / 120; tow += ((racing && w.draft[i] ? 1 : 0) - tow) * (1 - Math.exp(-dt / (w.draft[i] ? 0.5 : 0.18)));
      if (!cam.still && racing && time > 0) fx.streaks(mine[0], mine[1], mine[2], mine[7], mine[8], mine[9], Math.max(0, Math.min(1, (sp - 20) / 14)), tow > 0.15 ? tow : 0, dt);
      if (party > 0) { party -= dt; if ((popT -= dt) < 0) { popT = 0.16; const a = s.mySlot; if (seen[a]) fx.confetti(spots[a * 3] + (Math.random() - 0.5) * 7, spots[a * 3 + 1], spots[a * 3 + 2] + (Math.random() - 0.5) * 7); } }
      sound.draft(tow > 0.1 && s.state.phase === 'race' ? tow : 0); if (time > 0) ears.update(w, i, clock, mine[0], mine[1], mine[2], dt, sound); sound.tense(drama.stretch && s.state.phase === 'race');
      fx.update(dt); view.begin(cam, now / 1000); drawMarbles(w, s, m, looks, dt);
      const seg = w.s[i * STRIDE + F.SEG]; sound.roll(sp, w.grounded[i] === 1, seg >= 0 ? t.ribbons[w.index.segRibbon[seg]].style : 'main'); sound.music(music ? t.theme : null);
      view.end(t, clock, time, fx); hud.tow = tow; hud.time = time; hud.fps = view.fps; hud.watching = i; ui.frame(hud); if (ui.screen !== 'race') calls.length = 0;
      if (s.state.phase === 'results') { const next = nextTrackId(s.state), id = next && warmed.has(next) ? s.state.ballot.find((b) => !warmed.has(b)) : next; if (id) plan(id, 1500); work(now); } // the likely one first, then whatever else the vote may turn to
    } else if (!s) {
      if (ui.opaque) return; view.pace(gap, t0);
      if (!attract || attract.t > 75) { if (attract) { const l = trackIds(); menuId = l[(l.indexOf(menuId) + 1) % l.length]; } attract = new Attract(getTrack(menuId), menuLooks); view.setTrack(attract.track); view.setLooks(menuLooks); fx.clear(); cam.snap(); shown = null; warmId = ''; jobs.length = 0; }
      sound.tense(false); sound.draft(0); sound.belt(0);
      const a = attract; a.update(dt); cam.aspect = innerWidth / (innerHeight || 1); let lead = 0; { a.world.order(order); lead = order[Math.min(5, order.length - 1)]; } if (a.t < 0.05 || Math.floor(a.t / 12) !== Math.floor((a.t - dt) / 12)) star = lead;
      a.pose(star, mine); cam.update(dt, mine, a.world, star); follow(star); fx.update(dt); view.begin(cam, now / 1000);
      drawMarbles(a.world, null, 0, menuLooks, dt); view.end(a.track, a.world.tick / 120, a.t, fx); sound.music(music ? a.track.theme : null); sound.roll(0, false, 'main');
    } else { // lobby: get the next track's meshes ready
      plan(nextTrackId(s.state) ?? s.state.trackId, 200); if (jobs.length) work(now); else { syncLooks(s); view.stepSkins(); }
      sound.tense(false); sound.draft(0); sound.belt(0);
      sound.music(null);
    }
  }
  /** One frame of the replay, in place of the race. */
  function again(s: SessionLike, r: Replay, t: Track, dt: number, now: number) {
    r.update(dt); if (r.over) return nextReplay(); const i = r.clip.cut.slot; r.pose(i, mine); cam.still = still.matches; cam.update(dt, mine, r.world, i); follow(i);
    sound.tense(false); sound.draft(0); sound.belt(0); sound.roll(Math.hypot(mine[7], mine[8], mine[9]), r.world.grounded[i] === 1, 'main'); sound.music(music ? t.theme : null);
    fx.update(dt); view.begin(cam, now / 1000); drawMarbles(r.world, r, r.mask, looks, dt); view.end(t, r.clock, r.t, fx);
  }
  let star = 0, beep = 0; const order: number[] = []; const seen = new Uint8Array(MAX_PLAYERS), spots = new Float32Array(MAX_PLAYERS * 3);
  const hud: RaceView = { time: 0, fps: 60, watching: 0, drama, calls, vp: cam.viewProj, seen, spots, tow: 0 };
  function step(s: SessionLike, now: number) { lastSim = now; s.setInput(ui.capturing || spectating0(s) ? 0 : pressed(keys) | touch); s.update(now); }
  const spectating0 = (s: SessionLike) => !s.world || !isActive(s, s.mySlot);
  // keeps a hidden or very slow tab simulating and talking to the others
  startTicker((now) => { if (session && (document.hidden || now - last > 100 || now - lastSim > 24)) step(session, now); });
  requestAnimationFrame(frame); ui.showMenu(); void comeBack();
  Object.assign(globalThis, { __mr: { view, cam, fx, sound, drama, slow, get session() { return session; }, ui, get attract() { return attract; }, get replay() { return replay; }, rec } }); // handy in the console
}
