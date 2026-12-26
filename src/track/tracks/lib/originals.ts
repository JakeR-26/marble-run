import type { Pose, Shape, Turtle } from '../../builder.ts';
import { BOARD, GUTTER, section } from '../parts.ts';

/** Moments shared by the five original tracks. Each one carries on from `t` and returns the turtle to go on with. */
interface Opt { half?: number; slope?: number; style?: string; speed?: number }
const lay = (t: Turtle, name: string, o: Opt, lead: number) => section(t, name, o.style ?? t.style).straight(lead, { ...BOARD, left: o.half ?? 6.5, right: o.half ?? 6.5, slope: o.slope ?? 9 }, 12);

/** Plain fenced bend, for getting from one moment to the next without another drop over the side. */
export const bend = (t: Turtle, name: string, deg: number, radius: number, o: { slope?: number; half?: number; bank?: number; R?: number; rail?: number; style?: string } = {}) =>
  section(t, name, o.style).turn(deg, radius, { R: o.R ?? 9, left: o.half ?? 4.6, right: o.half ?? 4.6, railL: o.rail ?? 1.2, railR: o.rail ?? 1.2, bank: Math.sign(deg) * (o.bank ?? 18), slope: o.slope ?? 8 }, { ease: 14, blend: 0.18 });

/** Keys popping up in a ripple that runs down the board. */
export function piano(t: Turtle, name: string, o: Opt & { rows?: number; keys?: number; r?: number; h?: number } = {}) {
  const rows = o.rows ?? 5, keys = o.keys ?? 4, half = o.half ?? 6.5, gap = (2 * half) / keys; t = lay(t, name, o, 12).straight(rows * 7 + 4);
  for (let i = 0; i < rows; i++) for (let k = 0; k < keys; k++) t.piston(rows * 7 - i * 7, (k - (keys - 1) / 2) * gap + (i % 2 ? 0.5 : -0.5), o.r ?? 0.95, o.h ?? 1.3, o.speed ?? 2.1, -i * 0.8 + k * 1.57);
  return t;
}
/** Pinball table: bumpers up top, pairs of flippers further down with a gap between their tips. */
export function pinball(t: Turtle, name: string, o: Opt & { pairs?: number; tops?: [number, number][] } = {}) {
  const half = o.half ?? 8, pairs = o.pairs ?? 2, len = 26 + pairs * 13, tops = o.tops ?? [[0, -4], [0, 4], [9, 0.8], [17, -4.4], [17, 4.4]]; t = lay(t, name, { slope: 13, ...o, half }, 14).straight(len);
  for (const [at, x] of tops) t.bumper(len - 1 - at, x, 1, 1.2);
  for (let i = 0; i < pairs; i++) { const back = len - 26 - i * 13, L = half - 2; t.flipper(back, -half + 0.3, L, 42, o.speed ?? 2.6).flipper(back, half - 0.3, L, 138, -(o.speed ?? 2.6)); }
  return t;
}
/** Two conveyors side by side, one quick and one that would rather you did not. They swap sides `swaps` times. */
export function belts(t: Turtle, name: string, o: Opt & { fast?: number; slow?: number; each?: number; swaps?: number; first?: -1 | 1 } = {}) {
  const half = o.half ?? 6, each = o.each ?? 20, n = (o.swaps ?? 1) + 1; t = lay(t, name, { slope: 7, ...o, half }, 10).straight(n * (each + 4));
  for (let i = 0; i < n; i++) { const s = (o.first ?? -1) * (i % 2 ? -1 : 1), back = (n - i) * (each + 4), a = [s < 0 ? -half : 0.4, s < 0 ? -0.4 : half] as const, b = [s < 0 ? 0.4 : -half, s < 0 ? half : -0.4] as const; t.belt(back, each, a[0], a[1], o.fast ?? 27, 16).belt(back, each, b[0], b[1], o.slow ?? 8, 9); t.peg(back + 1.5, 0, 0.5, 1.4); }
  return t;
}
/** Row of spinning floor discs, alternating ways. */
export function discs(t: Turtle, name: string, o: Opt & { n?: number; r?: number; spin?: number } = {}) {
  const half = o.half ?? 8, n = o.n ?? 3, r = o.r ?? 5, step = 2 * r + 3; t = lay(t, name, { slope: 8, ...o, half }, 10).straight(n * step + 2);
  for (let i = 0; i < n; i++) { const k = i % 2 ? 1 : -1, x = k * (half - r - 0.3); t.turntable((n - i) * step - r, r, x, k * -(o.spin ?? 2.6)); }
  return t;
}
/**
 * Trapdoors on an upper deck, a rougher deck underneath. Fall through and you are merely behind (or, if the timing is kind, ahead):
 * the bridge ends in a drop on to the same lower deck.
 */
export function trapBridge(t: Turtle, names: [string, string], o: Opt & { len?: number; down?: number; period?: number; rows?: number; under?: string; doors?: [number, number][] } = {}) {
  const half = o.half ?? 5, len = o.len ?? 54, down = o.down ?? 6.5, rows = o.rows ?? 4, style = o.style ?? 'wood';
  t = section(t, names[0], style).straight(12, { ...BOARD, left: half, right: half, slope: 6 }, 12);
  const at = t.offset(4, 0, down + 4 * 0.1, { slope: o.slope ?? 7, shape: { ...BOARD, left: half + 1.5, right: half + 1.5, railL: 1.6, railR: 1.6 } }), low = t.b.ribbon(names[1], { ...at, prog: t.prog + 4 }, o.under ?? 'alt');
  t.straight(len, { slope: 6 });
  const doors = o.doors ?? [[-half, -0.2], [0.2, half], [-half * 0.5, half * 0.5]];
  for (let i = 0; i < rows; i++) { const d = doors[i % doors.length]; t.trap(len - 4 - i * ((len - 8) / rows), (len - 8) / rows - 4, d[0], d[1], o.speed ?? 3, i * 0.37); }
  t.ended = true;
  return low.straight(len + 34);
}
/** Trampolines at the ends of a chain of islands: everybody hops, some further than others. */
export function hops(t: Turtle, names: string[], o: Opt & { up?: number; across?: number; down?: number; len?: number } = {}) {
  const half = o.half ?? 6, slope = o.slope ?? 9; let first = true;
  for (const n of names) {
    t = first ? section(t, n, o.style).straight(10, { ...BOARD, left: half - 1, right: half - 1, slope: 5 }, 10) : t.gap(o.across ?? 9, o.down ?? 2.5, n, { slope, style: o.style, shape: { ...BOARD, left: half, right: half } }).straight((o.len ?? 30) - 8).straight(8, { slope: 5 });
    first = false; if (n !== names.at(-1)) t.bounce(4, 3.4, -half, half, o.up ?? 9);
  }
  return t;
}
/** Tight spiral down inside a big dish. The rim is fenced; the middle is where slow marbles go. deg > 0 turns right. */
export const bowl = (t: Turtle, name: string, deg: number, radius: number, o: { slope?: number; wide?: number; style?: string; things?: number } = {}) => {
  const right = deg > 0, w = o.wide ?? 9, sh: Partial<Shape> = { R: 9, left: right ? w : 3.5, right: right ? 3.5 : w, railL: right ? 0.8 : 1, railR: right ? 1 : 0.8, bank: Math.sign(deg) * 16, slope: o.slope ?? 9 };
  t = section(t, name, o.style).straight(12, { ...sh, bank: Math.sign(deg) * 6 }).turn(deg, radius, sh, { blend: 0.07, ease: 14 });
  const n = o.things ?? 4, L = t.length - 12, out = right ? -1 : 1; // boosts high on the wall, pop-up posts lower down
  for (let i = 0; i < n; i++) { const back = L * (1 - (i + 0.6) / (n + 0.2)); if (i % 2) t.piston(back, out * 1.2, 0.9, 1.2, 1.9, i).piston(back - 5, out * 4.2, 0.9, 1.2, 1.9, i + 2.4); else t.pad(back, 8, right ? -7.5 : 3.5, right ? -3.5 : 7.5, 16, 27); }
  return t;
};
/** Flight of steps: short drops on to boards that are each a bit out of line with the last. */
export function stairs(t: Turtle, name: string, n: number, o: Opt & { down?: number; tread?: number } = {}) {
  const half = o.half ?? 5.5; t = section(t, name + '1', o.style).straight(10, { ...BOARD, left: half, right: half, slope: 6 }, 10);
  for (let i = 2; i <= n; i++) t = t.gap(1.6, o.down ?? 2.2, name + i, { slope: 5, style: o.style, shape: { left: half, right: half } }).straight(o.tread ?? 11);
  return t;
}
/** Posts sliding across a gutter or board. */
export function crossing(t: Turtle, name: string, o: Opt & { n?: number; r?: number; step?: number; R?: number } = {}) {
  const half = o.half ?? 6, n = o.n ?? 3, step = o.step ?? 12; t = lay(t, name, { ...o, half }, 12).straight(n * step + 2, { railL: 1.7, railR: 1.7 }, 8);
  for (let i = 0; i < n; i++) t.slider((n - i) * step, 0, o.r ?? 1.3, half - 1.8, (i % 2 ? -1 : 1) * (o.speed ?? 1.7), i * 1.9);
  return t;
}

interface Way { x: number; down: number; at?: number; shape?: Partial<Shape>; style?: string; fn?: (t: Turtle) => void; after?: (t: Turtle) => void }
/**
 * One board becomes two lanes that swing `x` out to the side, pass a midpoint `down` below the split and come back together.
 * `fn` runs at the midpoint and `after` at the end of each lane, to put things on it.
 */
export function twoWays(t: Turtle, names: [string, string, string], len: number, drop: number, l: Way, r: Way, o: { style?: string; half?: number } = {}) {
  const w = (o.half ?? 6.6) / 2, sh: Partial<Shape> = { ...BOARD, left: w, right: w }, y0 = t.shape.slope; t.straight(12, { ...BOARD, left: 2 * w, right: 2 * w, slope: 6 }, 10); t.peg(1, 0, 0.6, 1.6); void y0;
  const end = t.offset(len, 0, drop, { slope: 6, progAdd: len * 1.05, shape: { ...BOARD, left: 2 * w + 0.6, right: 2 * w + 0.6 } });
  for (const [i, k] of [[0, l], [1, r]] as const) {
    const side = i ? 1 : -1, at = k.at ?? len / 2, m = t.offset(at, k.x, k.down, { slope: 5 }), z = t.offset(len, side * (w + 0.1), drop - 0.12, { slope: 6 });
    const lane = t.b.ribbon(names[i], t.offset(0.05, side * w, 0.08, { shape: { ...sh, [i ? 'railL' : 'railR']: 0.4 } }), k.style ?? (i ? 'metal' : 'alt'));
    const mid: Pose = { ...m, prog: t.prog + at * 1.05, shape: { ...m.shape, ...GUTTER, left: 3.2, right: 3.2, ...k.shape } };
    lane.connect(mid); k.fn?.(lane); lane.connect({ ...z, prog: end.prog, shape: { ...z.shape, ...sh } }); k.after?.(lane);
  }
  t.ended = true; return t.b.ribbon(names[2], end, o.style ?? 'main').straight(6);
}
/** Windmills across a board, off to alternate sides, so there is always a slower way round. */
export function mills(t: Turtle, name: string, o: Opt & { n?: number; blade?: number; step?: number; off?: number } = {}) {
  const half = o.half ?? 6.5, n = o.n ?? 3, step = o.step ?? 14; t = lay(t, name, { ...o, half }, 12).straight(n * step + 4);
  for (let i = 0; i < n; i++) t.windmill((n - i) * step, (i % 2 ? -1 : 1) * (o.off ?? 1.6), o.blade ?? 3.8, (i % 2 ? -1 : 1) * (o.speed ?? 1.5), i);
  return t;
}
/** Springy patches dotted about a wide board: thread between them, or go up. Each entry is [metres in, x, size]. */
export function geysers(t: Turtle, name: string, o: Opt & { spots?: [number, number, number][]; up?: number; len?: number } = {}) {
  const half = o.half ?? 8, len = o.len ?? 58, spots = o.spots ?? [[4, -4, 2.2], [9, 3.4, 2.4], [20, -0.6, 2.6], [31, 5, 2.2], [33, -5, 2.4], [45, 1.5, 2.6]]; t = lay(t, name, { slope: 8, ...o, half }, 12).straight(len);
  for (const [at, x, w] of spots) t.bounce(len - at, w + 1, x - w, x + w, o.up ?? 8);
  return t;
}
/** Half-pipe river: a quick current down the middle, sticky banks, and lumps drifting across. */
export function river(t: Turtle, name: string, len: number, o: Opt & { bend?: number; lumps?: number; fast?: number } = {}) {
  t = section(t, name, o.style ?? t.style).straight(12, { R: 6, left: 7, right: 7, railL: 0.6, railR: 0.6, bank: 0, slope: o.slope ?? 7 }, 12).wiggle(len, o.bend ?? 22, {}, 1, 10);
  const n = o.lumps ?? 3; t.belt(len, len - 2, -1.8, 1.8, o.fast ?? 27, 9).mud(len, len - 2, 3.6, 7, 12, 10).mud(len, len - 2, -7, -3.6, 12, 10);
  for (let i = 0; i < n; i++) t.slider(len * (1 - (i + 0.8) / (n + 0.4)), 0, 1, 3.4, (i % 2 ? -1 : 1) * (o.speed ?? 1.4), i * 2.1);
  return t;
}
/** Balls on chains, one after another, out of step. */
export function hammers(t: Turtle, name: string, o: Opt & { n?: number; r?: number; step?: number } = {}) {
  const half = o.half ?? 5.5, n = o.n ?? 4, step = o.step ?? 11; t = lay(t, name, { slope: 9, ...o, half }, 12).straight(n * step + 4);
  for (let i = 0; i < n; i++) t.hammer((n - i) * step, 0, o.r ?? 1.1, half - 0.8, (o.speed ?? 1.7) * (i % 2 ? -1 : 1), i * 1.1);
  return t;
}
/** Go back to a ribbon laid earlier (parts such as lap() lay several) to put things on it; `back` then counts from its end. */
export const on = (t: Turtle, name: string) => { const r = t.b.turtles.find((x) => x.name === name); if (!r) throw new Error(`no ribbon ${name}`); return r; };
/** Wide board with nothing at the sides and a wind that keeps changing its mind. */
export function gusts(t: Turtle, name: string, o: Opt & { n?: number; push?: number; each?: number; first?: -1 | 1 } = {}) {
  const half = o.half ?? 7.5, n = o.n ?? 4, each = o.each ?? 16, len = n * (each + 3) + 4; t = section(t, name, o.style ?? t.style).straight(12, { R: 40, left: half, right: half, railL: 0, railR: 0, bank: 0, slope: o.slope ?? 7 }, 12).straight(len);
  for (let i = 0; i < n; i++) t.wind(len - i * (each + 3), each, (o.first ?? 1) * (i % 2 ? -1 : 1) * (o.push ?? 4));
  return t;
}
/** Three booths side by side, each with its own barrier on its own clock. */
export function tolls(t: Turtle, name: string, o: Opt = {}) {
  const w = 5, half = 1.5 * w; t = lay(t, name, { slope: 8, ...o, half }, 14).straight(30);
  for (const x of [-w / 2, w / 2]) for (let k = 0; k < 5; k++) t.peg(18 - k * 1.5, x, 0.4, 1.3);
  for (let i = 0; i < 3; i++) t.swing(13, w / 2 - 0.35, (o.speed ?? 1.7) * [1, 1.25, 0.85][i], i * 2.1, (i - 1) * w);
  return t;
}
