import type { Shape, Turtle } from '../../builder.ts';
import type { Vec3 } from '../../../types.ts';
import { BOARD, fork, merge, section } from '../parts.ts';

/** Section helpers shared by meteor, canopy, ruins, rapids and expedition. Things are placed `d` metres after the start of their ribbon. */
export const PIPE = { R: 2.2, left: 7, right: 7, railL: 0, railR: 0, bank: 0 };
/** `back` for something d metres into the ribbon. */
export const at = (t: Turtle, d: number) => t.length - d;
/** Flat railed board of half width `half` as a new section. */
export const board = (t: Turtle, name: string, len: number, half: number, slope: number, o: Partial<Shape> & { style?: string; ease?: number } = {}) => {
  const { style, ease, ...s } = o;
  return section(t, name, style).straight(len, { ...BOARD, left: half, right: half, slope, ...s }, ease ?? Math.min(14, len / 2));
};
/** Railed, banked bend as a new section: safe at any speed, a place to fight for the inside. */
export const bend = (t: Turtle, name: string, deg: number, radius: number, half: number, slope: number, o: { bank?: number; style?: string; rail?: number; R?: number } = {}) =>
  section(t, name, o.style).turn(deg, radius, { R: o.R ?? 16, left: half, right: half, bank: Math.sign(deg) * (o.bank ?? 14), slope, railL: o.rail ?? 1.4, railR: o.rail ?? 1.4 }, { blend: 0.25 }).straight(8, { bank: 0 });
/** Staggered rows from d0 to d1: n posts, then n-1. */
export function field(t: Turtle, kind: 'peg' | 'bumper', d0: number, d1: number, step: number, half: number, n: number, r: number, h = 1.4) {
  let k = 0; for (let d = d0; d <= d1; d += step, k++) { const m = n - (k % 2); for (let i = 0; i < m; i++) t[kind](at(t, d), m === 1 ? 0 : ((i / (m - 1)) * 2 - 1) * half * (m / n), r, h); }
  return t;
}
/** A flat-ish run-out with the finish on it. */
export const runOut = (t: Turtle, half = 6) => board(t, 'end', 24, half, 6).straight(40, { slope: 1 }).straight(16, { slope: -4 });
/** An earlier section by name, for putting things on the ribbons that lap() and friends made. */
export const on = (t: Turtle, name: string): Turtle => { const r = t.b.turtles.find((x) => x.name === name); if (!r) throw new Error('no section ' + name); return r; };
/** A hole that never shuts: a trapdoor stuck in the open part of a very long period. d..d+len along, x0..x1 across. */
export const hole = (t: Turtle, d: number, len: number, x0: number, x1: number) => t.trap(at(t, d), len, x0, x1, 1e7, 0.7);
/** A sagging plank bridge as a new section: steep at both ends of each dip. */
export const bridge = (t: Turtle, name: string, len: number, half: number, slope: number, sag: number, waves = 1, o: Partial<Shape> = {}) =>
  section(t, name, 'wood').straight(6, { ...BOARD, left: half, right: half, railL: 1, railR: 1, slope, ...o }).bumps(len - 6, -sag, waves);
/** A trampoline strip and the board it throws you on to. turn: heading change of the next board. */
export const hop = (t: Turtle, name: string, up: number, fwd: number, down: number, half: number, len: number, o: { slope?: number; right?: number; turn?: number; style?: string } = {}) => {
  t.bounce(5, 5, -half - 2, half + 2, up);
  return t.gap(fwd, down, name, { slope: o.slope ?? 9, right: o.right, turn: o.turn, style: o.style, shape: { ...BOARD, left: half, right: half, railL: 1.6, railR: 1.6 } }).straight(len);
};
/** Straight on until `goal` metres along the current heading, measured from point o. */
export const runTo = (t: Turtle, o: Vec3, goal: number, to: Partial<Shape> = {}, ease?: number) => {
  const slope = ((to.slope ?? t.shape.slope) * Math.PI) / 180, d = goal - (t.p[0] - o[0]) * Math.sin(t.yaw) - (t.p[2] - o[2]) * Math.cos(t.yaw);
  if (d < 4) throw new Error(`${t.name}: no room for a straight (${d.toFixed(1)} m)`);
  return t.straight(d / Math.cos(slope), to, ease);
};
/** Two routes round a square pyramid, starting back to back at the top and meeting again underneath, heading back the way they came. */
export function pyramid(t: Turtle, names: [string, string, string], side: number, o: { half?: number; styles?: [string, string]; steep?: number; shallow?: number; grow?: number } = {}) {
  const half = o.half ?? 6, hi = o.steep ?? 11, lo = o.shallow ?? 5.5, grow = o.grow ?? 8, apex: Vec3 = [...t.p], lanes = fork(t, [names[0], names[1]], half, o.styles ?? ['wood', 'metal']);
  const L = { R: 14, left: 4, right: 4, railL: 1.4, railR: 1.4, bank: 0 };
  lanes.forEach((l, i) => {
    const k = i ? -1 : 1, a = i ? lo : hi, z = i ? hi : lo, c = (s: number, slope: number) => l.turn(k * s * 90, 11, { ...L, R: 9, bank: k * s * 20, slope }, { blend: 0.3, ease: 8 }).straight(5, { ...L });
    c(-1, a); runTo(l, apex, side - 14, { slope: a }); c(1, a); runTo(l, apex, side * 2 + (i ? 13 : 0), { slope: a }); c(1, a); // out, along the flank, on to the far side (the high lane further out, so that they cross one over the other)
    runTo(l, apex, side + grow - 14, { slope: a }); c(1, z); runTo(l, apex, grow + 30, { slope: z }); c(1, z);
    runTo(l, apex, -half / 2 - 15.5, { slope: z }); c(-1, z);
  });
  lanes[0].straight(14, { slope: 7 }); lanes[1].straight(2, { slope: 7 });
  return merge(lanes[0], lanes[1], -1, names[2], half);
}
/**
 * Something to look at, not to ride: a stepped temple centred `fwd` metres ahead of pose o. steps: [half width, metres below o] from the top down.
 * Two boards laid over it crosswise. Their progress is out of this world, so landing on one counts as a fall.
 */
export function ziggurat(t: Turtle, o: { p: Vec3; yaw: number }, fwd: number, steps: [number, number][], style = 'metal') {
  const n = steps.length, k = 1e-3, c: Vec3 = [o.p[0] + Math.sin(o.yaw) * fwd, o.p[1], o.p[2] + Math.cos(o.yaw) * fwd];
  for (const cross of [0, 1]) {
    const yaw = o.yaw + (cross * Math.PI) / 2, [W, D] = steps[n - 1], w = (u: number) => ({ left: u, right: u });
    const z = t.b.ribbon('temple' + (cross ? 'Side' : 'Front'), { p: [c[0] - Math.sin(yaw) * W, c[1] - D - 8, c[2] - Math.cos(yaw) * W], yaw, slope: -90, prog: 1e6, shape: { R: 4000, ...w(W), railL: 0, railR: 0, bank: 0, slope: -90 } }, style);
    const go = (len: number, slope: number, u: number) => z.straight(0.01, { slope, ...w(u) }, k).straight(len - 0.01, {}, k); // the first centimetre makes the corner sharp
    const tread = (i: number) => cross ? steps[i - 1][0] : steps[i][0];
    z.progScale = 0; z.straight(8);
    for (let i = n - 1; i > 0; i--) { go(steps[i][0] - steps[i - 1][0], 0, tread(i)); go(steps[i][1] - steps[i - 1][1], -90, steps[i - 1][0]); }
    go(2 * steps[0][0], 0, steps[0][0]);
    for (let i = 1; i < n; i++) { go(steps[i][1] - steps[i - 1][1], 90, steps[i - 1][0]); go(steps[i][0] - steps[i - 1][0], 0, tread(i)); }
    go(8, 90, W);
  }
}
/** Collapsing floor: a checkerboard of flagstones that drop out turn and turn about, so one side of every row holds. */
export function flags(t: Turtle, d0: number, rows: number, step: number, half: number, period: number) {
  for (let i = 0; i < rows; i++) for (const k of [-1, 1]) { const x = k * half * 0.5; t.trap(at(t, d0 + i * step), 4.5, x - half * 0.36, x + half * 0.36, period, (i * 0.31 + (k > 0 ? 0.5 : 0)) % 1); }
  return t;
}
/** The river: a wide shallow half-pipe with low banks. */
export const RIVER = { R: 16, left: 9.5, right: 9.5, railL: 0.7, railR: 0.7, bank: 0 };
export const river = (t: Turtle, name: string) => section(t, name, 'alt');
/** Boulders: [d, x, radius]. Off centre, because a slow marble can come to rest against one in the middle of a gutter. */
export const rocks = (t: Turtle, list: [number, number, number][]) => { for (const [d, x, r] of list) t.peg(at(t, d), x, r, 1.6); return t; };
/** Like cannonShot, for long high shots: a flat bay, so that nobody is thrown off sideways, and a landing strip that starts well before where they come down. */
export function geyser(t: Turtle, name: string, o: { fwd: number; up: number; down: number; slope: number; len: number; half: number; style?: string }): Turtle {
  t.straight(18, { R: 200, left: 5, right: 5, bank: 0, slope: 0, railL: 1.6, railR: 1.6 }).cannon(6, 6, -9, 9, o.fwd, o.up);
  let x = -3, y = 0, vx = o.fwd, vy = o.up; const dt = 1 / 120; while (vy > 0 || y > -o.down) { vy -= 22 * dt; const m = 1 - 0.0045 * Math.hypot(vx, vy) * dt; vx *= m; vy *= m; x += vx * dt; y += vy * dt; }
  const before = 20; return t.gap(x - before, o.down - before * Math.tan((o.slope * Math.PI) / 180), name, { slope: o.slope, style: o.style ?? 'alt', shape: { R: 20, left: o.half, right: o.half, railL: 2.5, railR: 2.5, bank: 0 } }).straight(o.len);
}
