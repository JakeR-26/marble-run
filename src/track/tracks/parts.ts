import { Turtle } from '../builder.ts';
import type { Shape } from '../builder.ts';

const rad = Math.PI / 180;
export const BOARD = { R: 60, left: 5, right: 5, railL: 1.2, railR: 1.2, bank: 0 };
export const GUTTER = { R: 3, left: 4, right: 4, railL: 0, railR: 0, bank: 0 };

/** Carry on seamlessly as a new ribbon: sections get their own name, and landing on a different section reads as a shortcut. */
export const section = (t: Turtle, name: string, style?: string) => t.gap(0, 0, name, { style });

/**
 * A sweeping turn on its own ribbon with an open outer edge. `lip` is how steep the outer edge gets, in degrees from
 * level: a marble rides over it once atan(v^2 / (g * radius)) goes past that. Bigger lip = safer turn.
 */
export function sweep(t: Turtle, name: string, deg: number, radius: number, lip: number, o: { wide?: number; inner?: number; slope?: number; blend?: number; style?: string; rail?: number; lead?: number; tail?: number } = {}) {
  const side = Math.sign(deg), bank = lip * 0.42, wide = o.wide ?? 4.2, inner = o.inner ?? 3, R = wide / ((lip - bank) * rad), rail = o.rail ?? 0;
  const s: Partial<Shape> = { R, bank: side * bank, slope: o.slope ?? t.shape.slope, left: side > 0 ? wide : inner, right: side > 0 ? inner : wide, railL: side > 0 ? rail : 1.1, railR: side > 0 ? 1.1 : rail };
  const n = section(t, name, o.style).straight(o.lead ?? 12, s).turn(deg, radius, {}, { blend: o.blend ?? 0.22 });
  return o.tail === 0 ? n : n.straight(o.tail ?? 6);
}

/** A skinny S-shaped ledge, open on both sides: out by `deg`, back by twice that, and straight again. */
export function esses(t: Turtle, deg: number, radius: number, lip: number, slope: number, link = 14) {
  const bank = lip * 0.4 * Math.sign(deg), R = 3.2 / (lip * 0.6 * rad);
  return t.turn(deg, radius, { R, left: 3.2, right: 3.2, railL: 0, railR: 0, slope, bank }).straight(link, { bank: 0 }).turn(-2 * deg, radius, { bank: -bank }).straight(link, { bank: 0 }).turn(deg, radius, { bank }).straight(8, { bank: 0 });
}

/** Split a flat board (half width `half`) into two lanes side by side; steer each away, then `merge` them. Returns [left, right]. */
export function fork(t: Turtle, names: [string, string], half = 5, styles: [string, string] = ['main', 'alt']): [Turtle, Turtle] {
  const w = half / 2;
  t.peg(0.6, 0, 0.45, 1.5);
  return [-1, 1].map((k, i) => t.b.ribbon(names[i], { ...t.offset(0, k * w, 0, { shape: { left: w, right: w, railL: k < 0 ? 1.2 : 0, railR: k < 0 ? 0 : 1.2 } }), prog: t.prog }, styles[i])
    .straight(12, { railL: 1.2, railR: 1.2 })) as [Turtle, Turtle];
}
/** `lead` is on the `side` (-1 left, 1 right) of the merged board; the other lane curves in beside it. */
export function merge(lead: Turtle, other: Turtle, side: -1 | 1, name: string, half = 5) {
  const w = half / 2, sh = { R: 60, left: w, right: w, bank: 0 };
  lead.straight(14, { ...sh, railL: side < 0 ? 1.2 : 0, railR: side < 0 ? 0 : 1.2 });
  other.straight(6, { R: 5, left: w, right: w, bank: 0, railL: side < 0 ? 0 : 1, railR: side < 0 ? 1 : 0 }); // lay the lane flat before it comes alongside
  const to = lead.offset(0, -side * half, 0), ahead = (to.p[0] - other.p[0]) * Math.sin(to.yaw) + (to.p[2] - other.p[2]) * Math.cos(to.yaw);
  if (ahead < 14) throw new Error(`${other.name}: overshoots the merge into ${name} (${ahead.toFixed(0)} m to go)`);
  other.connect({ ...lead.offset(0, -side * half, 0, { shape: { ...sh, railL: side < 0 ? 0 : 1.2, railR: side < 0 ? 1.2 : 0 } }), prog: lead.prog });
  return lead.b.ribbon(name, { ...lead.offset(0, -side * w, 0, { shape: { ...BOARD, left: half, right: half } }), prog: lead.prog });
}

/**
 * A full turn and a bit, built so that the way out runs right under the start of it. The first 110 degrees have an open
 * outer edge: go over it EARLY and you land on the exit straight below, a whole lap ahead; go over it late and you miss.
 * Uses ribbons `name` (open), `name`+'Under' (railed) and `name`+'Exit' (the wide landing strip, `out` metres long).
 */
export function lap(t: Turtle, name: string, side: -1 | 1, radius: number, lip: number, o: { slope?: number; exit?: number; out?: number; lead?: number; style?: string; round?: number } = {}) {
  const slope = o.slope ?? 8, wide = side > 0 ? 'left' : 'right';
  t = sweep(t, name, side * 110, radius, lip, { slope, tail: 0, blend: 0.05, lead: o.lead, style: o.style });
  t = section(t, name + 'Under').turn(side * (o.round ?? 282), radius, { [wide === 'left' ? 'railL' : 'railR']: 1.4, slope, [wide]: 5 }, { blend: 0.05 });
  return section(t, name + 'Exit', 'alt').straight(o.out ?? 50, { R: 12, left: 10, right: 10, railL: 1.4, railR: 1.4, bank: 0, slope: o.exit ?? slope + 1 }, 10);
}

/**
 * A cannon and the strip that catches the shot. It fires each marble the moment it rolls in.
 * fwd / up: muzzle speeds along and away from the floor. down: how far below the muzzle they land. Returns the landing strip (`len` metres, ends flat-ish and railed).
 */
export function cannonShot(t: Turtle, name: string, o: { fwd?: number; up?: number; down?: number; slope?: number; len?: number; half?: number; style?: string } = {}): Turtle {
  const fwd = o.fwd ?? 24, up = o.up ?? 14, down = o.down ?? 12, slope = o.slope ?? 12, half = o.half ?? 9, len = o.len ?? 46;
  t.straight(16, { R: 40, left: 5, right: 5, bank: 0, slope: 0, railL: 1.6, railR: 1.6 }).cannon(6, 6, -9, 9, fwd, up);
  let x = -3, y = 0, vx = fwd, vy = up; const dt = 1 / 120; while (vy > 0 || y > -down) { vy -= 22 * dt; const m = 1 - 0.0045 * Math.hypot(vx, vy) * dt; vx *= m; vy *= m; x += vx * dt; y += vy * dt; }
  const before = 14; return t.gap(x - before, down - before * Math.tan(slope * rad), name, { slope, style: o.style ?? 'alt', shape: { R: 14, left: half, right: half, railL: 2, railR: 2, bank: 0 } }).straight(len);
}
