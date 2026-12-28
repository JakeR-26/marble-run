import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World, STRIDE, F, SIZES, TUNE, hopHeight, rechargeTime, steerForce } from '../src/sim/world.ts';
import { botInput } from '../src/sim/bot.ts';
import { TrackBuilder, Turtle, type Shape } from '../src/track/builder.ts';
import { demo } from '../src/track/tracks/demo.ts';
import { pistonUp, trapOpen } from '../src/sim/motion.ts';
import { getTrack } from '../src/track/tracks/index.ts';
import { cannonShot } from '../src/track/tracks/parts.ts';
import { stickBits } from '../src/ui/joystick.ts';
import { DT, STATUS, START, MARBLE_R, IN_BOOST, IN_BRAKE, IN_DASH, IN_HOP, IN_LEFT, IN_RESET, IN_RIGHT, type Pad, type Track } from '../src/types.ts';

const LOG = !!process.env.LOG, log = (...a: unknown[]) => { if (LOG) console.log('   ', ...a); };
const G = TUNE.gravity, tuned = <T>(over: Partial<typeof TUNE>, f: () => T): T => { const old = { ...TUNE }; Object.assign(TUNE, over); try { return f(); } finally { Object.assign(TUNE, old); } };
const FREE = { marbleKick: 0, draft: 0, drag: 0, roll: 0, lateralDamp: 0, pivotDamp: 0 }; // nothing but contacts can change the energy
const BOARD: Partial<Shape> = { R: 40, left: 6, right: 6, railL: 1.2, railR: 1.2, bank: 0, slope: 0 };
/** A bare track: `lay` draws ribbons, the finish is wherever the last one ends. */
function make(shape: Partial<Shape>, lay: (t: Turtle, b: TrackBuilder) => Turtle, y = 200): Track {
  const b = new TrackBuilder({ id: 't', name: 't', blurb: '', theme: 'toybox', parTime: 60 });
  const t = lay(plain(b, shape, y), b); return b.finish(t, 5);
}
/** 18 m of ordinary ribbon with three rows of four spawns: these tests are about the physics, not about the race start. */
function plain(b: TrackBuilder, shape: Partial<Shape>, y: number): Turtle {
  const sh: Shape = { R: 40, left: 4.2, right: 4.2, railL: 1.2, railR: 1.2, bank: 0, slope: 9, ...shape }, sl = (sh.slope * Math.PI) / 180;
  for (let i = 0; i < 12; i++) { const z = 15 - (i >> 2) * 3, h = MARBLE_R + 0.03; b.spawns.push([((i % 4) - 1.5) * 1.5, y - z * Math.sin(sl) + h * Math.cos(sl), z * Math.cos(sl) + h * Math.sin(sl)]); }
  return b.ribbon('start', { p: [0, y, 0], yaw: 0, slope: sh.slope, prog: 0, shape: sh }).straight(18);
}
function put(w: World, i: number, p: number[], v: number[], spin = true) {
  const o = i * STRIDE, s = w.s; w.place(i, 0); s[o + F.STATUS] = STATUS.RACING; for (let k = 0; k < 3; k++) { s[o + k] = p[k]; s[o + 3 + k] = v[k]; }
  if (spin) { s[o + 6] = v[2] / MARBLE_R; s[o + 8] = -v[0] / MARBLE_R; }
}
/** World position `h` above the surface of ribbon r at sample e, arc offset x. */
function over(t: Track, rib: number, e: number, x = 0, h = MARBLE_R) {
  const f = e % 1, r = t.ribbons[rib], R = r.R[e -= f], a = 3 * e, ph = x / R; return [0, 1, 2].map((k) => r.P[a + k] + r.T[a + k] * f + r.U[a + k] * (R - (R - h) * Math.cos(ph)) + r.N[a + k] * (R - h) * Math.sin(ph));
}
const along = (t: Track, rib: number, e: number, v: number) => [0, 1, 2].map((k) => t.ribbons[rib].T[3 * e + k] * v);
const energy = (w: World, i: number) => { const s = w.s, o = i * STRIDE; return 0.5 * w.speed(i) ** 2 + 0.05 * (s[o + 6] ** 2 + s[o + 7] ** 2 + s[o + 8] ** 2) + G * s[o + 1]; };
/** Distance of marble i from the surface of ribbon `rib`, + inside, using brute-force nearest sample. */
function gapTo(w: World, i: number, rib: number) {
  const r = w.track.ribbons[rib], o = i * STRIDE, s = w.s; let best = 1e9, g = 9; // 9 = beyond the ends
  for (let e = 0; e < r.n; e++) { const a = 3 * e, x = s[o] - r.P[a], y = s[o + 1] - r.P[a + 1], z = s[o + 2] - r.P[a + 2], f = Math.abs(x * r.T[a] + y * r.T[a + 1] + z * r.T[a + 2]), d2 = x * x + y * y + z * z; if (f > 0.8 || d2 > best) continue; best = d2; g = r.R[e] - Math.hypot(x * r.N[a] + y * r.N[a + 1] + z * r.N[a + 2], x * r.U[a] + y * r.U[a + 1] + z * r.U[a + 2] - r.R[e]); }
  return g;
}

test('rolling without slipping: a = 5/7 g sin(theta)', () => tuned(FREE, () => {
  for (const deg of [5, 12, 25]) {
    const t = make({ ...BOARD, slope: deg }, (q) => q.straight(150)), w = new World(t, 1); put(w, 0, over(t, 0, 20), [0, 0, 0]);
    for (let k = 0; k < 240; k++) w.step();
    const want = (5 / 7) * G * Math.sin((deg * Math.PI) / 180) * 2; log(deg, w.speed(0), want); assert.ok(Math.abs(w.speed(0) / want - 1) < 0.01, `${deg} deg: ${w.speed(0)} vs ${want}`);
    const o = w.s; assert.ok(Math.abs(Math.hypot(o[6], o[7], o[8]) * MARBLE_R - w.speed(0)) < 0.05, 'rolls without slipping');
  }
}));

test('no tunnelling: surfaces, rails and tubes at up to 48 m/s', () => {
  const flat = make(BOARD, (q) => q.straight(100)), tube = make({ ...BOARD, R: 3, left: 10, right: 10 }, (q) => q.straight(100)); let n = 0;
  for (const v of [5, 20, 35, 47.9]) for (let a = 0; a < 16; a++) for (let off = 0; off < 7; off++) {
    const h = off * 0.057, an = (a / 16) * 2 * Math.PI;
    { // down onto the board
      const w = new World(flat, 1), dn = Math.cos((a / 16) * 1.4); put(w, 0, over(flat, 0, 30, 0, 1.5 + h), [0, -v * dn, v * Math.sqrt(1 - dn * dn)], false);
      for (let k = 0; k < 60; k++) { w.step(); assert.ok(gapTo(w, 0, 0) > 0.4, `through the board at ${v}`); } n++;
    }
    { // sideways into the rail
      const w = new World(flat, 1), side = a & 1 ? 1 : -1; put(w, 0, over(flat, 0, 30, side * (4 - h), 0.5 + (a >> 1) * 0.07), [-side * v, 0, 5], false); let lat = 0;
      for (let k = 0; k < 40; k++) { w.step(); lat = Math.max(lat, Math.abs(w.s[0])); } assert.ok(lat < 6.1, `through the rail at ${v}, x=${lat}`); n++;
    }
    { // across a closed tube
      const w = new World(tube, 1), p = over(tube, 0, 30, 0, 3); put(w, 0, [p[0], p[1] + h, p[2]], [v * Math.cos(an), v * Math.sin(an), 6], false);
      for (let k = 0; k < 90; k++) { w.step(); assert.ok(gapTo(w, 0, 0) > 0.4, `out of the tube at ${v}`); } n++;
    }
  }
  log(n, 'shots');
});

test('no tunnelling: 12 marbles rammed into one corner by a 48 m/s marble', () => {
  const t = make({ ...BOARD, R: 3, left: 4, right: 4, railL: 0.6, railR: 0.6 }, (q) => q.straight(100));
  for (let seed = 0; seed < 25; seed++) {
    const w = new World(t, 12); for (let i = 0; i < 12; i++) put(w, i, over(t, 0, 40 + (i >> 1), ((i % 2) - 0.5) * 1.2, 0.6 + (i % 3) * 0.9), [0, -10 - seed, 0]);
    put(w, 0, over(t, 0, 25, 0, 0.6), [((seed % 5) - 2) * 3, 0, 47]); put(w, 1, over(t, 0, 60, 0, 0.6), [0, 0, -47]);
    for (let k = 0; k < 240; k++) { w.step(); for (let i = 0; i < 12; i++) { const g = gapTo(w, i, 0), y = w.s[i * STRIDE + 1]; assert.ok(g > 0.25 || Math.abs(w.s[i * STRIDE]) > 2.6 || y > 201, `seed ${seed} marble ${i} squeezed through, gap ${g}`); } }
  }
});

test('no tunnelling: marbles and obstacles', () => {
  for (const v of [10, 30, 48]) for (let off = 0; off < 8; off++) {
    const t = make({ ...BOARD, slope: 0 }, (q) => q.straight(80).peg(40, 0, 0.35, 1.4).bumper(20, 0)), w = new World(t, 2), e = 50 - 0;
    put(w, 0, over(t, 0, e, 0.2), [0, 0, v]); put(w, 1, over(t, 0, e + 6, 0), [0, 0, -v]); w.s[2] += off * 0.05; const z0 = w.s[2], z1 = w.s[STRIDE + 2];
    for (let k = 0; k < 14 * (48 / v); k++) { w.step(); if (Math.hypot(w.s[0] - w.s[STRIDE], w.s[1] - w.s[STRIDE + 1]) < 0.7) assert.ok(w.s[2] < w.s[STRIDE + 2], `passed through each other at ${v} from ${z0} ${z1}`); }
    const x = new World(t, 1); put(x, 0, over(t, 0, 48, 0.05), [0, 0, v]); x.s[2] += off * 0.05; const peg = t.obstacles[0];
    for (let k = 0; k < 120; k++) { x.step(); assert.ok(Math.hypot(x.s[0] - peg.pos[0], x.s[2] - peg.pos[2]) > 0.6 || x.s[1] > peg.pos[1] + 1.2, 'inside the peg'); }
  }
});

test('marble collisions: momentum, spin and energy', () => {
  const t = make(BOARD, (q) => q.straight(40)); // far above it, in free fall
  for (let k = 0; k < 200; k++) {
    const w = new World(t, 2), rnd = (n: number) => { const x = Math.sin(k * 91.7 + n * 13.3) * 43758.5; return (x - Math.floor(x)) * 2 - 1; };
    put(w, 0, [0, 400, 20], [rnd(1) * 20, rnd(2) * 10, 20]); put(w, 1, [rnd(3) * 0.4, 400 + rnd(4) * 0.4, 21.05], [rnd(5) * 20, rnd(6) * 10, -10]); for (let c = 6; c < 9; c++) { w.s[c] = rnd(c) * 60; w.s[STRIDE + c] = rnd(c + 9) * 60; }
    const L = () => { // momentum and angular momentum about the origin
      const m = [0, 0, 0, 0, 0, 0]; for (const o of [0, STRIDE]) { const s = w.s; for (let c = 0; c < 3; c++) { const a = (c + 1) % 3, b = (c + 2) % 3; m[c] += s[o + 3 + c]; m[3 + c] += s[o + a] * s[o + 3 + b] - s[o + b] * s[o + 3 + a] + 0.1 * s[o + 6 + c]; } } return m; };
    tuned({ ...FREE, gravity: 0 }, () => { let was = L(); for (let q = 0; q < 8; q++) { const E = energy2(w); w.step(); const now = L(); for (let c = 0; c < 3; c++) assert.ok(Math.abs(now[c] - was[c]) < 1e-9 * (1 + Math.abs(was[c])), `component ${c}: ${was[c]} -> ${now[c]}`); assert.ok(energy2(w) <= E + 1e-9, 'no energy gain'); was = now; } });
  }
  // spin: a glancing, barely overlapping touch keeps the total angular momentum and hands spin from one marble to the other
  tuned({ ...FREE, gravity: 0, marbleFriction: 1 }, () => {
    const w = new World(t, 2); put(w, 0, [0, 400, 20], [0, 0, 1], false); put(w, 1, [0, 400, 21.001], [0, 0, 0], false); w.s[6] = 40;
    const L = () => [0, STRIDE].reduce((q, o) => q + (w.s[o + 1] - 400) * w.s[o + 5] - (w.s[o + 2] - 20) * w.s[o + 4] + 0.1 * w.s[o + 6], 0); const L0 = L(); w.step();
    log('spin', L0, L(), w.s[6], w.s[STRIDE + 6]); assert.ok(Math.abs(L() - L0) < 0.02 * L0); assert.ok(w.s[STRIDE + 6] < -0.1 && Math.abs(w.s[4] + w.s[STRIDE + 4]) < 1e-9 && Math.abs(w.s[4]) > 0.1);
  });
  tuned({ ...FREE, gravity: 0, marbleRest: 1 }, () => { const w = new World(t, 2); put(w, 0, [0, 400, 20], [0, 0, 10], false); put(w, 1, [0, 400, 21.1], [0, 0, 0], false); for (let q = 0; q < 10; q++) w.step(); assert.ok(w.speed(0) < 1e-6 && Math.abs(w.speed(1) - 10) < 1e-6, 'equal masses swap speeds'); });
});
const energy2 = (w: World) => { let E = 0; for (const o of [0, STRIDE]) { const s = w.s; for (let c = 0; c < 3; c++) E += 0.5 * s[o + 3 + c] ** 2 + 0.05 * s[o + 6 + c] ** 2; } return E; };

/** Send one marble down, report energy drift, hops and the roughness of its height above the surface. */
function ride(t: Track, v: number, x = 0) {
  return tuned(FREE, () => {
    const w = new World(t, 1); put(w, 0, over(t, 0, 20, x), along(t, 0, 20, v)); const E0 = energy(w, 0); let gain = 0, air = 0, end = 0, kick = 0; let pv = [w.s[3], w.s[4], w.s[5]], pa: number[] | null = null;
    for (let k = 0; k < 120 * 30; k++) {
      w.step(); const s = w.s; if (s[F.STATUS] !== STATUS.RACING) break; const a = [0, 1, 2].map((c) => (s[3 + c] - pv[c]) / DT); if (pa) kick = Math.max(kick, Math.hypot(a[0] - pa[0], a[1] - pa[1], a[2] - pa[2])); pa = a; pv = [s[3], s[4], s[5]];
      const kin = 0.5 * v * v + 1e-9, E = energy(w, 0) - E0; gain = Math.max(gain, E / kin); end = E / kin; if (!w.grounded[0]) { air++; if (LOG && air < 6) log('  off at', s[F.PROG].toFixed(1), 'air', s[F.AIR].toFixed(3), 'v', w.speed(0).toFixed(1)); }
    }
    return { gain, end, air, kick, prog: w.s[F.PROG], falls: w.s[F.FALLS] };
  });
}
const GUT: Partial<Shape> = { R: 3, left: 4, right: 4, railL: 0, railR: 0, bank: 0, slope: 0 };
const RIDES: [string, Track, number, number][] = [
  ['straight', make(BOARD, (q) => q.straight(100)), 25, 2],
  ['banked turn', make({ ...GUT, R: 5, left: 5, right: 5 }, (q) => q.straight(20).turn(90, 30, { bank: 25 }).straight(30, { bank: 0 })), 18, 0],
  ['varying radius', make(GUT, (q) => q.straight(20).straight(15, { R: 12, left: 6, right: 6 }).straight(15, { R: 2.5, left: 3.5, right: 3.5 }).straight(20, { R: 30, left: 6, right: 6 }).straight(20)), 20, 0.3],
  ['twist', make(GUT, (q) => q.straight(10).straight(20, { bank: 12 }).straight(20, { bank: -12 }).straight(20, { bank: 0 })), 20, 0],
  ['loop', make({ ...GUT, left: 5, right: 5 }, (q) => q.straight(20).loop(6, 7).straight(40)), 28, 0],
  ['humps', make(BOARD, (q) => q.straight(10).bumps(80, 4, 3).straight(20)), 14, 0],
];
test('smooth rolling: no energy from nowhere, no phantom bumps', () => {
  for (const [name, t, v, x] of RIDES) {
    const r = ride(t, v, x); log(name.padEnd(16), `energy gain ${(r.gain * 100).toFixed(2)}% end ${(r.end * 100).toFixed(2)}% airborne ticks ${r.air} worst jerk ${r.kick.toFixed(1)} m/s2 per tick, prog ${r.prog.toFixed(0)}`);
    assert.equal(r.falls, 0, name); assert.ok(r.gain < 0.02, `${name} gains energy ${r.gain}`);
    assert.ok(r.end > -0.06, `${name} loses energy ${r.end}`); assert.ok(r.air <= 2, `${name} hops: ${r.air}`);
  }
});

test('12 marbles piled in a dip settle', () => tuned({ roll: 1, stuckTime: 1e9, stallTime: 1e9 }, () => {
  const t = make({ ...GUT, R: 3, left: 4.5, right: 4.5 }, (q) => q.straight(20, { slope: 12 }, 8).straight(20, { slope: -12 }).straight(20)), w = new World(t, 12);
  for (let i = 0; i < 12; i++) put(w, i, over(t, 0, 45 + (i >> 2), ((i % 2) - 0.5) * 1.1 + i * 0.01, 0.6 + ((i >> 1) % 2) * 1.05), [0, 0, 0]);
  for (let k = 0; k < 120 * 60; k++) w.step(); let v = 0, move = 0; const p = w.s.slice();
  for (let i = 0; i < 12; i++) v = Math.max(v, w.speed(i)); for (let k = 0; k < 24; k++) { const b = w.s.slice(); w.step(); for (let i = 0; i < 12; i++) { const o = i * STRIDE; move = Math.max(move, Math.hypot(w.s[o] - b[o], w.s[o + 1] - b[o + 1], w.s[o + 2] - b[o + 2]) - w.speed(i) * DT); } }
  log('fastest after 60 s', v, 'jitter per tick', move, p.length); assert.ok(v < 0.1, `still moving at ${v}`); assert.ok(move < 0.004, `jitters ${move}`);
}));

const drive = (w: World) => { for (let i = 0; i < w.n; i++) w.inputs[i] = botInput(w, i, 0.2 + 0.07 * i); };
test('deterministic; load() + same inputs reproduces the run; emitEvents has no side effects', () => {
  const t = demo(), a = new World(t, 12), b = new World(t, 12); b.emitEvents = false;
  for (let k = 0; k < 120 * 45; k++) {
    drive(a); drive(b); a.step(); b.step(); if (k % 60 === 0) assert.deepEqual(a.s, b.s);
    if (k % 611 === 300) { // a fresh world picks up from the bare state
      const c = new World(t, 12, a.index), d = new World(t, 12, a.index); c.load(a.s, a.tick); d.load(a.s, a.tick); for (let q = 0; q < 240; q++) { drive(c); drive(d); c.step(); d.step(); }
      const ref = a.s.slice(), tk = a.tick; for (let q = 0; q < 240; q++) { drive(a); a.step(); } assert.deepEqual(a.s, c.s); assert.deepEqual(c.s, d.s); a.load(ref, tk);
    }
  }
  assert.equal(b.events.length, 0);
});

test('fall off an open edge: noticed fast, nothing puts you back until you press reset, W helps', () => {
  const t = make({ ...BOARD, railL: 0, railR: 0 }, (q) => q.straight(60, { slope: 6 }).turn(120, 22, { left: 4, right: 4, R: 8 }).straight(60)), w = new World(t, 1); put(w, 0, over(t, 0, 40), along(t, 0, 40, 24)); let left = 0, fall = 0, back = 0;
  for (let k = 0; k < 1200 && !back; k++) { w.inputs[0] = fall && w.tick >= fall + 240 ? IN_RESET : 0; w.step(); if (!left && w.s[F.AIR] > 0.2) left = w.tick; for (const e of w.events) { if (e.type === 'fall') fall ||= e.tick; if (e.type === 'respawn') back = e.tick; } }
  log('air->fall', (fall - left) * DT, 'fall->back', (back - fall) * DT); assert.ok(fall && (fall - left) * DT < 0.35); assert.ok(back - fall >= 240 && back - fall < 243); w.inputs[0] = 0;
  const c = new World(t, 1); c.load(w.s, w.tick); w.inputs[0] = IN_BOOST; for (let k = 0; k < 120; k++) { w.step(); c.step(); } log('1 s after respawn: W', w.speed(0), 'nothing', c.speed(0));
  assert.ok(w.speed(0) > c.speed(0) + 3 && w.speed(0) < 11.5); for (let k = 0; k < 600; k++) w.step(); assert.equal(w.s[F.BOOST], 0, 'the boost runs out');
});

test('long jumps and drops onto lower track are not falls; so is any lower track, but not scenery', () => {
  for (const v of [24, 30]) { // 5 m drop, long flight over nothing
    const t = make({ ...BOARD, slope: -6 }, (q) => q.straight(20).gap(14, 5, 'far', { slope: 10, shape: { left: 8, right: 8 } }).straight(80)), w = new World(t, 1), e = 20; put(w, 0, over(t, 0, e), along(t, 0, e, v)); for (let k = 0; k < 360; k++) w.step();
    log('jump', v, w.events.map((q) => q.type).join(' ')); assert.ok(!w.events.some((q) => q.type === 'fall')); assert.equal(w.s[F.SEG] >= t.ribbons[0].n - 1, true);
  }
  // off the side, 12 m down onto the same run further on
  const lay = (prog: number) => { const b = new TrackBuilder({ id: 't', name: 't', blurb: '', theme: 'toybox', parTime: 60 }), q = plain(b, { ...BOARD, railL: 0, railR: 0 }, 200); q.straight(60); const p = q.pose(), low = b.ribbon('low', { ...p, p: [p.p[0] - 18, p.p[1] - 12, p.p[2] - 60], yaw: 0, prog, shape: { ...p.shape, left: 12, right: 12 } }).straight(100); return b.finish(prog > 9000 ? b.ribbon('end', { ...p, prog: 300, p: [500, 100, 0] }).straight(100) : low, 5); };
  for (const [prog, ok] of [[200, true], [1500, true], [1e6, false]] as const) { const t = lay(prog), w = new World(t, 1); put(w, 0, over(t, 0, 30), [-12, 0, 6]); for (let k = 0; k < 300; k++) w.step(); const ty = w.events.map((e) => e.type); log('drop', prog, ty.join(' ')); assert.equal(ty.includes('fall'), !ok); if (ok) assert.ok(ty.includes('shortcut')); }
});

test('respawn spots: never upside down, never sliding off, over the gap when the run-up is lost', () => {
  const t = make({ ...GUT, left: 5, right: 5 }, (q) => q.straight(20).loop(6, 12).straight(30, { ...BOARD, railL: 0, railR: 0 }).straight(30).straight(30, { bank: 0, slope: 5 }).gap(10, 3, 'after', { shape: BOARD, slope: 6 }).straight(80)), ix = new World(t, 1).index;
  for (let g = 0; g < ix.segI.length - 6; g += 3) {
    const w = new World(t, 1); w.tick = 5; w.s[F.SAFE] = g; w.respawn(0); const r = t.ribbons[ix.segRibbon[w.s[F.SEG]]]; assert.ok(r.U[3 * ix.segI[w.s[F.SEG]] + 1] > 0.5); const p0 = w.s[F.PROG]; w.inputs[0] = IN_BOOST; w.events.length = 0;
    for (let k = 0; k < 360; k++) w.step(); if (w.events.some((e) => e.type === 'fall')) { log('fell again from', g, 'spot', w.s[F.SEG]); }
    for (let k = 0; k < 120 * 25; k++) w.step(); assert.ok(w.s[F.PROG] > Math.min(p0 + 25, t.length - 5) || w.s[F.STATUS] === STATUS.FINISHED, `no way on from ${g}: ${p0} -> ${w.s[F.PROG]}`);
  }
});

test('ghosts stay ghosts until they are clear; stuck marbles recover; tube tops do not count', () => {
  const t = make({ ...GUT, slope: 0 }, (q) => q.straight(60)), w = new World(t, 2); w.tick = 5; for (const i of [0, 1]) { w.s[i * STRIDE + F.STATUS] = STATUS.RACING; w.s[i * STRIDE + F.SAFE] = 30; w.respawn(i); }
  w.s[STRIDE] += 0.05; let v = 0; for (let k = 0; k < 400; k++) { w.step(); v = Math.max(v, w.speed(0), w.speed(1)); } assert.ok(v < TUNE.respawnSpeed + 2, `thrown apart at ${v}`);
  const dip = make(BOARD, (q) => q.straight(20).straight(12, { slope: 20 }).straight(12, { slope: -20 }).straight(12, { slope: 5 }).straight(60)), d = new World(dip, 1); put(d, 0, over(dip, 0, 20), along(dip, 0, 20, 1)); for (let k = 0; k < 120 * 40; k++) d.step(); log('dip', d.s[F.PROG], d.s[F.FALLS]); assert.ok(d.s[F.PROG] > 90 || d.s[F.STATUS] === STATUS.FINISHED);
  const tube = make({ ...GUT, left: 10, right: 10 }, (q) => q.straight(80)), u = new World(tube, 1), p = over(tube, 0, 40); put(u, 0, [p[0], p[1] + 7, p[2]], [0, 0, 0]); u.s[F.SAFE] = u.s[F.SEG] = 30; let lost = 0; for (let k = 0; k < 3000 && !u.s[F.FALLS]; k++) { u.step(); if (u.s[F.LOST] > 0) lost++; } assert.ok(lost > 60, 'rolling off a tube is a fall'); assert.equal(u.s[F.FALLS], 1, 'at rest on the ground: picked up');
});

test('reset: at any time, once a second at most, and tapping it gets nobody forward', () => {
  const t = make(BOARD, (q) => q.straight(300)), w = new World(t, 1); put(w, 0, over(t, 0, 60), along(t, 0, 60, 10)); for (let k = 0; k < 60; k++) w.step(); const at = w.s[F.PROG];
  w.inputs[0] = IN_RESET; let n = 0; for (let k = 0; k < 600; k++) { w.step(); n += w.events.filter((e) => e.type === 'respawn').length; w.events.length = 0; }
  assert.equal(n, 5); assert.ok(w.s[F.PROG] < at + 12, `carried from ${at} to ${w.s[F.PROG]}`); assert.equal(w.s[F.TRY], 0);
  // left and right together are the reset key, so they must never steer
  const s = new World(t, 1); put(s, 0, over(t, 0, 60), along(t, 0, 60, 10)); s.s[F.AGAIN] = 9; s.inputs[0] = IN_RESET; for (let k = 0; k < 60; k++) s.step(); const c = new World(t, 1); put(c, 0, over(t, 0, 60), along(t, 0, 60, 10)); for (let k = 0; k < 60; k++) c.step(); assert.equal(s.s[0], c.s[0]);
});

test('off the track the land holds a marble up on every track, and bots reset themselves', () => {
  for (const id of ['toybox', 'volcano', 'everest', 'sky']) { const t = getTrack(id)!, w = new World(t, 1), r = t.ribbons[0], e = r.n >> 1; put(w, 0, [r.P[3 * e] + 25, r.P[3 * e + 1] + 2, r.P[3 * e + 2]], [6, 0, 0]); w.s[F.SAFE] = 20; let off = 0;
    for (let k = 0; k < 6000 && !w.s[F.FALLS]; k++) { w.step(); if (w.s[F.LOST] > 0) off++; assert.ok(w.s[1] > w.ground(w.s[0], w.s[2]) - 0.5, id + ' through the ground'); }
    const b = new World(t, 1); put(b, 0, [r.P[3 * e] + 400, r.P[3 * e + 1] + 2, r.P[3 * e + 2]], [6, 0, 0]); b.s[F.SAFE] = 20; let k = 0; for (; k < 600 && !b.s[F.FALLS]; k++) { b.inputs[0] = botInput(b, 0, 0.5); b.step(); } assert.ok(b.s[F.FALLS] === 1 && k < 360, `${id}: bot took ${k} ticks`); }
});

test('finish line counts for airborne marbles, once', () => {
  const t = make(BOARD, (q) => q.straight(80)), w = new World(t, 1); put(w, 0, over(t, 0, 70, 0, 4), [0, 8, 25]); w.tick = 5; w.s[F.PROG] = 70; for (let k = 0; k < 600; k++) w.step();
  assert.equal(w.events.filter((e) => e.type === 'finish').length, 1); assert.equal(w.s[F.STATUS], STATUS.FINISHED); assert.equal(w.s[F.FALLS], 0); assert.ok(w.s[1] > t.killY);
});

test('controls are slight', () => {
  const t = make({ ...BOARD, slope: 8, left: 20, right: 20 }, (q) => q.straight(150)); const run = (bits: number) => { const w = new World(t, 1); put(w, 0, over(t, 0, 20), along(t, 0, 20, 18)); w.inputs[0] = bits; for (let k = 0; k < 120; k++) w.step(); return w; };
  const n = run(0), l = run(IN_LEFT), r = run(IN_RIGHT), b = run(IN_BRAKE); log('1 s of right', r.s[0] - n.s[0], 'brake', b.speed(0) - n.speed(0));
  assert.ok(r.s[0] < -0.7 && r.s[0] > -2.5 && Math.abs(l.s[0] + r.s[0]) < 0.05); assert.ok(b.speed(0) < n.speed(0) - 1 && b.speed(0) > n.speed(0) - 3.5); assert.ok(run(IN_BOOST).speed(0) === n.speed(0), 'W does nothing without an allowance');
});

// Around 10-13 us on an idle core; the limit is loose because the test machine is shared.
test('fast enough: 12 marbles', () => {
  const t = demo(), w = new World(t, 12); w.emitEvents = false; for (let k = 0; k < 2000; k++) w.step(); const s = w.s.slice(), tk = w.tick; let best = 1e9;
  for (let j = 0; j < 30; j++) { w.load(s, tk); const t0 = performance.now(); for (let k = 0; k < 400; k++) w.step(); best = Math.min(best, ((performance.now() - t0) / 400) * 1000); } log('step', best.toFixed(1), 'us'); assert.ok(best < 60, `${best} us`);
});

test('marbles knock each other for real: momentum kept, the one in front is sent on, and nobody stays a ghost', () => {
  const t = make(BOARD, (q) => q.straight(40)), w = new World(t, 2);
  tuned({ gravity: 0, draft: 0, drag: 0, roll: 0, lateralDamp: 0, pivotDamp: 0 }, () => { put(w, 0, [0, 400, 20], [0, 0, 15], false); put(w, 1, [0, 400, 21.05], [0, 0, 10], false); for (let k = 0; k < 10; k++) w.step(); });
  assert.ok(Math.abs(w.s[5] + w.s[STRIDE + 5] - 25) < 1e-6); assert.ok(w.s[STRIDE + 5] > 14.6 && w.s[STRIDE + 5] < 17, `sent on at ${w.s[STRIDE + 5]}`);
  const g = make({ ...GUT, slope: 6 }, (q) => q.straight(80)), v = new World(g, 12); v.tick = 5; for (let i = 0; i < 12; i++) { v.s[i * STRIDE + F.STATUS] = STATUS.RACING; v.s[i * STRIDE + F.SAFE] = 30; v.respawn(i); }
  for (let k = 0; k < 300; k++) v.step(); for (let i = 0; i < 12; i++) assert.equal(v.s[i * STRIDE + F.GHOST], 0, `marble ${i} is still a ghost`);
});

test('the start: twelve abreast, exactly level behind the gate, nobody moves before the go', () => {
  const b = new TrackBuilder({ id: 't', name: 't', blurb: '', theme: 'toybox', parTime: 60 }), t = b.finish(b.start().straight(60), 5), w = new World(t, 12); w.startTick = 240;
  assert.equal(t.spawns.length, 12); const p0 = w.s.slice(), r = t.ribbons[0], front = START.gate * Math.cos((10 * Math.PI) / 180), at = (i: number, k: number) => w.s[i * STRIDE + k];
  const along0 = (i: number) => { const p = t.spawns[i]; return (p[0] - r.P[0]) * r.T[0] + (p[1] - r.P[1]) * r.T[1] + (p[2] - r.P[2]) * r.T[2]; };
  for (let i = 0; i < 12; i++) { assert.ok(Math.abs(along0(i) - along0(0)) < 1e-3, `lane ${i} is not level`); assert.ok(along0(i) + MARBLE_R < START.gate && along0(i) + MARBLE_R > START.gate - 0.3, 'nose just behind the gate'); if (i) assert.ok(Math.abs(Math.abs(t.spawns[i][0] - t.spawns[i - 1][0]) - START.lane) < 0.01); }
  w.inputs.fill(IN_BOOST | IN_LEFT); while (w.tick < 240) { w.step(); for (let i = 0; i < 12; i++) for (let k = 0; k < 9; k++) assert.equal(at(i, k), p0[i * STRIDE + k], 'moved before the go'); } assert.equal(w.events.length, 0); assert.ok(front > 0);
  w.inputs.fill(0); w.step(); assert.equal(w.events[0].type, 'go'); for (let k = 0; k < 60; k++) w.step();
  for (let i = 0; i < 12; i++) { assert.ok(w.speed(i) > 1); assert.ok(Math.abs(at(i, F.PROG) - at(0, F.PROG)) < 0.01, `lane ${i} got away first: ${at(i, F.PROG)} ${at(0, F.PROG)}`); }
  for (let k = 0; k < 270; k++) w.step(); for (let i = 0; i < 12; i++) assert.ok(w.speed(i) > 8, 'the drop is steep');
});

/** One gadget on a level railed board: ribbon 0, gadget at sample 40, marbles put down by hand. right = N. */
const lab = (f: (t: Turtle) => Turtle, slope = 0) => { const t = make({ ...BOARD, slope }, (q) => f(q.straight(42)).straight(60)); return t; };
const roll = (t: Track, e: number, x: number, v: number, ticks: number, tick0 = 0) => { const w = new World(t, 1); w.tick = tick0; w.startTick = -1; put(w, 0, over(t, 0, e, x), along(t, 0, e, v)); for (let k = 0; k < ticks; k++) w.step(); return w; };
const nOf = (w: World, i = 0) => -w.s[i * STRIDE], fOf = (w: World, i = 0) => w.s[i * STRIDE + 2], UP = Math.PI / 2, DOWN = -Math.PI / 2; // yaw 0: right is -x, forward is +z. speed 0 freezes a gadget in its phase
test('gadgets: piston, slider, windmill, flipper', () => {
  assert.equal(pistonUp(UP), 1); assert.equal(pistonUp(DOWN), 0);
  { const up = roll(lab((q) => q.piston(20, 0, 1, 1.5, 0, UP)), 30, 0, 10, 240), dn = roll(lab((q) => q.piston(20, 0, 1, 1.5, 0, DOWN)), 30, 0, 10, 240); assert.ok(fOf(up) < 40, 'a raised piston blocks'); assert.ok(fOf(dn) > 44, 'a sunk one does not'); assert.ok(Math.abs(dn.speed(0) - 10) < 1.2); }
  { const t = lab((q) => q.piston(20, 0, 1, 1.5, 2, DOWN)), w = new World(t, 1); put(w, 0, over(t, 0, 40, 0.05), [0, 0, 0]); let top = 0; for (let k = 0; k < 200; k++) { w.step(); top = Math.max(top, w.s[1] - 200); assert.ok(w.s[1] > 200.4); } assert.ok(top > 1.7, `the piston lifts what stands on it: ${top}`); assert.ok(w.speed(0) < 25); }
  { const t = lab((q) => q.slider(20, 0, 1, 3, 2, 0)), w = new World(t, 1); put(w, 0, over(t, 0, 40, 2.2), [0, 0, 0]); for (let k = 0; k < 80; k++) w.step(); assert.ok(nOf(w) > 3.8, `the slider shoves it aside: ${nOf(w)}`); }
  { const t = lab((q) => q.windmill(20, 0, 3, 2, DOWN - 0.3)), w = new World(t, 1); put(w, 0, over(t, 0, 40, 0.2), [0, 0, 0]); for (let k = 0; k < 60; k++) { w.step(); assert.ok(w.s[1] > 200.4); } assert.ok(nOf(w) > 0.8, `the low blade sweeps to the right: ${nOf(w)}`); }
  { const t = lab((q) => q.flipper(20, 0, 3, 0, 4)), w = new World(t, 1); put(w, 0, over(t, 0, 41, 2), [0, 0, 0]); for (let k = 0; k < 60; k++) w.step(); assert.ok(w.s[5] > 4, `flicked forward at ${w.s[5]}`); }
});
test('patches: mud, wind, bounce, belt, spin, trap, cannon', () => {
  const plainT = lab((q) => q), base = roll(plainT, 30, 0, 15, 120);
  { const w = roll(lab((q) => q.mud(25, 20, -6, 0, 7, 14)), 30, -2, 15, 145), c = roll(lab((q) => q.mud(25, 20, -6, 0, 7, 14)), 30, 2, 15, 100); assert.ok(w.speed(0) > 6 && w.speed(0) <= 7.05, `mud ${w.speed(0)}`); assert.ok(c.speed(0) > 13, 'the other side is clean'); }
  { const w = roll(lab((q) => q.wind(25, 20, 5)), 30, 0, 15, 100), v = roll(lab((q) => q.wind(25, 20, -5)), 30, 0, 15, 100); assert.ok(nOf(w) > 0.3 && nOf(v) < -0.3 && Math.abs(nOf(base)) < 0.01, `wind ${nOf(w)}`); }
  { const t = lab((q) => q.bounce(22, 4, -3, 3, 9)), w = new World(t, 1); put(w, 0, over(t, 0, 36, 0), along(t, 0, 36, 10)); let top = 0; for (let k = 0; k < 120; k++) { w.step(); top = Math.max(top, w.s[1] - 200.5); } assert.ok(Math.abs(top - 81 / (2 * G)) < 0.15, `hop ${top}`); assert.ok(w.events.some((e) => e.type === 'bumper')); }
  { const w = roll(lab((q) => q.belt(30, 30, -6, 6, 22)), 32, 0, 8, 100), v = roll(lab((q) => q.belt(30, 30, -6, 6, -4)), 50, 0, 5, 200); assert.ok(w.s[5] > 13, `belt ${w.s[5]}`); assert.ok(v.s[5] < -3 && v.s[5] > -4.3, `backwards belt ${v.s[5]}`); }
  { const t = lab((q) => q.turntable(20, 5, 0, 3)); assert.ok(nOf(roll(t, 43, 0, 0, 60)) > 0.1, 'in front of the middle: to the right, so clockwise from above'); assert.ok(fOf(roll(t, 40, 3, 0, 60)) < 39.9, 'right of the middle: backwards'); }
  { const t = lab((q) => q.trap(23, 6, -3, 3, 3)), p = t.pads[0]; assert.ok(!trapOpen(p, 1.7) && trapOpen(p, 1.9)); const a = roll(t, 40, 0, 0, 100, 5), b = roll(t, 40, 0, 0, 60, 226), c = roll(t, 40, 4.5, 0, 60, 226); assert.ok(a.s[1] > 200.4, 'shut: a floor like any other'); assert.ok(b.s[1] < 198, 'open: down it goes'); assert.ok(c.s[1] > 200.4, 'beside it');
    const w = roll(t, 40, 0, 0, 120 * 8, 226); assert.ok(w.s[F.FALLS] >= 1); const seen = new World(t, 1); for (let g = 30; g < 50; g++) { seen.s[F.SAFE] = g; seen.s[F.TRY] = 0; seen.respawn(0); const z = fOf(seen); assert.ok(z < 36.9 || z > 43.1, `put back on the trapdoor, z ${z}`); } }
});
test('cannon: fires each marble the moment it rolls in, holds nobody, and is no shortcut', () => {
  const flat = lab((q) => q.cannon(24, 8, -6, 6, 24, 0)), f = roll(flat, 30, 0, 6, 200); assert.ok(f.s[5] > 18, `a flat shot leaves the barrel: ${f.s[5]}`);
  for (const [fwd, up, down] of [[18, 16, 6], [30, 12, 25], [24, 18, 14]]) {
    const c = new TrackBuilder({ id: 't', name: 't', blurb: '', theme: 'toybox', parTime: 60 }), u = c.finish(cannonShot(plain(c, BOARD, 200).straight(10), 'land', { fwd, up, down }).straight(60), 5), x = new World(u, 12), pad = u.pads[0]; x.startTick = -1;
    for (let i = 0; i < 12; i++) put(x, i, over(u, 0, Math.floor(pad.s0) - 2 - (i >> 2) * 1.6, ((i % 4) - 1.5) * 1.3), along(u, 0, 3, 8));
    let slow = 0; for (let k = 0; k < 120 * 15; k++) { x.step(); if (k < 180) for (let i = 0; i < 12; i++) { const o = i * STRIDE; if (x.s[o + F.PROG] > pad.s0 && x.speed(i) < 5) slow++; } }
    assert.equal(slow, 0, 'held in the barrel'); assert.ok(new Set(x.events.filter((e) => e.j === -2).map((e) => e.i)).size === 12); for (const ty of ['shortcut', 'respawn', 'fall']) assert.ok(!x.events.some((e) => e.type === ty), `${fwd}/${up}/${down} ${ty}`);
  }
});

/** A bit of everything, several times over. */
function funfair(): Track {
  const b = new TrackBuilder({ id: 't', name: 't', blurb: '', theme: 'toybox', parTime: 60 }), W: Partial<Shape> = { R: 60, left: 7, right: 7, railL: 2, railR: 2, bank: 0, slope: 9 }; let t = b.start(W, 400);
  for (let g = 0; g < 3; g++) {
    t.straight(24, W); for (let i = 0; i < 5; i++) t.piston(6, -5 + i * 2.5, 0.9, 1.5, 2, i); t.pad(20, 6, -2, 2).straight(20).slider(6, 0, 1, 4, 2, g).mud(14, 7, -7, -1).straight(20).swing(5, 7, 1.6, g).belt(16, 9, -7, 0, -3).belt(16, 9, 0, 7, 22);
    t.straight(22).windmill(5, 0, 5, 1.6).wind(18, 9, g & 1 ? 5 : -5).straight(20).flipper(5, -7, 4, 20, 4).flipper(5, 7, 4, 160, -4).turntable(17, 4, 0, 3).straight(20).spinner(8, 0, 4, 1.5).peg(3, -4).bumper(3, 4).bounce(16, 3, -6, -2).straight(20).trap(12, 5, -3, 3, 3, g * 0.2).hammer(2, 0, 1.2, 4, 1.8);
    t = cannonShot(t, 'land' + g, { down: 12 });
  }
  return b.finish(t.straight(60), 30);
}
test('gadgets never explode or push anybody through the floor', () => {
  const kinds: [string, (t: Turtle) => Turtle][] = [['piston', (q) => q.piston(20, 0, 1.6, 1.8, 5, 1).piston(20, 3, 0.7, 1.5, 3)], ['slider', (q) => q.slider(20, 0, 1.2, 4.6, 3)], ['swing', (q) => q.swing(20, 6, 3)], ['windmill', (q) => q.windmill(20, 0, 4.5, 4)], ['windmill low', (q) => q.windmill(20, 0, 2, -7)], ['flipper', (q) => q.flipper(20, -5, 4, 20, 9).flipper(20, 5, 4, 160, -9)],
    ['spin', (q) => q.turntable(20, 5, 0, 6)], ['belts', (q) => q.belt(24, 8, -6, 0, -15).belt(24, 8, 0, 6, 30)], ['bounce', (q) => q.bounce(24, 8, -6, 6, 12)], ['cannon', (q) => q.cannon(24, 8, -6, 6, 5, 3)], ['hammer', (q) => q.hammer(20, 0, 1.2, 4, 4)]];
  for (const [name, f] of kinds) for (let seed = 0; seed < 4; seed++) {
    const t = lab(f), w = new World(t, 12), rnd = (n: number) => { const x = Math.sin(seed * 91.7 + n * 13.3) * 43758.5; return x - Math.floor(x); };
    for (let i = 0; i < 12; i++) put(w, i, over(t, 0, 36 + 1.3 * (i >> 2), ((i % 4) - 1.5) * 1.6 + rnd(i)), [rnd(i + 50) * 8 - 4, 0, rnd(i + 90) * 20 - 6]);
    for (let k = 0; k < 720; k++) { w.step(); for (let i = 0; i < 12; i++) { const o = i * STRIDE, s = w.s; assert.ok(Number.isFinite(s[o] + s[o + 1] + s[o + 2] + s[o + 3] + s[o + 6]), `${name}: not a number`); assert.ok(w.speed(i) < 49, `${name}: ${w.speed(i)} m/s`); if (s[o + F.STATUS] === STATUS.RACING && Math.abs(s[o]) < 5.4 && s[o + 2] > 1 && s[o + 2] < 100) assert.ok(s[o + 1] > 200.3, `${name}: through the floor, y ${s[o + 1] - 200} at ${s[o]} ${s[o + 2]}`); } }
  }
});
test('gadgets and slipstream replay identically from a bare state', () => {
  const t = funfair(), a = new World(t, 12); a.startTick = 60; let drafts = 0; const ends = new Set<number>();
  for (let k = 0; k < 120 * 65; k++) {
    drive(a); a.step(); for (let i = 0; i < 12; i++) { drafts += a.draft[i]; ends.add(a.track.ribbons[a.index.segRibbon[a.s[i * STRIDE + F.SEG]]].id); }
    if (k % 397 === 0) { const c = new World(t, 12); c.startTick = 60; c.emitEvents = false; c.load(Float64Array.from(a.s), a.tick); const ref = a.s.slice(), tk = a.tick; for (let q = 0; q < 180; q++) { drive(a); drive(c); a.step(); c.step(); } assert.deepEqual(c.s, a.s, `from tick ${tk}`); a.load(ref, tk); }
  }
  assert.ok(drafts > 100, 'the slipstream was in use'); assert.ok(ends.size >= 3, `got past the cannons: ${ends.size}`);
});

test('hop: over half a metre, once per press', () => {
  const t = make({ ...BOARD, slope: 6 }, (q) => q.straight(200)), w = new World(t, 1); put(w, 0, over(t, 0, 15), along(t, 0, 15, 8)); for (let k = 0; k < 30; k++) w.step();
  w.inputs[0] = IN_HOP; w.events.length = 0; let top = 0; for (let k = 0; k < 240; k++) { w.step(); const g = gapTo(w, 0, 0); if (g < 8) top = Math.max(top, g); }
  assert.equal(w.events.filter((e) => e.type === 'hop').length, 1, 'holding the key is one hop'); assert.ok(top - MARBLE_R > 0.5 && top - MARBLE_R < 0.65, 'height ' + (top - MARBLE_R));
  w.inputs[0] = 0; w.step(); w.step(); w.inputs[0] = IN_HOP; w.step(); assert.equal(w.events.filter((e) => e.type === 'hop').length, 2, 'and again after letting go');
});

test('round a loop, steering, a dash and a hop all take a marble off the side it was pressed against', () => {
  const t = make({ R: 3.4, left: 4, right: 4, railL: 0.4, railR: 0.4, slope: 0 }, (q) => q.straight(20).loop(6, -8).straight(20)), r = t.ribbons[0], start = r.S[r.prog.findIndex((_, e) => r.T[3 * e + 1] > 0.02)];
  const side = (bits: number, top: number) => { // how far right of the middle it is, a quarter and three quarters of the way round
    const w = new World(t, 1); put(w, 0, over(t, 0, 15), along(t, 0, 15, 30)); w.s[F.DASH] = 0; const out: number[] = []; let left = top, low = 9;
    for (let k = 0; k < 600 && out.length < 2; k++) { const e = w.index.segI[w.s[F.SEG]], u = (r.S[e] - start) / (12 * Math.PI); w.inputs[0] = u > 0.25 && left-- > 0 ? bits : 0; w.step(); const x = [0, 1, 2].reduce((a, c) => a + (w.s[c] - r.P[3 * e + c]) * r.N[3 * e + c], 0); if (u > 0.25) low = Math.min(low, x); if (u > [0.25, 0.6][out.length]) out.push(x); }
    return [...out, low];
  };
  const none = side(0, 0), steer = side(IN_LEFT, 999), wrong = side(IN_RIGHT, 999), dash = side(IN_DASH | IN_LEFT, 3); assert.ok(none[0] > 0.8 && none[1] > 0.4, 'the drift of the loop carries it to the right ' + none);
  assert.ok(steer[1] < 0.1 && wrong[1] > none[1] + 0.5, `left is left even upside down: ${steer} ${wrong}`); assert.ok(dash[2] < none[2] - 0.5, `dash ${dash} against ${none}`);
  const w = new World(t, 1); put(w, 0, over(t, 0, 15), along(t, 0, 15, 30)); let hop = 0; for (let k = 0; k < 330; k++) { w.inputs[0] = r.U[3 * w.index.segI[w.s[F.SEG]] + 1] < -0.5 ? IN_HOP : 0; w.step(); hop = Math.max(hop, w.s[F.AIR]); } assert.ok(hop > 0.05, 'off the ceiling'); assert.equal(w.s[F.LOST], 0); assert.ok(w.s[F.PROG] > 60);
});

test('in a long spiral every size can steer off the outer wall', () => {
  const at = (deg: number, z: 'small' | 'medium' | 'large', bits: number) => { // how far from the outer wall it is a second after it starts steering
    const t = make({ R: 14, left: 5.5, right: 5.5, railL: 1.4, railR: 1.4, slope: 7 }, (q) => q.straight(20).turn(deg, 18, { bank: 15 }).straight(60)), r = t.ribbons[0], w = new World(t, 1); w.setSize(0, z); put(w, 0, over(t, 0, 15), along(t, 0, 15, 27));
    for (let k = 0; k < 420; k++) { w.inputs[0] = k >= 300 ? bits : 0; w.step(); } const e = w.index.segI[w.s[F.SEG]]; assert.equal(w.s[F.LOST], 0);
    return Math.abs([0, 1, 2].reduce((a, c) => a + (w.s[c] - r.P[3 * e + c]) * r.N[3 * e + c], 0) + 5.5);
  };
  for (const z of ['small', 'medium', 'large'] as const) { const none = at(720, z, 0), steer = at(720, z, IN_RIGHT); assert.ok(none < 1.8 && steer > none + 1.5, `${z}: ${steer} against ${none}`); assert.ok(at(720, z, IN_LEFT) < none + 0.3, 'outwards gains nothing'); }
});

test('a hop right on landing keeps the speed, one at the lip of a ramp goes further, and hopping along gains nothing', () => {
  const t = make({ ...BOARD, slope: 8 }, (q) => q.straight(300)), drop = (at: number) => { // falls 5 m on to the board; presses this many ticks from touching down
    let down = 0; const run = (press: number) => { const w = new World(t, 1); put(w, 0, over(t, 0, 15, 0, 5), along(t, 0, 15, 16)); for (let k = 0; k < 160; k++) { if (!down && k > 5 && w.s[F.AIR] === 0) down = k; w.inputs[0] = k >= press && k < press + 4 ? IN_HOP : 0; w.step(); } return { v: Math.hypot(w.s[3], w.s[4], w.s[5]), good: w.events.some((e) => e.type === 'hop' && e.j === -2) }; };
    const plain = run(1e9); return { plain, hop: run(down + at) };
  };
  for (const at of [-12, 0, 8]) { const q = drop(at); assert.ok(q.hop.good, 'in time at ' + at); assert.ok(q.hop.v > q.plain.v + 1.5, `${at}: ${q.hop.v} against ${q.plain.v}`); } for (const at of [-24, 70]) assert.ok(!drop(at).hop.good, 'too far out at ' + at);
  const flat = make({ ...BOARD, slope: 0 }, (q) => q.straight(300)), f = new World(flat, 1); put(f, 0, over(flat, 0, 15), along(flat, 0, 15, 15)); let was = 0; for (let k = 0; k < 900; k++) { f.inputs[0] = f.s[F.AIR] === 0 && was === 0 ? IN_HOP : 0; was = f.inputs[0]; f.step(); } assert.ok(f.speed(0) < 15, 'hopping on the flat ' + f.speed(0));
  const ramp = make({ ...BOARD, slope: 0 }, (q) => q.straight(60).gap(90, 60, 'next').straight(60)), leap = (at: number) => { const w = new World(ramp, 1); put(w, 0, over(ramp, 0, 15), along(ramp, 0, 15, 20)); const s0 = ramp.ribbons[0].P[2]; for (let k = 0; k < 900; k++) { const d = Math.hypot(w.s[0] - ramp.ribbons[0].P[0], w.s[2] - s0); w.inputs[0] = d > 78 - at && d < 80 - at ? IN_HOP : 0; w.step(); if (d > 73 && w.s[1] < ramp.ribbons[0].P[1] - 6) return d - 78; } return 0; };
  assert.ok(leap(1.5) > leap(1e3) * 1.35, `${leap(1.5)} against ${leap(1e3)}`); assert.ok(leap(-1.2) > leap(1e3) * 1.2, 'just gone over it still counts');
});

test('every size hops to the same height, the larger the sooner down again; the slider goes from none to three times as high', () => {
  const t = make({ ...BOARD, slope: 6 }, (q) => q.straight(200)), leap = (z: 'small' | 'medium' | 'large', x: number) => { const w = new World(t, 1); w.setSize(0, z); w.hopUp = hopHeight(x); put(w, 0, over(t, 0, 15, 0, SIZES[z].r), along(t, 0, 15, 8)); for (let k = 0; k < 20; k++) w.step(); w.inputs[0] = IN_HOP; let top = 0, air = 0; for (let k = 0; k < 130; k++) { w.step(); top = Math.max(top, gapTo(w, 0, 0) - SIZES[z].r); if (w.s[F.AIR] > 0) air++; } return { top, air }; };
  const [a, b, c] = (['small', 'medium', 'large'] as const).map((z) => leap(z, 0.5)); for (const q of [a, b, c]) assert.ok(Math.abs(q.top - TUNE.hop) < 0.06, 'height ' + q.top); assert.ok(a.air > b.air + 3 && b.air > c.air + 2, [a.air, b.air, c.air].join());
  assert.ok(leap('medium', 0).top < 0.03); assert.ok(Math.abs(leap('large', 1).top - 3 * TUNE.hop) < 0.12);
});

/** Marble 0 dashes right: how far to the side and how much further along that takes it, against not dashing. */
function lunge(z: 'small' | 'medium' | 'large', v: number, hop = false, recharge = TUNE.dashEvery) {
  const t = make({ R: 400, left: 25, right: 25, railL: 0, railR: 0, slope: 9 }, (q) => q.straight(200)), run = (bits: number, till = 10) => { const w = new World(t, 1); w.setSize(0, z); w.recharge = recharge; put(w, 0, over(t, 0, 15, 0, SIZES[z].r), along(t, 0, 15, v)); w.s[F.DASH] = 0; for (let k = 0; k < 200; k++) { w.inputs[0] = (hop && k < 3 ? IN_HOP : 0) | (k > 3 && k < till ? bits : 0); w.step(); } return { x: w.s[0], z: Math.hypot(w.s[1] - 200, w.s[2]), n: w.events.filter((e) => e.type === 'dash').length }; };
  const a = run(0), b = run(IN_DASH | IN_RIGHT), c = run(IN_RIGHT); return { side: Math.abs(b.x - c.x), on: b.z - a.z, n: run(IN_DASH | IN_RIGHT, 200).n };
}
test('dash: small goes furthest, faster means less sideways and more forwards, further in the air, once per press', () => {
  const at = (v: number, hop = false) => (['small', 'medium', 'large'] as const).map((z) => lunge(z, v, hop)), slow = at(4), fast = at(24), air = at(12, true);
  for (const q of [slow, fast, air]) assert.ok(q[0].side > q[1].side * 1.1 && q[1].side > q[2].side * 1.05, q.map((e) => e.side.toFixed(2)).join());
  slow.forEach((q, i) => { assert.ok(q.side > 1.5 && q.side < 4, 'side ' + q.side); assert.ok(fast[i].side < q.side * 0.9); assert.ok(fast[i].on > q.on + 0.8, 'forwards ' + fast[i].on); assert.ok(air[i].side > q.side * 1.2); assert.equal(q.n, 1, 'holding the key is one dash'); });
  assert.equal(lunge('medium', 8, false, 0).n, 0, 'the slider at none'); assert.equal(rechargeTime(0), 0); assert.equal(rechargeTime(0.5), TUNE.dashEvery); assert.equal(rechargeTime(1), 1);
});
test('a dash into somebody: the large marble shoves hardest, the large one gives least', () => {
  const t = make({ R: 400, left: 25, right: 25, railL: 0, railR: 0, slope: 9 }, (q) => q.straight(200)), shove = (a: 'small' | 'large', b: 'small' | 'medium' | 'large') => { const w = new World(t, 2); w.setSize(0, a); w.setSize(1, b); put(w, 0, over(t, 0, 15, 0, SIZES[a].r), along(t, 0, 15, 15)); put(w, 1, over(t, 0, 15.5, 1.8, SIZES[b].r), along(t, 0, 15, 15)); w.s[F.DASH] = 0; const x = w.s[STRIDE]; for (let k = 0; k < 120; k++) { w.inputs[0] = k < 4 ? IN_DASH | IN_RIGHT : 0; w.step(); } return Math.abs(w.s[STRIDE] - x); };
  assert.ok(shove('large', 'medium') > 1.4 * shove('small', 'medium'), shove('large', 'medium') + ' ' + shove('small', 'medium')); assert.ok(shove('small', 'small') > shove('small', 'large'));
});

test('steering slider: nothing at 0, the old feel at 0.5, three times that at 1', () => {
  assert.equal(steerForce(0), 0); assert.ok(Math.abs(steerForce(0.5) - TUNE.steer) < 0.01); assert.ok(Math.abs(steerForce(1) - 3 * TUNE.steer) < 0.01);
  const side = (v: number) => { const t = make({ ...BOARD, R: 1e4, slope: 6 }, (q) => q.straight(200)), w = new World(t, 1); w.steer = steerForce(v); put(w, 0, over(t, 0, 15), along(t, 0, 15, 10)); w.inputs[0] = IN_RIGHT; for (let k = 0; k < 60; k++) w.step(); return Math.abs(w.s[F.X]); };
  assert.ok(side(0) < 0.02); assert.ok(side(1) > 2 * side(0.5));
});

test('sizes: they rest on their own radius, and a small marble gives way to a large one', () => {
  const t = make({ ...BOARD }, (q) => q.straight(200)); for (const z of ['small', 'medium', 'large'] as const) { const w = new World(t, 1); w.setSize(0, z); put(w, 0, over(t, 0, 15), [0, 0, 0]); for (let k = 0; k < 240; k++) w.step(); assert.ok(Math.abs(gapTo(w, 0, 0) - SIZES[z].r) < 0.03, z + ' ' + gapTo(w, 0, 0)); }
  tuned(FREE, () => { const w = new World(t, 2); w.setSize(0, 'small'); w.setSize(1, 'large'); const a = over(t, 0, 12, 0, 0.6), v = along(t, 0, 12, 5); put(w, 0, a, v.map((x) => -x)); put(w, 1, a.map((x, k) => x - v[k] * 0.3), v); const m = (k: number) => w.s[k] * SIZES.small.m + w.s[STRIDE + k] * SIZES.large.m, before = m(F.VZ);
    let hit = false; for (let k = 0; k < 60 && !hit; k++) { w.step(); hit = w.events.some((e) => e.type === 'hit'); } assert.ok(hit); assert.ok(Math.abs(m(F.VZ) - before) < 0.8, 'momentum ' + before + ' ' + m(F.VZ));
    assert.ok(w.s[F.VZ] * v[2] > 0, 'the small one is sent back'); assert.ok(w.s[STRIDE + F.VZ] * v[2] > 0, 'the large one rolls on'); });
});

test('a joystick pushed part of the way steers less, all the way as much as the keys', () => {
  const t = make({ ...BOARD, slope: 8, left: 20, right: 20 }, (q) => q.straight(150)), run = (bits: number) => { const w = new World(t, 1); put(w, 0, over(t, 0, 20), along(t, 0, 20, 18)); w.inputs[0] = bits; for (let k = 0; k < 120; k++) w.step(); return w.s[0]; };
  const none = run(0), side = [0.1, 0.35, 0.6, 1].map((x) => none - run(stickBits(x, 0))); assert.equal(side[0], 0); assert.ok(side[1] > 0.05 && side[2] > side[1] * 1.5 && side[3] > side[2] * 1.2, side.join()); assert.equal(none - side[3], run(IN_RIGHT));
  assert.equal(stickBits(-1, 0), IN_LEFT); assert.equal(stickBits(0, 1), IN_BRAKE); assert.equal(stickBits(0, -1), IN_BOOST); assert.equal(stickBits(0.95, 0.3) & IN_BRAKE, 0, 'a sloppy thumb does not brake');
});

test('no track has a ribbon too short to look along, and liveries belong to tracks', async () => {
  const { LIVERIES } = await import('../src/render/liveries.ts'), TRACK_IDS = (await import('../src/track/tracks/index.ts')).trackIds();
  for (const id of TRACK_IDS) for (const r of getTrack(id).ribbons) assert.ok(r.n > 3, `${id} ${r.name}`);
  for (const id of Object.keys(LIVERIES)) assert.ok(TRACK_IDS.includes(id), id);
});
