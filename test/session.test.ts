import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SessionLike, SimEvent, Transport } from '../src/types.ts';
import { HOST_ID, MAX_PLAYERS, MAX_RACES, STATUS } from '../src/types.ts';
import { F, STRIDE } from '../src/sim/world.ts';
import { botInput } from '../src/sim/bot.ts';
import { TRACK_FACTORIES, trackIds } from '../src/track/tracks/index.ts';
import { CATALOG } from '../src/track/tracks/catalog.ts';
import { TrackBuilder } from '../src/track/builder.ts';
import { demo } from '../src/track/tracks/demo.ts';
import { DEFAULT_LOOK, randomLook } from '../src/render/skins.ts';
import { ClientSession, HostSession, createSession, isActive, isDouble, matchOf, nextTrackId } from '../src/game/session.ts';
import type { Setup } from '../src/game/session.ts';
import { Ratings } from '../src/game/ratings.ts';
import * as P from '../src/game/protocol.ts';
import { createLoopback } from '../src/net/loopback.ts';

TRACK_FACTORIES.demo = demo;
/** As big as they come: 4500 m, 700 m of height, 600 m wide. */
let bigBuilt = 0;
TRACK_FACTORIES.big = () => {
  bigBuilt++; const b = new TrackBuilder({ id: 'big', name: 'Big', blurb: '', theme: 'sky', parTime: 260 }); let t = b.start({}, 720).straight(150, { slope: 9, left: 7, right: 7 });
  for (let i = 0; i < 7; i++) { const d = i % 2 ? -1 : 1; t = t.turn(90 * d, 20, { bank: 28 * d }).straight(520, { bank: 0, slope: 9 }).turn(-90 * d, 20, { bank: -28 * d }).straight(30, { bank: 0 }); }
  return b.finish(t, 30);
};

const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Deterministic star network on a virtual clock, latency per client. */
class Net {
  now = 0; rand: () => number; q: { at: number; n: number; run: () => void }[] = []; n = 0; peers = new Map<string, any>(); host: any; jitter: number; loss: number;
  bytes = 0; packets = 0; biggest = 0;
  constructor(seed: number, jitter: number, loss: number) {
    this.rand = rng(seed); this.jitter = jitter; this.loss = loss; const net = this;
    this.host = { isHost: true, code: 'TEST', onMessage() {}, onJoin() {}, onLeave() {}, onClosed() {}, open: true,
      send(to: string | null, d: Uint8Array, rel: boolean) { if (!this.open) return; for (const [id, c] of net.peers) if (to === null || to === id) { net.bytes += d.length; net.packets++; if (!rel) net.biggest = Math.max(net.biggest, d.length); const b = d.slice(); net.post(c, 'down', rel, () => c.open && c.onMessage(HOST_ID, b)); } },
      rtt: (id: string) => (net.peers.has(id) ? 2 * net.peers.get(id).lat + net.jitter : -1),
      close() { this.open = false; for (const c of net.peers.values()) net.post(c, 'down', true, () => { if (c.open) { c.open = false; c.onClosed('gone'); } }); } };
  }
  post(c: any, dir: string, rel: boolean, run: () => void) {
    let at = this.now + c.lat + this.rand() * this.jitter; if (this.rand() < this.loss) { if (!rel) return; at += 2 * c.lat + this.jitter; }
    if (rel) at = c[dir] = Math.max(at, c[dir]); this.q.push({ at, n: this.n++, run });
  }
  connect(lat: number): any {
    const net = this, id = 'c' + this.n++, c: any = { isHost: false, code: 'TEST', id, lat, up: 0, down: 0, open: true, onMessage() {}, onJoin() {}, onLeave() {}, onClosed() {},
      send(_to: string | null, d: Uint8Array, rel: boolean) { if (!c.open) return; const b = d.slice(); net.post(c, 'up', rel, () => net.host.open && net.peers.has(id) && net.host.onMessage(id, b)); },
      rtt: () => 2 * lat + net.jitter,
      close() { if (!c.open) return; c.open = false; net.post(c, 'up', true, () => { if (net.peers.delete(id)) net.host.onLeave(id); }); } };
    this.peers.set(id, c); return c;
  }
  advance(ms: number) { const end = this.now + ms; for (;;) { let k = -1; for (let i = 0; i < this.q.length; i++) if (this.q[i].at <= end && (k < 0 || this.q[i].at < this.q[k].at || (this.q[i].at === this.q[k].at && this.q[i].n < this.q[k].n))) k = i; if (k < 0) break; const e = this.q.splice(k, 1)[0]; this.now = Math.max(this.now, e.at); e.run(); } this.now = end; }
}

interface Player { s: SessionLike; t: any; events: SimEvent[]; closed: string; rand: () => number; own: number[]; contact: number[]; lastHit: number; ms: number; frames: number; worstMs: number; drive: number }
class Party {
  net: Net; all: Player[] = []; host: SessionLike; frame = 0;
  constructor(seed: number, o: { jitter?: number; loss?: number } = {}) { this.net = new Net(seed, o.jitter ?? 30, o.loss ?? 0.05); this.host = this.add(this.net.host, 'Host').s; this.races(1); }
  races(n: number) { this.host.setPlaylist(new Array(n).fill('demo')); }
  add(t: any, name: string, token?: string): Player {
    const k = this.all.length, rand = rng(1000 + k * 77);
    const s = createSession(t as Transport, { name, look: randomLook(k), token: token ?? 'token000' + k, rand });
    const p: Player = { s, t, events: [], closed: '', rand, own: [], contact: [], lastHit: -999, ms: 0, frames: 0, worstMs: 0, drive: 0.3 + 0.6 * rand() };
    s.onEvent = (e) => { p.events.push(e); if (e.type === 'hit' && (e.i === s.mySlot || e.j === s.mySlot)) p.lastHit = e.tick; }; s.onClosed = (m) => { assert.equal(p.closed, ''); p.closed = m; };
    if (s instanceof ClientSession) s.onReconcile = (e) => { const w = s.world!; if (w.s[s.mySlot * STRIDE + F.STATUS] !== STATUS.RACING) return; p.own.push(e); if (w.tick - p.lastHit < 60) p.contact.push(e); };
    this.all.push(p); return p;
  }
  join(lat: number, name = 'P' + this.all.length, token?: string) { return this.add(this.net.connect(lat), name, token); }
  /** People steer like a bot with moods: they change keys at moments nobody can predict. */
  drive(p: Player) {
    const s = p.s, w = s.world; if (!w || s.mySlot < 0 || !isActive(s, s.mySlot)) return;
    if (p.rand() < 0.25) s.setInput(p.rand() < 0.12 ? Math.floor(p.rand() * 256) : botInput(w, s.mySlot, p.drive));
  }
  run(ms: number, until?: () => boolean): boolean {
    const end = this.net.now + ms;
    while (this.net.now < end) {
      this.net.advance(1000 / 60 / 4); const k = this.frame++ & 3; // frames of different players do not coincide
      for (let i = k; i < this.all.length; i += 4) { const p = this.all[i]; if (p.closed) continue; this.drive(p); const t = performance.now(); p.s.update(this.net.now); const d = performance.now() - t; p.ms += d; p.frames++; p.worstMs = Math.max(p.worstMs, d); }
      if (until?.()) return true;
    }
    return !until;
  }
  phase(ph: string, ms = 200000) { assert.ok(this.run(ms, () => this.all.every((p) => p.closed || !p.t.open || p.s.state.phase === ph)), 'everyone reaches ' + ph); }
}
const pct = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0; };
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

function noDuplicates(p: Player) { for (const type of ['fall', 'respawn', 'finish', 'go'] as const) { const seen = new Map<number, number>(); for (const e of p.events) if (e.type === type) { const l = seen.get(e.i); assert.ok(l === undefined || (type === 'fall' || type === 'respawn') && e.tick - l >= 100, `${type} of ${e.i} shown twice (${l}, ${e.tick})`); seen.set(e.i, e.tick); } } }

test('12 people, one-way latency 40-150 ms, 30 ms jitter, 5 % loss: same results for all', () => {
  const g = new Party(1); for (let i = 1; i < 12; i++) g.join(40 + 10 * i);
  g.run(2000); assert.deepEqual(g.all.map((p) => p.s.mySlot).sort((a, b) => a - b), [...Array(12).keys()]); assert.equal(g.host.state.players.filter((p) => p.bot).length, 0);
  g.races(1); g.host.start(); g.phase('countdown'); g.phase('race');
  const pose = new Float32Array(10), last = g.all.map(() => [0, 0, 0]); let worst = 0; const steps: number[] = [];
  g.run(60000, () => { if (g.frame % 4 === 0) g.all.forEach((p, i) => { if (!p.s.world || p.s.state.phase !== 'race') return; p.s.pose(p.s.mySlot, pose); const l = last[i], o = p.s.mySlot * STRIDE, v = p.s.world.speed(p.s.mySlot), d = Math.hypot(pose[0] - l[0], pose[1] - l[1], pose[2] - l[2]); if (i && l[0] && p.s.world.s[o + F.GHOST] === 0) { steps.push(Math.abs(d - v / 60)); worst = Math.max(worst, d - v / 60); } l[0] = pose[0]; l[1] = pose[1]; l[2] = pose[2]; }); return g.host.state.phase === 'results'; });
  const seconds = (g.net.now - 2000) / 1000;
  g.phase('results'); const end = g.host.world!.tick; g.run(1500);
  const r = g.host.state.results; assert.equal(r.length, 12); assert.ok(r.some((x) => x.time > 0));
  for (const p of g.all) { assert.deepEqual(p.s.state.results, r); noDuplicates(p); assert.equal(p.events.filter((e) => e.type === 'go').length, 1); assert.equal(p.events.filter((e) => e.type === 'finish' && e.tick <= end).length, r.filter((x) => x.time >= 0).length); }
  const mbit = (g.net.bytes + g.net.packets * 90) * 8 / seconds / 1e6;
  console.log(`  host upload ${mbit.toFixed(2)} Mbit/s incl. overhead, biggest unreliable packet ${g.net.biggest} B; shown per-frame step differs from speed: mean ${mean(steps).toFixed(4)} m, p99 ${pct(steps, 0.99).toFixed(3)}, worst ${worst.toFixed(2)}`);
  assert.ok(mbit < 2.5 && g.net.biggest < 800);
});

for (const [rtt, limit] of [[80, 0.35], [100, 0.5]] as const) test(`own marble correction and CPU at ${rtt} ms RTT`, () => {
  const g = new Party(7, { jitter: 10, loss: 0.02 }); for (let i = 1; i < 12; i++) g.join(rtt / 2 - 5);
  g.run(1500); g.races(1); g.host.start(); g.phase('race'); for (const p of g.all) { p.ms = p.frames = p.worstMs = 0; } g.phase('results');
  const own = g.all.slice(1).flatMap((p) => p.own), hit = g.all.slice(1).flatMap((p) => p.contact), c = g.all.slice(1), st = c.map((p) => (p.s as ClientSession).stats);
  const cpu = mean(c.map((p) => p.ms / p.frames));
  console.log(`  raw error of own marble (m): mean ${mean(own).toFixed(4)} p95 ${pct(own, 0.95).toFixed(3)} p99 ${pct(own, 0.99).toFixed(3)} max ${pct(own, 1).toFixed(2)} (${own.length}); within 0.5 s of a marble hit: mean ${mean(hit).toFixed(4)} p95 ${pct(hit, 0.95).toFixed(3)} (${hit.length})`);
  console.log(`  client CPU per frame ${cpu.toFixed(3)} ms, worst frame ${Math.max(...c.map((p) => p.worstMs)).toFixed(1)} ms; host ${(g.all[0].ms / g.all[0].frames).toFixed(3)} ms; lead ${mean(st.map((s) => s.lead)).toFixed(1)} ticks, ${(mean(st.map((s) => s.resimTicks / s.snapshots))).toFixed(1)} ticks re-simulated per snapshot, ${Math.round(100 * mean(st.map((s) => s.agreed / s.snapshots)))} % agreed`);
  assert.ok(pct(hit, 0.95) < limit, 'p95 near contacts'); assert.ok(pct(own, 0.95) < limit); assert.ok(cpu < 2);
});

test('the gate opens at the same moment for everybody, and inputs arrive in time', () => {
  const g = new Party(3); g.join(20); g.join(75); g.join(150); g.run(1500); g.host.start(); const at: number[] = [];
  g.run(6000, () => { g.all.forEach((p, i) => { if (at[i] === undefined && p.s.raceTime() >= 0 && p.s.world) at[i] = g.net.now; }); return at.filter((x) => x).length === 4; });
  assert.ok(Math.max(...at) - Math.min(...at) < 260, 'gate spread ' + at); console.log('  gate opens, ms relative to the host:', at.map((x) => Math.round(x - at[0])).join(' '));
  g.run(5000); for (const p of g.all.slice(1)) assert.ok((p.s as ClientSession).stats.margin > -3, 'margin ' + (p.s as ClientSession).stats.margin);
});

test('late join spectates, leaver becomes a bot, rejoin gets the marble back', () => {
  const g = new Party(5); const a = g.join(40, 'Ann'), b = g.join(60, 'Ben'); g.run(1200); g.host.setBots(6); g.races(2); g.run(400);
  assert.equal(a.s.state.players.length, 6); assert.equal(a.s.state.players.filter((p) => p.bot).length, 3);
  g.host.start(); g.phase('race'); g.run(4000);
  const late = g.join(80, 'Late'); g.run(1500);
  assert.equal(late.s.mySlot, 6); assert.equal(late.s.state.phase, 'race'); assert.ok(late.s.world && !isActive(late.s, 6) && isActive(late.s, 1));
  const hw = g.host.world!, near = (s: SessionLike, i: number) => Math.hypot(...[0, 1, 2].map((c) => s.world!.s[i * STRIDE + c] - hw.s[i * STRIDE + c]));
  assert.ok(near(late.s, 0) < 12, 'the spectator sees the race'); assert.equal(hw.order([]).slice(-6).includes(6), true);
  const slot = b.s.mySlot; b.s.leave(); assert.equal(b.s.world, null); g.run(1500);
  let info = g.host.state.players.find((p) => p.slot === slot)!; assert.ok(info.bot && !info.connected && info.name === 'Ben');
  const again = g.join(60, 'Ben', 'token0002'); g.run(1200); assert.equal(again.s.mySlot, slot);
  info = a.s.state.players.find((p) => p.slot === slot)!; assert.ok(!info.bot && info.connected && info.name === 'Ben'); assert.ok(isActive(again.s, slot) && near(again.s, slot) < 12);
  g.phase('results'); g.host.next(); g.phase('countdown'); assert.ok(isActive(late.s, 6)); assert.equal(g.host.state.round, 2); assert.equal(b.closed, '');
});

test('a full field: a latecomer takes over a bot; a 13th person is refused politely', () => {
  const g = new Party(6); g.host.setBots(12); g.run(100); g.host.start(); g.run(6000); const a = g.join(30); g.run(800);
  assert.equal(a.s.mySlot, 11); assert.ok(isActive(a.s, 11)); assert.equal(g.host.state.players.length, 12); assert.equal(g.host.state.players.filter((p) => p.bot).length, 10);
  for (let i = 0; i < 10; i++) g.join(30); g.run(800); const extra = g.join(30); g.run(800); assert.match(extra.closed, /full/i);
});

test('host quits, kick, silent host', () => {
  const g = new Party(8); const a = g.join(40), b = g.join(90); g.run(1000); g.host.kick(a.s.mySlot); g.run(1000); assert.match(a.closed, /removed/); assert.equal(a.s.world, null);
  const back = g.join(40, 'P1', 'token0001'); g.run(1000); assert.match(back.closed, /removed/);
  g.host.start(); g.run(5000); assert.ok(b.s.world); g.host.leave(); g.run(1000); assert.match(b.closed, /host closed/i); assert.equal(b.s.world, null);
  const h = new Party(9), c = h.join(40); h.run(1000); h.all[0].closed = 'frozen'; h.run(20000); assert.match(c.closed, /lost/i);
});

test('garbage never throws, never corrupts', () => {
  const g = new Party(10); const a = g.join(30), evil = g.net.connect(20), half = g.join(50); g.run(1000); g.host.start(); g.run(5000);
  const r = rng(99), send = (d: Uint8Array) => { evil.send(null, d, true); a.t.send(null, d, true); g.net.host.send(null, d, true); };
  const w = g.host.world!, good = P.packSnapshot({ raceId: 1, tick: w.tick, mask: 63, bots: 0, s: w.s, grounded: w.grounded, inputs: w.inputs, margin: new Int8Array(12) }).slice();
  a.s.onClosed = () => {}; const text = (t: number, s: string) => { const b = new TextEncoder().encode(s), d = new Uint8Array(b.length + 1); d[0] = t; d.set(b, 1); return d; };
  for (let k = 0; k < 3000; k++) {
    let d: Uint8Array;
    if (k % 3 === 0) { d = new Uint8Array(Math.floor(r() * 60)); for (let i = 0; i < d.length; i++) d[i] = r() * 256; if (d.length) d[0] = [1, 2, 3, 4, 5, 20, 21, 22, 23, 24, 77][Math.floor(r() * 10)]; if (d[0] === 20) d = d.slice(0, 9); }
    else if (k % 3 === 1) { d = good.slice(0, r() < 0.3 ? Math.floor(r() * good.length) : good.length); for (let i = 0; i < 4; i++) d[Math.floor(r() * d.length)] = r() * 256; if (d.length > 6) { d[2] = d[3] = 0; } d[0] = 22; }
    else d = text([1, 2, 21][k % 9 >> 1] ?? 21, ['{', 'null', '[]', '{"phase":"race"}', '{"v":1,"name":{"a":1},"look":[],"token":5}', '{"phase":"race","playlist":["demo"],"race":{"id":1,"track":"nope","grid":[],"skill":[]},"players":[{"slot":-1},{"slot":1e9},null,5]}'.slice(0, r() < 0.5 ? 60 : undefined)][Math.floor(r() * 6)]);
    if (d[0] === 21 && d.length > 100) continue; // a host that names an unknown track ends the session by design; tested below
    send(d); if (k % 50 === 0) g.run(50);
  }
  g.run(3000);
  for (const p of [g.all[0], a, half]) { assert.equal(p.closed, ''); for (let i = 0; i < 12; i++) assert.ok(Number.isFinite(p.s.world!.s[i * STRIDE] + p.s.world!.s[i * STRIDE + F.VX]) , 'finite'); assert.ok(p.s.state.players.length >= 3); }
  assert.ok(g.host.state.players.every((p) => p.name.length <= 16 && p.slot >= 0 && p.slot < 12)); g.phase('results');
  assert.equal(P.sanitizeName('  a\u202Eb\u0000\u200Bc\n d  '), 'abc d'); assert.equal(P.sanitizeName('\u200b\u3164'), 'Marble'); assert.equal(P.sanitizeName('x'.repeat(99)).length, 16); assert.equal(P.sanitizeName(5), 'Marble'); assert.equal(P.sanitizeName('🎱'.repeat(20)), '🎱'.repeat(8));
});

test('look, name, ready and emote spam is limited but the last change wins', () => {
  const g = new Party(11); const a = g.join(20, 'Host'), b = g.join(20); g.run(800); assert.equal(g.host.state.players[1].name, 'Host 2');
  let seen = 0, changes = 0; b.s.onEmote = () => seen++; b.s.onChange = () => changes++;
  for (let k = 0; k < 300; k++) { a.s.setLook(randomLook(k)); a.s.setName('N' + k); a.s.emote(k % 9); a.t.send(null, new Uint8Array([P.M_EMOTE, 3]), true); g.run(17); }
  a.s.setName('Final'); a.s.setReady(true); a.s.setLook({ ...DEFAULT_LOOK, hat: 'duck' }); g.run(1500);
  const p = b.s.state.players.find((x) => x.slot === a.s.mySlot)!; assert.equal(p.name, 'Final'); assert.ok(p.ready); assert.equal(p.look.hat, 'duck'); assert.ok(seen < 15, 'emotes ' + seen); assert.ok(changes < 60, 'changes ' + changes);
});

test('a match of three races: points add up, the last race pays double, a new starting order each time', () => {
  const g = new Party(12); g.join(40); g.join(60); g.run(800); g.host.setBots(8); g.races(3); const sum = new Array(MAX_PLAYERS).fill(0); g.host.start();
  const grids = new Set<string>();
  for (let round = 1; round <= 3; round++) {
    g.phase('race'); assert.equal(g.all[2].s.state.round, round);
    const grid = (g.host as any).race.grid as number[]; grids.add(grid.join()); assert.deepEqual([...grid].sort((x, y) => x - y), [...Array(12).keys()], 'one lane each');
    assert.deepEqual(grid.slice(0, 8).sort((x, y) => x - y), [2, 3, 4, 5, 6, 7, 8, 9], 'a small field stands in the middle'); for (const p of g.all) assert.deepEqual((p.s as any).race.grid, grid);
    g.phase('results'); g.run(500); for (const r of g.host.state.results) { sum[r.slot] += r.points; assert.equal(r.points, P.POINTS[r.place - 1] * (round === 3 ? 2 : 1)); }
    for (const p of g.all) { const m = matchOf(p.s.state); assert.equal(isDouble(p.s.state), round === 3); assert.equal(m.won.length, round); assert.equal(m.won[round - 1].slot, g.host.state.results[0].slot); assert.equal(m.awards.length > 0, round === 3); assert.deepEqual(m, matchOf(g.host.state)); }
    for (const p of g.all) for (const q of p.s.state.players) assert.equal(q.points, sum[q.slot]);
    g.host.next();
  }
  assert.equal(grids.size, 3); g.phase('lobby'); g.run(300); assert.ok(g.all.every((p) => matchOf(p.s.state).won.length === 0)); assert.ok(g.all.every((p) => p.s.world === null)); g.host.start(); g.phase('countdown'); assert.ok(g.host.state.players.every((p) => p.points === 0));
});

test('stalls: host asleep for 5 s, client asleep for 5 s', () => {
  const g = new Party(13); const a = g.join(40), b = g.join(60); g.run(800); g.host.start(); g.phase('race'); g.run(3000);
  const nap = (p: Player) => { p.closed = 'nap'; g.run(5000); p.closed = ''; const t = p.s.world!.tick; g.run(20); return p.s.world!.tick - t; };
  assert.ok(nap(g.all[0]) < 70, 'host makes up half a second at most'); g.run(4000);
  const near = () => { for (const p of [a, b]) { const d = p.s.world!.tick - g.host.world!.tick; assert.ok(d > 0 && d < 60, 'client leads by ' + d); } }; near();
  nap(a); g.run(1500); near(); noDuplicates(b); g.phase('results');
});

test('solo over the real loopback, and a client over it', () => {
  const net = createLoopback({ manual: true, latency: 30, jitter: 10, loss: 0.02 }), h = createSession(net, { name: 'Me', look: DEFAULT_LOOK, token: 'hosthost' }); h.setPlaylist(['demo']);
  const c = createSession(net.connect(), { name: 'You', look: DEFAULT_LOOK, token: 'clientclient' }); let now = 0, msg = ''; c.onClosed = (m) => (msg = m);
  const run = (n: number, fps = 60) => { for (let i = 0; i < n; i++) { net.advance(1000 / fps); now += 1000 / fps; h.update(now); c.update(now); } };
  run(60); assert.equal(c.mySlot, 1); h.start(); run(30 * (P.PREVIEW + 6), 30); assert.equal(c.state.phase, 'race'); assert.ok(c.raceTime() > 1 && Math.abs(c.raceTime() - h.raceTime()) < 0.3);
  const o = new Float32Array(10); c.pose(1, o); assert.ok(Math.abs(Math.hypot(o[3], o[4], o[5], o[6]) - 1) < 1e-5); h.kick(1); run(60); assert.match(msg, /removed/);
});

test('600 ms round trip: re-simulation is spread over frames and still converges', () => {
  const g = new Party(14); const a = g.join(300); g.run(3000); g.host.start(); g.phase('race'); g.run(5000); let worst = 0, last = 0; const st = (a.s as ClientSession).stats;
  last = st.resimTicks; g.run(5000, () => { worst = Math.max(worst, st.resimTicks - last); last = st.resimTicks; return false; });
  assert.ok(worst <= 40, 'ticks in one frame ' + worst); assert.ok(pct(a.own, 0.95) < 0.35, 'p95 ' + pct(a.own, 0.95)); assert.ok(st.snapshots > 100 && st.jumps === 0); g.phase('results');
});

test('connections that never play do not hold seats: silent ones and refused ones are hung up on', () => {
  const net = createLoopback({ manual: true }), h = createSession(net, { name: 'Me', look: DEFAULT_LOOK, token: 'hosthost' }); let now = 0; const all: SessionLike[] = [];
  const run = (ms: number) => { for (const end = now + ms; now < end;) { net.advance(20); now += 20; h.update(now); for (const c of all) c.update(now); } };
  const mute = Array.from({ length: MAX_PLAYERS - 1 }, () => net.connect()); let shut = 0; for (const m of mute) m.onClosed = () => shut++; run(1000);
  const early = createSession(net.connect(), { name: 'A', look: DEFAULT_LOOK, token: 'aaaaaaaa1' }); let why = ''; early.onClosed = (m) => (why = m); run(100); assert.match(why, /full/i);
  run(21000); assert.equal(shut, mute.length); const c = createSession(net.connect(), { name: 'B', look: DEFAULT_LOOK, token: 'bbbbbbbb1' }); all.push(c); run(25000); assert.equal(c.mySlot, 1); assert.ok(h.state.players.some((p) => p.name === 'B' && p.connected));
  // a player whose page froze: dropped by the game after 15 s, and the line is cut as well
  all.length = 0; let cut = ''; c.onClosed = (m) => (cut = m); run(18000); assert.ok(cut); assert.ok(!h.state.players.some((p) => p.name === 'B')); assert.equal(net.rtt('p13'), -1);
});

test('somebody whose seat was given away still has their cup points when they return', () => {
  const g = new Party(21); const people = Array.from({ length: 11 }, (_, i) => g.join(30, 'P' + (i + 1))); g.run(1000); g.races(3); g.host.start(); g.phase('results');
  g.run(300); const got = (p: Player) => g.host.state.players.find((q) => q.slot === p.s.mySlot)!.points, n = people.findIndex((p, i) => i > 2 && got(p) > 0), b = people[n], slot = b.s.mySlot, points = got(b);
  g.host.next(); g.phase('race'); b.s.leave(); g.run(500); const sub = g.join(30, 'Sub', 'substitute1'); g.run(800); assert.equal(sub.s.mySlot, slot); sub.s.leave(); g.run(500);
  const back = g.join(30, 'P' + (n + 1), 'token000' + (n + 1)); g.run(800); assert.equal(back.s.mySlot, slot); assert.equal(g.host.state.players.find((p) => p.slot === slot)!.points, points);
});

test('a client whose own simulation went bad is healed by the next snapshot, a host by a respawn', () => {
  const g = new Party(22); const a = g.join(30); g.run(800); g.host.start(); g.phase('race'); g.run(1500); const o = a.s.mySlot * STRIDE;
  for (const w of [(a.s as any).work, a.s.world!]) for (let c = 0; c < 9; c++) w.s[o + c] = NaN; (a.s as any).pastS.fill(NaN); g.run(1000); assert.ok(Number.isFinite(a.s.world!.s[o]));
  const w = g.host.world!; for (let c = 0; c < 9; c++) w.s[o + c] = NaN; g.run(500); const p = new Float32Array(10); g.host.pose(a.s.mySlot, p); assert.ok(p.every(Number.isFinite));
});

test('playlist: sanitised, live for everybody, late joiners included', () => {
  const g = new Party(31); const a = g.join(40); g.run(1000); const ids = trackIds().filter((x) => x !== 'demo' && x !== 'big'), [x, y] = ids;
  const same = (l: string[]) => { g.run(400); for (const p of g.all) { const st = p.s.state; assert.deepEqual(st.playlist, l); assert.equal(st.rounds, l.length); assert.equal(st.trackId, l[st.round - 1]); } };
  g.host.setPlaylist([x, 'nope', y, x, 5 as any, 'constructor']); same([x, y, x]);
  g.host.setPlaylist([]); g.host.setPlaylist(['nope']); g.host.setPlaylist(null as any); same([x, y, x]);
  g.host.setPlaylist(new Array(50).fill(y)); same(new Array(MAX_RACES).fill(y)); a.s.setPlaylist([x]); same(new Array(MAX_RACES).fill(y));
  g.host.setPlaylist(['demo', 'demo', x, y]); g.host.start(); g.phase('race'); const late = g.join(60); g.run(1000); assert.deepEqual(late.s.state.playlist, ['demo', 'demo', x, y]); assert.equal(nextTrackId(late.s.state), 'demo');
  g.host.setPlaylist([x, y]); same(['demo', y]); g.host.setPlaylist(['demo', y, 'demo']); same(['demo', y, 'demo']); // the race under way stays what it is
  g.phase('results'); g.host.setPlaylist(['demo']); same(['demo', y, 'demo']); g.host.setPlaylist(['demo', 'demo']); same(['demo', 'demo']); assert.equal(nextTrackId(a.s.state), 'demo');
  g.host.next(); g.phase('race'); for (const p of g.all) { assert.equal(p.s.track!.id, 'demo'); assert.equal(p.s.state.round, 2); } g.host.setPlaylist(['demo', 'demo', x]); same(['demo', 'demo']); // whether this is the last race has been settled
  g.phase('results'); assert.equal(nextTrackId(g.host.state), null); assert.ok(!isDouble(g.host.state)); g.host.next(); g.phase('lobby'); same(['demo', 'demo']); assert.equal(g.host.state.round, 1);
});

test('a new room has a varied line-up of four; mixes have no repeats and spread the worlds', () => {
  const s = createSession(createLoopback({ manual: true }), { name: 'Me', look: DEFAULT_LOOK, token: 'hosthost', rand: rng(4) }); assert.equal(s.state.playlist.length, 4); assert.equal(s.state.rounds, 4); assert.equal(new Set(s.state.playlist).size, 4); assert.equal(s.state.trackId, s.state.playlist[0]);
  const worlds = ['toybox', 'candy', 'volcano', 'sky', 'neon', 'snow', 'beach', 'castle', 'space', 'jungle'], pool = Array.from({ length: 40 }, (_, i) => ({ ...CATALOG[0], id: 't' + i, theme: worlds[i % 10] as any, size: (['short', 'medium', 'long', 'epic'] as const)[(i * 7) % 4] }));
  for (let k = 0; k < 20; k++) { const l = P.mixTracks(20, rng(k), pool), th = l.map((id) => pool.find((c) => c.id === id)!.theme); assert.equal(new Set(l).size, 20); assert.equal(new Set(th.slice(0, 10)).size, 10); for (let i = 1; i < 20; i++) assert.notEqual(th[i], th[i - 1]);
    const four = P.mixTracks(4, rng(k), pool, ['short', 'medium', 'medium', 'long']).map((id) => pool.find((c) => c.id === id)!.size); assert.deepEqual(four, ['short', 'medium', 'medium', 'long']); }
  assert.equal(P.mixTracks(9, rng(1), pool.slice(0, 3)).length, 3); assert.deepEqual(P.mixTracks(4, rng(1), []), []);
});

test('double points: only for the last race of three or more', () => {
  assert.ok(isDouble({ round: 3, rounds: 3 }) && isDouble({ round: 1, rounds: 20 }, 20) && !isDouble({ round: 2, rounds: 3 }) && !isDouble({ round: 2, rounds: 2 }) && !isDouble({ round: 1, rounds: 1 }));
  assert.equal(P.POINTS.length, MAX_PLAYERS); for (let i = 1; i < P.POINTS.length; i++) assert.ok(P.POINTS[i] < P.POINTS[i - 1]);
});

test('time limits suit 48 to 260 s tracks', () => {
  for (const par of [48, 90, 170, 260]) { assert.ok(P.raceCap(par) > par * 1.8 && P.raceCap(par) < 600); assert.ok(P.gracePeriod(par) >= 25 && P.gracePeriod(par) <= 60); assert.ok(P.raceCap(par) > par * 1.4 + P.gracePeriod(par)); }
});

test('a 4500 m course: snapshots keep their precision, clients follow, the race ends', () => {
  const g = new Party(41); const a = g.join(40); g.run(900); g.host.setBots(6); const before = bigBuilt; g.host.setPlaylist(['big']); g.run(900); assert.equal(bigBuilt, before + 1, 'built in the lobby, ahead of time, once');
  g.host.start(); g.phase('race'); const w = g.host.world!, t = w.track; assert.ok(t.length > 4300 && t.max[1] - t.min[1] > 650 && Math.max(t.max[0] - t.min[0], t.max[2] - t.min[2]) > 550, [t.length, t.max[1] - t.min[1], t.max[0] - t.min[0], t.max[2] - t.min[2]].join());
  g.run(500000, () => g.host.state.phase === 'results'); assert.equal(g.host.state.phase, 'results'); assert.ok(g.host.state.results[0].time > 60000, 'took ' + g.host.state.results[0].time);
  assert.ok(pct(a.own, 0.95) < 0.35, 'own marble p95 ' + pct(a.own, 0.95)); g.run(500); assert.deepEqual(a.s.state.results, g.host.state.results);
  const n = { raceId: 1, tick: 90000, mask: 1, bots: 0, s: new Float64Array(12 * STRIDE), grounded: new Uint8Array(12), inputs: new Uint8Array(12), margin: new Int8Array(12) }, out = P.newSnapshot();
  Object.assign(n.s, { [F.X]: -619.123, [F.Y]: 1999.456, [F.Z]: 619.789, [F.VY]: -120.5, [F.PROG]: 5999.321, [F.HIGH]: 5999.321, [F.SAFE]: 40000, [F.SEG]: 40000, [F.STATUS]: STATUS.RACING });
  assert.ok(P.unpackSnapshot(P.packSnapshot(n).slice(), out, 1, 1, 50000)); for (const f of [F.X, F.Y, F.Z, F.PROG, F.HIGH, F.VY]) assert.ok(Math.abs(out.s[f] - n.s[f]) < 0.005, 'field ' + f); assert.equal(out.s[F.SAFE], 40000); assert.equal(out.s[F.SEG], 40000);
});

test('the next track is built during the results, on every machine, not at the countdown', () => {
  const g = new Party(42); g.join(40); g.run(800); g.host.setPlaylist(['demo', 'big']); g.host.start(); g.phase('results'); const warm = () => g.all.map((p) => (p.s as any).warm); g.run(300); assert.deepEqual(warm(), ['demo', 'demo']); g.run(1800); assert.deepEqual(warm(), ['big', 'big']);
});

test('somebody with other tracks is told to refresh', () => {
  const g = new Party(43), t = g.net.connect(20); let why = -1; t.onMessage = (_f: string, d: Uint8Array) => { if (d[0] === P.M_REFUSED) why = d[1]; };
  g.run(200); t.send(null, P.packJson(P.M_HELLO, { v: P.GAME_PROTOCOL, tracks: P.trackKey() ^ 1, name: 'Old', look: DEFAULT_LOOK, token: 'oldoldold', ready: false }), true); g.run(300); assert.equal(why, P.R_VERSION);
});

test('voting: three new tracks before every race, everybody has one vote, votes are chances', () => {
  const g = new Party(51), a = g.join(40), b = g.join(60); g.run(1000); const S = () => g.host.state, same = () => { g.run(500); for (const p of g.all) for (const k of ['ballot', 'votes', 'rounds', 'playlist', 'trackId', 'voting', 'drawn'] as const) assert.deepEqual(p.s.state[k], S()[k], k); };
  a.s.setVoting(true); g.run(300); assert.equal(S().voting, false, 'the host decides'); g.host.setPlaylist(['demo', 'demo']); g.host.setVoting(true); g.host.setRounds(3); same();
  const first = S().ballot; assert.equal(new Set(first).size, 3); assert.equal(new Set(first.map((id) => CATALOG.find((c) => c.id === id)!.theme)).size, 3); assert.equal(S().rounds, 3);
  g.host.vote(first[0]); a.s.vote(first[2]); assert.equal(a.s.state.votes[a.s.mySlot], 2, 'shown at once'); b.s.vote(first[1]); g.run(300); b.s.vote(first[2]); b.s.vote('nope'); same(); assert.deepEqual(P.countVotes(S()), [1, 0, 2]); assert.equal(nextTrackId(S()), first[2]);
  g.host.setPlaylist(['demo']); assert.equal(S().rounds, 3); g.host.start(); same(); const won = first[S().drawn]; assert.ok(S().phase === 'lobby' && (won === first[0] || won === first[2]), 'drawn from what got votes, for all to see'); assert.equal(nextTrackId(a.s.state), won); b.s.vote(first[1]); g.host.start(); same(); assert.deepEqual(P.countVotes(S()), [1, 0, 2], 'closed once drawn');
  g.phase('race'); same(); assert.deepEqual(S().playlist, [won]); assert.equal(S().trackId, won); assert.ok(!isDouble(S()));
  a.s.vote(first[0]); g.run(300); assert.deepEqual(P.countVotes(S()), [1, 0, 2], 'closed during the race');
  const w = g.host.world!, end = () => { const w = g.host.world!; for (let i = 0; i < 12; i++) { w.s[i * STRIDE + F.STATUS] = STATUS.FINISHED; w.s[i * STRIDE + F.FINISH] = 900 + i; } }; assert.ok(w); end(); g.phase('results'); same();
  const second = S().ballot; assert.equal(new Set([...second, ...first]).size, 6, 'nothing twice in a row'); assert.ok(S().votes.every((v) => v === -1)); a.s.vote(second[1]); b.s.vote(second[0]); g.run(300); a.s.leave(); g.run(500); assert.deepEqual(P.countVotes(S()), [1, 0, 0], 'who leaves takes the vote along');
  g.host.next(); g.phase('race'); assert.equal(S().trackId, second[0]); end(); g.phase('results'); g.host.next(); g.phase('race'); assert.equal(S().playlist.length, 3, 'no votes: one of them all the same'); assert.ok(isDouble(S())); end(); g.phase('results'); assert.deepEqual(S().ballot, []); assert.equal(nextTrackId(S()), null);
  g.host.toLobby(); g.run(500); g.host.start(); assert.ok(S().drawn >= 0); g.host.setVoting(false); g.run(4000); assert.equal(S().phase, 'lobby', 'called off'); g.host.setVoting(true); g.host.setRounds(3); g.run(500); assert.equal(S().drawn, -1); assert.equal(S().ballot.length, 3); assert.deepEqual(S().playlist, []); assert.equal(b.s.state.rounds, 3); g.host.setVoting(false); g.run(500); assert.deepEqual(b.s.state.playlist, ['demo', 'demo']); assert.equal(b.s.state.rounds, 2);
});

test('voting: the draw follows the shares of the votes', () => {
  const ballot = ['a', 'b', 'c'], r = rng(3), of = (votes: number[]) => { const at = [0, 0, 0]; for (let i = 0; i < 5000; i++) at[P.drawTrack({ ballot, votes }, r())]++; return at.map((n) => n / 5000); };
  const near = (votes: number[], want: number[]) => { const got = of(votes); assert.deepEqual(P.chances({ ballot, votes }), want); got.forEach((g, k) => assert.ok(want[k] === 0 ? g === 0 : Math.abs(g - want[k]) < 0.03, `${votes}: ${got}`)); };
  near([0, 0, 0, 1, 1, -1], [3 / 5, 2 / 5, 0]); near([-1, 2, 2], [0, 0, 1]); near([-1, -1], [1 / 3, 1 / 3, 1 / 3]); near([0, 1, 2, 2], [1 / 4, 1 / 4, 1 / 2]); assert.equal(P.drawTrack({ ballot, votes: [0, 1] }, 1), 1);
});

test('knockout: sums for every field and length', () => {
  assert.deepEqual(P.koPlan(12, 5), [2, 2, 2, 2, 4]);
  for (let n = 1; n <= 12; n++) { const [lo, hi] = P.koRounds(n); assert.ok(lo >= 1 && lo <= hi && hi <= 5, n + ': ' + lo + '-' + hi); for (let r = lo; r <= hi; r++) { const plan = P.koPlan(n, r), end = plan.pop()!; assert.ok(plan.every((k) => k === 1 || (k === 2 && n > 6)), [n, r, plan].join()); assert.ok(n > 6 ? end >= 4 && end <= 6 : end >= Math.min(n, n > 3 ? 3 : 2), [n, r, end].join()); } }
});

test('knockout: the lowest drop out and watch, the final is a straight race', () => {
  const g = new Party(61), a = g.join(40), b = g.join(50); g.run(900); const S = () => g.host.state; g.host.setBots(8); g.host.setKnockout(true); g.run(400);
  assert.equal(S().rounds, 5); assert.equal(S().playlist.length, 5); assert.deepEqual(b.s.state.playlist, S().playlist); g.host.setBots(12); assert.equal(S().rounds, 5); g.host.setPlaylist(['demo']); assert.equal(S().rounds, 4, '12 need four races'); g.host.setBots(7); assert.equal(S().rounds, 2);
  g.host.setPlaylist(['demo', 'demo', 'demo']); g.host.start(); g.phase('race'); assert.equal(S().cuts, 1);
  /** Finish in this order of slots. */
  const end = (order: number[]) => { const w = g.host.world!; order.forEach((i, k) => { w.s[i * STRIDE + F.STATUS] = STATUS.FINISHED; w.s[i * STRIDE + F.FINISH] = 900 + k; }); g.phase('results'); g.run(400); for (const p of g.all) if (!p.closed) { assert.deepEqual(p.s.state.out, S().out); assert.deepEqual(p.s.state.results, S().results); } };
  end([0, 3, 4, 1, 5, 6, 2]); assert.equal(S().out[2], 7); assert.ok(!isDouble(S(), 3)); g.host.next(); g.phase('race'); assert.ok(!isActive(b.s, 2)); assert.equal(S().cuts, 2); assert.equal(S().players.length, 7);
  end([0, 1, 5, 3, 4, 6]); assert.equal(S().out[6], 6); assert.equal(S().results.length, 6); for (const i of [4, 5]) assert.equal(S().players.find((p) => p.slot === i)!.points, 17); assert.equal(S().out[4], 5, '4 and 5 are level, 5 came home first');
  const late = g.join(30); g.run(600); assert.ok(S().out[late.s.mySlot] === 0 && S().players.length === 7, 'takes over from a bot that is still in');
  g.host.next(); g.phase('race'); assert.equal(S().cuts, 0); assert.ok(S().players.every((p) => S().out[p.slot] || p.points === 0)); const inn = S().players.filter((p) => !S().out[p.slot]).map((p) => p.slot); assert.equal(inn.length, 4);
  end([1, 0, ...inn.filter((i) => i > 1)]); assert.deepEqual(P.standing(S()).map((p) => p.slot), [1, 0, ...inn.filter((i) => i > 1), 4, 6, 2]); g.host.toLobby(); g.run(300); assert.ok(S().out.every((v) => !v)); g.host.setKnockout(false); assert.deepEqual(S().playlist, ['demo', 'demo', 'demo']);
});

test('knockout: goes on without people, and without those who leave', () => {
  const g = new Party(62), a = g.join(40); g.run(900); g.host.setBots(6); g.host.setKnockout(true); g.host.setVoting(true); g.host.setRounds(4); g.run(300); const S = () => g.host.state; g.host.start(); g.phase('race'); a.s.leave(); g.run(500);
  const end = (order: number[]) => { const w = g.host.world!; order.forEach((i, k) => { w.s[i * STRIDE + F.STATUS] = STATUS.FINISHED; w.s[i * STRIDE + F.FINISH] = 900 + k; }); };
  end([1, 2, 3, 4, 5, 0]); g.phase('results'); assert.equal(S().out[1], 6, 'who left goes first'); g.host.next(); g.phase('race'); assert.equal(S().players.length, 5, 'no new bots'); end([2, 3, 4, 5, 0]); g.phase('results'); assert.equal(S().out[0], 5);
  g.host.vote(S().ballot[1]); assert.equal(P.countVotes(S())[1], 1, 'still has a vote'); g.host.next(); g.phase('race'); g.run(9000); assert.equal(S().phase, 'race', 'bots get time to finish'); end([2, 3, 4, 5]); g.phase('results'); assert.equal(S().out.filter(Boolean).length, 3);
});

test('the longest shortcuts by people are the ones to show again, bots and short hops do not count', () => {
  const g = new Party(71), a = g.join(40, 'Ann'); g.run(900); g.host.setBots(4); g.host.start(); g.phase('race'); const cut = (i: number, strength: number) => { const w = g.host.world!; w.events.push({ type: 'shortcut', i, j: -1, strength, x: 0, y: 0, z: 0, tick: w.tick }); };
  const bot = g.host.state.players.find((p) => p.bot)!.slot; cut(0, 90); g.run(3000); cut(a.s.mySlot, 240); g.run(100); cut(0, 150); cut(bot, 900); g.run(100); g.phase('results'); g.run(500);
  for (const p of g.all) assert.deepEqual((p.s.state as any).skips.map((c: P.Cut) => [c.name, c.metres]), [['Ann', 240], ['Host', 150], ['Host', 90]]);
  g.host.toLobby(); g.host.start(); g.phase('race'); cut(0, 30); g.run(100); assert.deepEqual((g.host.state as any).skips, []); g.run(2900);
  cut(0, 60); g.run(1000); cut(0, 50); g.run(4000); for (const m of [80, 300, 200, 75]) { cut(0, m); g.run(4000); } // the first two are one move
  const best = (g.host.state as any).skips as P.Cut[]; assert.deepEqual(best.map((c) => c.metres), [300, 200, 110]); assert.ok(best[2].at - best[2].from > 900 && best[0].at === best[0].from);
  g.run(500); assert.deepEqual((a.s.state as any).skips, best, 'guests know while it is still being recorded');
});

test('the match starts by itself once the host and everybody else are ready', () => {
  const g = new Party(81), S = () => g.host.state; g.host.setBots(6); g.host.setReady(true); g.run(3000); assert.equal(S().phase, 'lobby', 'nobody else is here yet');
  const a = g.join(40), b = g.join(60); g.run(900); a.s.setReady(true); g.run(3000); assert.equal(S().phase, 'lobby', 'one is still missing');
  b.s.setReady(true); g.run(700); b.s.setReady(false); g.run(3000); assert.equal(S().phase, 'lobby', 'took it back in time');
  g.host.setReady(false); b.s.setReady(true); g.run(3000); assert.equal(S().phase, 'lobby', 'the host counts too');
  g.host.setReady(true); g.run(P.READY_TIME + 500); assert.equal(S().phase, 'countdown'); assert.ok(S().players.every((p) => p.bot || !p.ready));
  g.phase('results'); g.host.toLobby(); g.run(3000); assert.equal(S().phase, 'lobby', 'everybody has to say so again');
  g.host.setVoting(true); g.run(300); for (const p of g.all) p.s.setReady(true); g.run(P.READY_TIME + 900); assert.ok(S().drawn >= 0, 'votes are drawn first'); g.host.setVoting(false); g.run(4000); assert.equal(S().phase, 'lobby', 'called off, and it stays off');
  a.s.leave(); b.s.leave(); g.host.setReady(true); g.run(4000); assert.equal(S().phase, 'lobby');
});

test('ratings reach everybody in the room, and travel on to the next room', () => {
  const g = new Party(5), loops = g.join(40).s as ClientSession, late = () => g.join(60).s as ClientSession; g.run(1500);
  g.host.rate('demo', 5); loops.rate('demo', 2); loops.rate('demo', 3); loops.rate('demo', 9); g.run(1500);
  const seen = (s: SessionLike) => (s as ClientSession).ratings.of('demo'); for (const p of g.all) assert.deepEqual(seen(p.s), { mean: 4, count: 2 });
  const c = late(); g.run(2000); assert.deepEqual(seen(c), { mean: 4, count: 2 }, 'hears what was said before');
  // the newcomer hosts a room of their own, where nobody has met the others; somebody there has rated at home
  const h = new Party(6), r = new Ratings(); r.rate('demo', 1); (h.host as ClientSession).ratings.merge(c.ratings.missing({}));
  const s = createSession(h.net.connect(30) as Transport, { name: 'New', look: DEFAULT_LOOK, token: 'newcomer1', ratings: r }); h.all.push({ ...h.all[0], s, t: s, closed: '' }); h.run(2000);
  for (const x of [h.host, s]) assert.deepEqual(seen(x), { mean: 3, count: 3 });
});

test('a host who refreshes the page gets the same lobby back', () => {
  const open = (setup?: Setup) => new HostSession(new Net(5, 0, 0).host as Transport, { name: 'Host', look: randomLook(1), token: 'token0000', vote: true, setup });
  const again = (s: HostSession) => open(JSON.parse(JSON.stringify(s.setup)));
  const a = open(); a.setBots(4); a.setFeel({ steer: 0.8, hop: 0.1, dash: 0 }); a.setRounds(3);
  const b = again(a); for (const k of ['voting', 'ballot', 'rounds', 'bots', 'steer', 'hop', 'dash', 'knockout'] as const) assert.deepEqual(b.state[k], a.state[k], k);
  assert.equal(b.state.phase, 'lobby'); assert.equal(b.state.players.length, 4);
  a.setVoting(false); a.setPlaylist(trackIds().slice(2, 6)); const c = again(a); assert.equal(c.state.voting, false); assert.deepEqual(c.state.playlist, a.state.playlist); assert.equal(c.state.rounds, 4); assert.equal(c.state.trackId, a.state.trackId);
  a.setBots(10); a.setKnockout(true); const d = again(a); assert.equal(d.state.knockout, true); assert.deepEqual(d.state.playlist, a.state.playlist); assert.equal(d.state.rounds, a.state.rounds);
  const junk = open({ voting: 3, rounds: 'x', hand: [1, 'nope'], ballot: 'a', bots: NaN, steer: 9, banned: 4 } as unknown as Setup); assert.equal(junk.state.voting, true); assert.equal(junk.state.ballot.length, P.BALLOT);
});
