import type { Ribbon, Obstacle, Pad, Track, ThemeId, Vec3 } from '../types.ts';
import { MARBLE_R, MAX_PLAYERS, START } from '../types.ts';

/** Cross-section and attitude the turtle eases toward. Lengths in metres, angles in degrees. */
export interface Shape {
  R: number; // arc radius: 2.5 gutter .. 40 flat board
  left: number; right: number; // arc length from the bottom to each edge
  railL: number; railR: number; // rail heights, 0 = open
  bank: number; // + leans into a right turn (right side down)
  slope: number; // descent angle, + is downhill
}
export interface Pose { p: Vec3; yaw: number; slope: number; prog: number; shape: Shape }

const rad = Math.PI / 180;
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const DEFAULT: Shape = { R: 6, left: 4, right: 4, railL: 0, railR: 0, bank: 0, slope: 8 };

/**
 * One ribbon, drawn turtle-style. Yaw 0 looks along +z; turning right decreases yaw.
 * Every op takes `to`, a partial Shape eased in over `ease` metres (default: min(length, 14)).
 */
export class Turtle {
  p: Vec3; yaw: number; shape: Shape; prog: number; curv = 0;
  private a = { P: [] as number[], T: [] as number[], N: [] as number[], U: [] as number[], R: [] as number[], aL: [] as number[], aR: [] as number[], rL: [] as number[], rR: [] as number[], S: [] as number[], prog: [] as number[] };
  private s = 0; progScale = 1; ended = false;
  readonly b: TrackBuilder; readonly id: number; name: string; style: string;
  constructor(b: TrackBuilder, id: number, name: string, style: string, pose: Pose) {
    this.b = b; this.id = id; this.name = name; this.style = style;
    this.p = [...pose.p]; this.yaw = pose.yaw; this.shape = { ...pose.shape, slope: pose.slope }; this.prog = pose.prog;
    this.emit(this.yaw, this.shape.slope * rad, this.shape);
  }
  get length() { return this.s; }
  pose(): Pose { return { p: [...this.p], yaw: this.yaw, slope: this.shape.slope, prog: this.prog, shape: { ...this.shape } }; }

  private emit(yaw: number, slope: number, sh: Shape) {
    const a = this.a, cp = Math.cos(slope), sp = -Math.sin(slope), sy = Math.sin(yaw), cy = Math.cos(yaw);
    const t: Vec3 = [sy * cp, sp, cy * cp], r: Vec3 = [-cy, 0, sy];
    const u: Vec3 = [r[1] * t[2] - r[2] * t[1], r[2] * t[0] - r[0] * t[2], r[0] * t[1] - r[1] * t[0]];
    const cb = Math.cos(sh.bank * rad), sb = Math.sin(sh.bank * rad);
    for (let k = 0; k < 3; k++) { a.P.push(this.p[k]); a.T.push(t[k]); a.N.push(r[k] * cb - u[k] * sb); a.U.push(u[k] * cb + r[k] * sb); }
    a.R.push(sh.R); a.aL.push(Math.min(sh.left / sh.R, Math.PI)); a.aR.push(Math.min(sh.right / sh.R, Math.PI));
    a.rL.push(sh.railL); a.rR.push(sh.railR); a.S.push(this.s); a.prog.push(this.prog);
  }
  /** General move. yawAt/slopeAt/latAt receive 0..1. */
  private run(len: number, to: Partial<Shape>, ease: number | undefined, turn: (t: number) => number, slopeAt?: (t: number) => number, lateral = 0, shapeAt?: (t: number, s: Shape) => void) {
    if (this.ended) throw new Error(`${this.name}: ribbon already ended`);
    const n = Math.max(1, Math.round(len)), ds = len / n, e = Math.max(1e-6, ease ?? Math.min(len, 14));
    const from = { ...this.shape }, goal = { ...from, ...to }, y0 = this.yaw;
    let prevYaw = y0, prevSl = from.slope * rad, prevLat = 0;
    const cur = { ...from };
    for (let i = 1; i <= n; i++) {
      const t = i / n, w = smooth((i * ds) / e);
      for (const k in goal) { const key = k as keyof Shape; cur[key] = from[key] + (goal[key] - from[key]) * w; }
      shapeAt?.(t, cur);
      const yaw = y0 + turn(t), sl = slopeAt ? slopeAt(t) : cur.slope * rad;
      const my = (yaw + prevYaw) / 2, ms = (sl + prevSl) / 2, cp = Math.cos(ms), lat = lateral * smooth(t), dl = lat - prevLat;
      this.p = [this.p[0] + Math.sin(my) * cp * ds - Math.cos(my) * dl, this.p[1] - Math.sin(ms) * ds, this.p[2] + Math.cos(my) * cp * ds + Math.sin(my) * dl];
      this.s += ds; this.prog += ds * this.progScale; prevYaw = yaw; prevSl = sl; prevLat = lat;
      this.emit(yaw, sl, cur);
    }
    this.yaw = y0 + turn(1); this.shape = goal; if (slopeAt) this.shape.slope = goal.slope;
    return this;
  }
  straight(len: number, to: Partial<Shape> = {}, ease?: number) { return this.run(len, to, ease, () => 0); }
  /** deg > 0 turns right. Curvature eases in and out over `blend` of the arc at each end so there is no kink. Radius is the tightest radius. */
  turn(deg: number, radius: number, to: Partial<Shape> = {}, opt: { ease?: number; blend?: number } = {}) {
    const b = Math.min(0.5, opt.blend ?? 0.2), A = -deg * rad, len = (Math.abs(A) * radius) / (1 - b);
    // trapezoidal curvature profile, integrated
    const f = (t: number) => { const g = (x: number) => (x < b ? (x * x) / (2 * b) : b / 2 + (x - b)); return (t <= 1 - b ? g(t) : g(1 - b) + (1 - b - (1 - b)) + (b / 2 - ((1 - t) * (1 - t)) / (2 * b))) / (1 - b); };
    return this.run(len, to, opt.ease, (t) => A * f(t));
  }
  /** S-bend: swings out and back, ends on the same heading. deg is the peak heading change (+ = right first). */
  wiggle(len: number, deg: number, to: Partial<Shape> = {}, waves = 1, bankAmp = 0) {
    const A = -deg * rad;
    return this.run(len, to, undefined, (t) => A * Math.sin(Math.PI * 2 * waves * t) * smooth(Math.min(t, 1 - t) * 6), undefined, 0,
      bankAmp ? (t, s) => { s.bank += bankAmp * Math.cos(Math.PI * 2 * waves * t) * smooth(Math.min(t, 1 - t) * 6); } : undefined);
  }
  /** Rolling humps: slope swings around the current slope by +-deg. */
  bumps(len: number, deg: number, waves: number, to: Partial<Shape> = {}) {
    const g = (to.slope ?? this.shape.slope) * rad, s0 = this.shape.slope * rad;
    return this.run(len, to, undefined, () => 0, (t) => s0 + (g - s0) * smooth(t) - deg * rad * Math.sin(Math.PI * 2 * waves * t) * smooth(Math.min(t, 1 - t) * 8));
  }
  /** Vertical loop, shifted sideways by `shift` (+ right) so the exit clears the entry. Enter it at slope ~0 with a gutter shape. */
  loop(radius: number, shift: number, to: Partial<Shape> = {}) {
    const s0 = this.shape.slope * rad;
    this.run(Math.PI * 2 * radius, to, undefined, () => 0, (t) => s0 - Math.PI * 2 * t, shift);
    return this;
  }
  /** Pose of a new ribbon placed relative to the current end: forward / right / down in metres. */
  offset(fwd: number, right: number, down: number, o: { turn?: number; slope?: number; shape?: Partial<Shape>; progAdd?: number } = {}): Pose {
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), slope = o.slope ?? this.shape.slope;
    return { p: [this.p[0] + sy * fwd - cy * right, this.p[1] - down, this.p[2] + cy * fwd + sy * right], yaw: this.yaw - (o.turn ?? 0) * rad, slope, prog: this.prog + (o.progAdd ?? Math.hypot(fwd, right)), shape: { ...this.shape, ...o.shape, slope } };
  }
  /** End this ribbon and start the next one across a gap. */
  gap(fwd: number, down: number, name: string, o: { right?: number; turn?: number; slope?: number; shape?: Partial<Shape>; style?: string } = {}): Turtle {
    this.ended = true;
    return this.b.ribbon(name, this.offset(fwd, o.right ?? 0, down, o), o.style ?? this.style);
  }
  /** Smooth curve to an explicit pose (for shortcuts and merges). Bank/shape ease from here to there. */
  connect(to: Pose) {
    const d = Math.hypot(to.p[0] - this.p[0], to.p[1] - this.p[1], to.p[2] - this.p[2]);
    const dir = (yaw: number, sl: number): Vec3 => [Math.sin(yaw) * Math.cos(sl), -Math.sin(sl), Math.cos(yaw) * Math.cos(sl)];
    const t0 = dir(this.yaw, this.shape.slope * rad), t1 = dir(to.yaw, to.slope * rad), p0 = [...this.p] as Vec3, M = 200;
    const at = (t: number): Vec3 => { const h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = t ** 3 - 2 * t * t + t, h3 = -2 * t ** 3 + 3 * t * t, h4 = t ** 3 - t * t; return [0, 1, 2].map((k) => h1 * p0[k] + h2 * t0[k] * d + h3 * to.p[k] + h4 * t1[k] * d) as Vec3; };
    const cum = [0]; let q = at(0);
    for (let i = 1; i <= M; i++) { const r = at(i / M); cum.push(cum[i - 1] + Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2])); q = r; }
    const L = cum[M], n = Math.max(2, Math.round(L)), from = { ...this.shape }, goal = to.shape, prog0 = this.prog, s0 = this.s; let j = 0;
    const par = (s: number) => { while (j < M - 1 && cum[j + 1] < s) j++; return (j + (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j])) / M; };
    for (let i = 1; i <= n; i++) {
      const t = par((L * i) / n), a = at(Math.max(0, t - 1e-3)), c = at(Math.min(1, t + 1e-3)), w = smooth(i / n), sh = { ...from };
      for (const k in goal) { const key = k as keyof Shape; sh[key] = from[key] + (goal[key] - from[key]) * w; }
      const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2];
      let yaw = Math.atan2(dx, dz); while (yaw - this.yaw > Math.PI) yaw -= 2 * Math.PI; while (yaw - this.yaw < -Math.PI) yaw += 2 * Math.PI;
      const sl = -Math.atan2(dy, Math.hypot(dx, dz));
      this.p = at(t); this.s = s0 + (L * i) / n; this.prog = prog0 + ((to.prog - prog0) * i) / n; this.yaw = yaw; sh.slope = sl / rad;
      this.emit(yaw, sl, sh);
    }
    this.shape = { ...goal, slope: to.slope };
    return this;
  }

  /** ---- things on the ribbon. `back` = metres behind the current end, x = arc offset from the bottom (+ right) ---- */
  private frame(back: number, x: number) {
    const a = this.a, s = this.s - back; let i = a.S.length - 1; while (i > 0 && a.S[i] > s) i--;
    const g = (k: number[]): Vec3 => [k[3 * i], k[3 * i + 1], k[3 * i + 2]];
    const P = g(a.P), T = g(a.T), N = g(a.N), U = g(a.U), R = a.R[i], ph = x / R, d = s - a.S[i];
    const pos = [0, 1, 2].map((k) => P[k] + T[k] * d + U[k] * R * (1 - Math.cos(ph)) + N[k] * R * Math.sin(ph)) as Vec3;
    const up = [0, 1, 2].map((k) => U[k] * Math.cos(ph) - N[k] * Math.sin(ph)) as Vec3;
    const right = [0, 1, 2].map((k) => N[k] * Math.cos(ph) + U[k] * Math.sin(ph)) as Vec3;
    return { pos, up, right, fwd: T };
  }
  peg(back: number, x: number, r = 0.35, h = 1.4) { return this.obst('peg', back, x, r, h, 0, 0, 0); }
  bumper(back: number, x: number, r = 1.1, h = 1.2) { return this.obst('bumper', back, x, r, h, 0, 0, 0); }
  spinner(back: number, x: number, halfLen: number, speed: number, phase = 0) { return this.obst('spinner', back, x, 0.25, 0.55, halfLen, speed, phase); }
  hammer(back: number, x: number, r: number, amp: number, speed: number, phase = 0) { return this.obst('hammer', back, x, r, r + 0.05, amp, speed, phase); }
  /** Post that rises h out of the floor and sinks again; put several with different phases in a row. */
  piston(back: number, x: number, r = 1, h = 1.5, speed = 2, phase = 0) { return this.obst('piston', back, x, r, h, 0, speed, phase); }
  /** Fat post sliding `amp` metres to each side. */
  slider(back: number, x: number, r: number, amp: number, speed: number, phase = 0) { return this.obst('slider', back, x, r, 1.2, amp, speed, phase); }
  /** A ball swinging across nearly the whole width, under a frame like a gateway. Never shuts the way: there is always room beside it. */
  swing(back: number, halfLen: number, speed = 1.6, phase = 0, x = 0) { return this.hammer(back, x, 1.1, Math.max(1.6, halfLen * 0.72), speed, phase); }
  /** Upright crossed blades turning across the way; the tips sweep just above the floor. */
  windmill(back: number, x: number, blade: number, speed: number, phase = 0) { return this.obst('windmill', back, x, 0.25, blade + 0.45, blade, speed, phase); }
  /** Pinball flipper hinged at x. rest: angle in degrees, 0 = pointing right, 180 = pointing left, + towards forward for a right-pointing bar (see motion.ts). speed: rad/s, sign = flick direction. */
  flipper(back: number, x: number, len: number, rest: number, speed: number) { return this.obst('flipper', back, x, 0.28, 0.55, len, speed, rest * rad); }
  private obst(kind: Obstacle['kind'], back: number, x: number, r: number, h: number, len: number, speed: number, phase: number) {
    this.b.obstacles.push({ kind, ...this.frame(back, x), r, h, len, speed, phase }); return this;
  }
  pad(back: number, len: number, x0: number, x1: number, accel = 26, maxSpeed = 30) { this.b.pads.push({ ribbon: this.id, s0: this.s - back, s1: this.s - back + len, x0, x1, accel, maxSpeed }); return this; }
  private patch(kind: Pad['kind'], back: number, len: number, x0: number, x1: number, accel: number, maxSpeed: number) { this.b.pads.push({ kind, ribbon: this.id, s0: this.s - back, s1: this.s - back + len, x0, x1, accel, maxSpeed }); return this; }
  /** Sticky patch: brakes marbles down to maxSpeed. Good on one side of a board, so that the line matters. */
  mud(back: number, len: number, x0: number, x1: number, maxSpeed = 7, brake = 14) { return this.patch('mud', back, len, x0, x1, brake, maxSpeed); }
  /** Side wind. push in m/s2, + blows to the right; 3 is about as strong as steering, 8 is a gale. */
  wind(back: number, len: number, push: number, x0 = -99, x1 = 99) { return this.patch('wind', back, len, x0, x1, push, 0); }
  /** Trampoline: throws marbles off the surface at `up` m/s. */
  bounce(back: number, len: number, x0: number, x1: number, up = 9) { return this.patch('bounce', back, len, x0, x1, up, 0); }
  /** Conveyor belt: pulls marbles towards `speed` along the track (negative runs backwards; keep that to one side). */
  belt(back: number, len: number, x0: number, x1: number, speed: number, grip = 12) { return this.patch('belt', back, len, x0, x1, grip, speed); }
  /** Turntable of radius r centred at (back, x). spin in rad/s, + = clockwise from above. */
  turntable(back: number, r: number, x: number, spin: number) { return this.patch('spin', back + r, 2 * r, x - r, x + r, spin, 0); }
  /** Trapdoor: shut for 60 % of each period, then no floor for 40 %. Leave a way round it, and somewhere to land or be rescued. */
  trap(back: number, len: number, x0: number, x1: number, period = 3, phase = 0) { this.patch('trap', back, len, x0, x1, 0, 0); Object.assign(this.b.pads.at(-1)!, { period, phase }); return this; }
  /** Cannon: throws every marble the moment it rolls in. See cannonShot() in parts.ts for one with its landing. */
  cannon(back: number, len: number, x0: number, x1: number, fwd: number, up: number) { return this.patch('cannon', back, len, x0, x1, fwd, up); }
  build(): Ribbon {
    const a = this.a, F = (x: number[]) => Float32Array.from(x);
    return { id: this.id, name: this.name, n: a.R.length, P: F(a.P), T: F(a.T), N: F(a.N), U: F(a.U), R: F(a.R), aL: F(a.aL), aR: F(a.aR), railL: F(a.rL), railR: F(a.rR), S: F(a.S), prog: F(a.prog), style: this.style };
  }
}

export class TrackBuilder {
  turtles: Turtle[] = []; obstacles: Obstacle[] = []; pads: Pad[] = [];
  spawns: Vec3[] = []; spawnYaw = 0; finishProg = 0;
  readonly meta: { id: string; name: string; blurb: string; theme: ThemeId; parTime: number };
  constructor(meta: TrackBuilder['meta']) { this.meta = meta; }
  /**
   * First ribbon, the same on every track: 12 marbles side by side behind a drop-down gate, a short steep drop, then the wide
   * board draws in to `shape` (46 m in all; marbles leave it at about 20 m/s and in a bunch).
   */
  start(shape: Partial<Shape> = {}, y = 100, style = 'main'): Turtle {
    const sh = { ...DEFAULT, R: 40, left: 4.2, right: 4.2, railL: 1.2, railR: 1.2, slope: 9, ...shape }, half = (MAX_PLAYERS * START.lane) / 2 + 0.2;
    const t = this.ribbon('start', { p: [0, y, 0], yaw: 0, slope: 20, prog: 0, shape: { ...DEFAULT, R: 400, left: half, right: half, railL: 1.6, railR: 1.6, slope: 20, bank: 0 } }, style).straight(START.gate + 2);
    for (let c = 0; c < MAX_PLAYERS; c++) {
      const f = (t as any).frame(START.gate + 2 - (START.gate - MARBLE_R - 0.08), (c - (MAX_PLAYERS - 1) / 2) * START.lane);
      this.spawns.push([0, 1, 2].map((k) => f.pos[k] + f.up[k] * (MARBLE_R + 0.01)) as Vec3);
    }
    return t.straight(12, { slope: 38 }, 3).straight(28, { ...sh, railL: Math.max(1.2, sh.railL), railR: Math.max(1.2, sh.railR) }, 26);
  }
  ribbon(name: string, pose: Pose, style = 'main'): Turtle { const t = new Turtle(this, this.turtles.length, name, style, pose); this.turtles.push(t); return t; }
  /** Call with the ribbon that carries the finish line; the line is `back` metres before its end (leave 25+ m of run-out). */
  finish(t: Turtle, back = 30): Track {
    this.finishProg = t.prog - back * t.progScale;
    const ribbons = this.turtles.map((x) => x.build()), min: Vec3 = [1e9, 1e9, 1e9], max: Vec3 = [-1e9, -1e9, -1e9];
    for (const r of ribbons) for (let i = 0; i < r.n * 3; i++) { min[i % 3] = Math.min(min[i % 3], r.P[i]); max[i % 3] = Math.max(max[i % 3], r.P[i]); }
    const m = this.meta;
    return { ...m, ribbons, obstacles: this.obstacles, pads: this.pads, length: this.finishProg, spawns: this.spawns, spawnYaw: this.spawnYaw, killY: min[1] - 25, min, max };
  }
}
