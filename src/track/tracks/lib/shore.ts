/** Building blocks shared by pier, lighthouse, rockpool, siege and dungeon. */
import type { Turtle, Shape } from '../../builder.ts';
import { BOARD, section } from '../parts.ts';

export const wide = (half: number, rail = 1.4): Partial<Shape> => ({ ...BOARD, left: half, right: half, railL: rail, railR: rail });

/** A winding slide whose radius drifts from r0 to r1. deg > 0 turns right. */
export function spiral(t: Turtle, deg: number, r0: number, r1: number, to: Partial<Shape> = {}, chunk = 45): Turtle {
  const n = Math.max(1, Math.round(Math.abs(deg) / chunk));
  for (let i = 0; i < n; i++) t.turn(deg / n, r0 + ((r1 - r0) * (i + 0.5)) / n, i ? {} : to, { blend: n === 1 ? 0.2 : 0.001 });
  return t;
}

/** Shape of an open-edged bend: `lip` is how steep its outer edge gets (degrees from level), as in sweep(). side = way it turns. */
export function openBend(side: number, lip: number, o: { wide?: number; inner?: number; rail?: number; innerRail?: number } = {}): Partial<Shape> {
  const bank = lip * 0.42, w = o.wide ?? 4.4, inner = o.inner ?? 3, R = w / (((lip - bank) * Math.PI) / 180), rail = o.rail ?? 0, ir = o.innerRail ?? 1.1;
  return { R, bank: side * bank, left: side > 0 ? w : inner, right: side > 0 ? inner : w, railL: side > 0 ? rail : ir, railR: side > 0 ? ir : rail };
}

/**
 * A flight of stairs: every tread is its own ribbon `name1..n`, `rise` lower than the last. turn: degrees per step (a winding stair).
 * each(tread, i) dresses the treads.
 */
export function stairs(t: Turtle, name: string, n: number, o: { tread?: number; rise?: number; slope?: number; turn?: number; turnAt?: (i: number) => number; shape?: Partial<Shape>; shapeAt?: (i: number) => Partial<Shape>; style?: string; styles?: [string, string]; each?: (t: Turtle, i: number) => void } = {}): Turtle {
  const tread = o.tread ?? 7, rise = o.rise ?? 1.1, slope = o.slope ?? 3;
  for (let i = 1; i <= n; i++) {
    t = t.gap(0.1, rise, name + i, { slope, turn: 0, shape: { ...BOARD, ...o.shape, ...o.shapeAt?.(i) }, style: o.styles ? o.styles[i % 2] : o.style ?? 'main' });
    const turn = o.turnAt?.(i) ?? o.turn; if (turn) t.turn(turn, tread / ((Math.abs(turn) * Math.PI) / 180), {}, { blend: 0.001 }); else t.straight(tread);
    o.each?.(t, i);
  }
  return t;
}

/** Rows of round things over the last `len` metres of a board, alternating; put(back, x) places each one. */
export function scatter(len: number, rows: number, half: number, across: number, put: (back: number, x: number, k: number) => void) {
  let k = 0;
  for (let i = 0; i < rows; i++) { const n = across - (i % 2); for (let j = 0; j < n; j++) put(len - ((i + 0.5) * len) / rows, ((j - (n - 1) / 2) * 2 * half) / across, k++); }
}

/** The usual way to stop: a flat board of `len` metres that ends uphill. Finish line about 30 m in. */
export function runout(t: Turtle, name: string, half = 5, slope = 6): Turtle {
  return section(t, name).straight(30, { ...wide(half), slope }).straight(38, { slope: 1 }).straight(16, { slope: -4 });
}
