import type { Turtle } from '../../builder.ts';
import type { Pose, Shape } from '../../builder.ts';
import { section } from '../parts.ts';

/** A nearly flat board, `half` metres to each side. */
export const flat = (half: number, slope: number, rail = 1.3): Partial<Shape> => ({ R: Math.max(60, half * 9), left: half, right: half, railL: rail, railR: rail, bank: 0, slope });
/** A round-bottomed half-pipe: r = radius, up = arc length to each edge. */
export const pipe = (r: number, up: number, slope: number, rail = 0): Partial<Shape> => ({ R: r, left: up, right: up, railL: rail, railR: rail, bank: 0, slope });

/**
 * A spiral whose radius goes smoothly from r0 to r1 over `turns` turns (side 1 = right). The outer wall is high, the inner edge low.
 * Inwards it reads as a funnel, outwards as the same funnel upside down.
 */
export function funnel(t: Turtle, side: -1 | 1, r0: number, r1: number, turns: number, o: { slope: number; slope1?: number; R?: number; wall?: number; inner?: number; bank?: number; rail?: number; innerRail?: number; /** ease into and out of the bend over two steps */ lead?: boolean | 'in' | 'out'; planet?: [size: number, down: number]; /** outer wall this low during step n */ dip?: [step: number, wall: number] }) {
  const steps = Math.max(4, Math.round(turns * 12)), wall = o.wall ?? 8, inner = o.inner ?? 4, s1 = o.slope1 ?? o.slope;
  for (let i = 0; i < steps; i++) {
    const f = (i + 0.5) / steps, sl = o.slope + (s1 - o.slope) * f;
    t.turn((side * turns * 360) / steps, (r0 + (r1 - r0) * f) * (o.lead && o.lead !== 'out' && i < 2 ? 2.2 - 0.6 * i : o.lead && o.lead !== 'in' && i > steps - 3 ? 1.6 + 0.6 * (i - steps + 2) : 1), { R: o.R ?? 7, [side > 0 ? 'left' : 'right']: o.dip && o.dip[0] === i ? o.dip[1] : wall, [side > 0 ? 'right' : 'left']: inner, [side > 0 ? 'railL' : 'railR']: o.rail ?? 0, [side > 0 ? 'railR' : 'railL']: o.innerRail ?? 0, bank: side * (o.bank ?? 20), slope: sl }, { blend: 0.001, ease: i ? undefined : 16 });
    if (o.planet && i === 1) planet(t, side, r0, o.planet[0], o.planet[1]);
  }
  return t;
}

/** Flight of `n` steps: flat treads of `len` metres, each `drop` below the last. Every tread is its own ribbon. */
export function stairs(t: Turtle, name: string, n: number, len: number, drop: number, shape: Partial<Shape>, o: { gap?: number; each?: (t: Turtle, i: number) => void } = {}) {
  for (let i = 0; i < n; i++) { t = t.gap(o.gap ?? 1.2, drop, name + (i + 1), { slope: shape.slope ?? 2, shape }).straight(len); o.each?.(t, i); }
  return t;
}

/** Rows of pegs over the last `len` metres, staggered. */
export function pegs(t: Turtle, len: number, rows: number, half: number, gap: number, r = 0.4, h = 1.4) {
  for (let i = 0; i < rows; i++) for (let x = -half + (i % 2 ? gap / 2 : 0); x <= half + 0.01; x += gap) t.peg(len - (len / rows) * (i + 0.5), x, r, h);
  return t;
}
export { section };

/** Bring two lanes in side by side and carry on as one board. `at` = where the board begins (its centre). lanes: [left, right], both end railed on the outside only. */
export function join(lanes: [Turtle, Turtle], at: Pose, name: string, half = 5, style = 'main'): Turtle {
  const w = half / 2, prog = Math.max(at.prog, ...lanes.map((l) => l.prog + Math.hypot(at.p[0] - l.p[0], at.p[1] - l.p[1], at.p[2] - l.p[2])));
  lanes.forEach((l, i) => {
    const k = i ? 1 : -1, cy = Math.cos(at.yaw), sy = Math.sin(at.yaw);
    l.connect({ p: [at.p[0] - cy * k * w, at.p[1], at.p[2] + sy * k * w], yaw: at.yaw, slope: at.slope, prog, shape: { R: 60, left: w, right: w, railL: k < 0 ? 1.2 : 0, railR: k < 0 ? 0 : 1.2, bank: 0, slope: at.slope } });
  });
  return lanes[0].b.ribbon(name, { ...at, prog, shape: { ...flat(half, at.slope), R: 60 } as Shape }, style);
}
/** Midway between two turtles, moved on by `fwd` along `yaw` and down by `down`. */
export function between(a: Turtle, b: Turtle, yaw: number, fwd: number, down: number, slope: number): Pose {
  return { p: [(a.p[0] + b.p[0]) / 2 + Math.sin(yaw) * fwd, (a.p[1] + b.p[1]) / 2 - down, (a.p[2] + b.p[2]) / 2 + Math.cos(yaw) * fwd], yaw, slope, prog: 0, shape: { ...a.shape, slope } };
}
/** Tall posts just outside both rails, for show: teeth, spines, pillars. */
export function posts(t: Turtle, len: number, n: number, x: number, r: number, h: (f: number) => number) {
  for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; for (const k of [-1, 1]) t.peg(len * (1 - f), k * x, r, h(f)); }
  return t;
}

/**
 * cannonShot() from parts.ts with a flat-bottomed barrel, so that marbles waiting at the sides are not thrown across the others and off the
 * landing strip. half0 = half width of the barrel. The strip is `len` metres long and starts `before` metres short of where the shot comes down.
 */
export function mortar(t: Turtle, name: string, o: { fwd: number; up: number; down: number; slope?: number; len?: number; half?: number; half0?: number; before?: number; style?: string; right?: number; turn?: number }): Turtle {
  const h0 = o.half0 ?? 4.5, half = o.half ?? 9, slope = o.slope ?? 12, before = o.before ?? 7, dt = 1 / 120;
  t.straight(16, { R: 28, left: h0, right: h0, bank: 0, slope: 0, railL: 2, railR: 2 }).cannon(6, 6, -9, 9, o.fwd, o.up);
  let x = -3, y = 0, vx = o.fwd, vy = o.up; while (vy > 0 || y > -o.down) { vy -= 22 * dt; const m = 1 - 0.0045 * Math.hypot(vx, vy) * dt; vx *= m; vy *= m; x += vx * dt; y += vy * dt; }
  return t.gap(x - before, o.down - before * Math.tan((slope * Math.PI) / 180), name, { slope, right: o.right, turn: o.turn, style: o.style ?? 'alt', shape: { R: 20, left: half, right: half, railL: 2.2, railR: 2.2, bank: 0 } }).straight(o.len ?? 46);
}

/** A planet to swing round: a huge round thing in the middle of the bend that is about to start. dir 1 = the bend goes right. */
export function planet(t: Turtle, dir: -1 | 1, radius: number, size: number, down: number) {
  const p = t.offset(0, dir * radius, down + size * 0.8).p;
  t.b.obstacles.push({ kind: 'bumper', pos: p, up: [0, 1, 0], right: [1, 0, 0], fwd: [0, 0, 1], r: size, h: size * 1.6, len: 0, speed: 0, phase: 0 });
}
/** The throw: a boosted ramp that kicks up a little, and a wide catcher on the other side. */
export function sling(t: Turtle, name: string, o: { gap: number; down: number; half?: number; kick?: number; boost?: number; slope?: number; len?: number; run?: number; style?: string; turn?: number }): Turtle {
  t.straight(o.run ?? 24, { R: 9, left: 7, right: 7, bank: 0, slope: 6, railL: 1.4, railR: 1.4 }).straight(9, { slope: -(o.kick ?? 9), R: 16 }).pad(14, 14, -7, 7, 50, o.boost ?? 26);
  const half = o.half ?? 9, slope = o.slope ?? 16;
  return t.gap(o.gap, o.down, name, { slope, turn: o.turn, style: o.style, shape: { R: 14, left: half, right: half, railL: 1.6, railR: 1.6, bank: 0 } }).straight(o.len ?? 26, { slope: Math.min(slope, 9) });
}
