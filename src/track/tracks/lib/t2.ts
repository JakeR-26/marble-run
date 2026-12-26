import type { Turtle } from '../../builder.ts';
import type { Shape } from '../../builder.ts';
import { BOARD, section } from '../parts.ts';

/** Closed tube of radius r. */
export const pipe = (r = 2.4): Partial<Shape> => ({ R: r, left: r * 3.2, right: r * 3.2, railL: 0, railR: 0, bank: 0 });
/** Railed board of half width w. */
export const flat = (w = 7, slope = 8, rail = 1.3): Partial<Shape> => ({ ...BOARD, R: 90, left: w, right: w, railL: rail, railR: rail, slope });
/** Broad half-pipe. */
export const trough = (R = 7, w = 8, slope = 8): Partial<Shape> => ({ R, left: w, right: w, railL: 0.6, railR: 0.6, bank: 0, slope });

/** A staircase of `n` short treads: hop, hop, hop. Returns the last tread. */
export function stairs(t: Turtle, name: string, n: number, o: { tread?: number; drop?: number; gap?: number; half?: number; slope?: number; style?: string; styles?: [string, string]; rail?: number } = {}): Turtle {
  for (let i = 0; i < n; i++) t = t.gap(o.gap ?? 2, o.drop ?? 1.6, name + (i + 1), { slope: o.slope ?? 5, style: o.styles ? o.styles[i % 2] : o.style, shape: flat(o.half ?? 6, o.slope ?? 5, o.rail ?? 1.3) }).straight(o.tread ?? 9);
  return t;
}

/** Rows of pistons that ripple like piano keys. Lay it over the last `n * step` metres. */
export function piano(t: Turtle, rows: number, cols: number, o: { step?: number; pitch?: number; back?: number; speed?: number; r?: number; h?: number } = {}): Turtle {
  const step = o.step ?? 7, pitch = o.pitch ?? 3, back = o.back ?? 4;
  for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) t.piston(back + (rows - 1 - i) * step, (k - (cols - 1) / 2) * pitch + (i % 2 ? pitch / 4 : -pitch / 4), o.r ?? 0.9, o.h ?? 1.3, o.speed ?? 2, i * 0.9 + k * 1.3);
  return t;
}

/** Spiral whose radius goes from r0 to r1 over `deg` (sign = direction), in quarter turns. Banked and walled on the outside. */
export function vortex(t: Turtle, name: string, deg: number, r0: number, r1: number, shape: Partial<Shape>, style?: string): Turtle {
  t = section(t, name, style); const n = Math.max(1, Math.round(Math.abs(deg) / 90)), side = Math.sign(deg);
  for (let i = 0; i < n; i++) t.turn(deg / n, r0 + ((r1 - r0) * i) / Math.max(1, n - 1), i ? {} : { ...shape, bank: side * Math.abs(shape.bank ?? 0) }, { blend: i === 0 || i === n - 1 ? 0.15 : 0.02, ease: 14 });
  return t;
}
/** Belts side by side: strips of equal width from left to right with the given speeds (0 = plain floor). Covers the last `len` metres + `back`. */
export function belts(t: Turtle, back: number, len: number, half: number, speeds: number[], grip = 12): Turtle {
  const w = (2 * half) / speeds.length; speeds.forEach((v, i) => { if (v) t.belt(back, len, -half + i * w, -half + (i + 1) * w, v, grip); }); return t;
}
/**
 * Timed cannon like cannonShot() in parts.ts, but broad and flat: marbles stop where a cannon patch begins, so three barrels side by
 * side (the middle one set further on) hold a whole pack, and nobody near the side is fired off at an angle. Returns the landing strip.
 */
export function volley(t: Turtle, name: string, o: { fwd?: number; up?: number; down?: number; slope?: number; len?: number; half?: number; style?: string; bay?: number } = {}): Turtle {
  const fwd = o.fwd ?? 26, up = o.up ?? 15, down = o.down ?? 12, slope = o.slope ?? 13, half = o.half ?? 10, bay = o.bay ?? 6, w = bay / 1.5;
  t.straight(22, { R: 80, left: bay, right: bay, bank: 0, slope: 0, railL: 1.8, railR: 1.8 });
  for (const k of [-1, 0, 1]) t.cannon(k ? 9 : 6, k ? 9 : 6, k * w - w / 2, k * w + w / 2, fwd, up);
  let x = -6, y = 0, vx = fwd, vy = up; const dt = 1 / 120; while (vy > 0 || y > -down) { vy -= 22 * dt; const m = 1 - 0.0045 * Math.hypot(vx, vy) * dt; vx *= m; vy *= m; x += vx * dt; y += vy * dt; }
  const before = 16; return t.gap(x - before, down - before * Math.tan((slope * Math.PI) / 180), name, { slope, style: o.style ?? 'alt', shape: { R: 16, left: half + 1, right: half + 1, railL: 2, railR: 2, bank: 0 } }).straight(o.len ?? 48);
}
