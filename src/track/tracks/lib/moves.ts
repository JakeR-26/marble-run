import type { Shape, Turtle } from '../../builder.ts';
import { BOARD, section } from '../parts.ts';

const rad = Math.PI / 180;
/** Moments that ask for a hop or a dash without ever needing one: whoever does neither gets through as well, only lower down or a little later. */

/** Lanes side by side with nothing but a kerb between them, low enough to hop or dash over. They end together above one wide board. */
export function lanes(t: Turtle, name: string, n: number, len: number, o: { w?: number; kerb?: number; slope?: number; styles?: string[] } = {}, dress?: (lane: Turtle, i: number) => void): Turtle {
  const w = o.w ?? 3.2, slope = o.slope ?? 9, kerb = o.kerb ?? 0.3, styles = o.styles ?? ['main', 'alt', 'metal'];
  t = section(t, name).straight(20, { ...BOARD, left: n * w, right: n * w, slope, railL: 1.4, railR: 1.4 }, 16); let last = t;
  for (let i = 0; i < n; i++) {
    const x = (2 * i - n + 1) * w; if (i) t.peg(0.8, x - w, 0.3, 1);
    last = t.b.ribbon(`${name}_${i}`, { ...t.offset(0.05, x, 0.05, { shape: { ...BOARD, left: w, right: w, railL: i ? 0 : 1.4, railR: i < n - 1 ? kerb : 1.4 } }), prog: t.prog }, styles[i % styles.length]).straight(len); dress?.(last, i);
  }
  for (const l of t.b.turtles.slice(-n)) l.ended = true; t.ended = true;
  return last.b.ribbon(name + '_hub', last.offset(1, -(n - 1) * w, 0.9, { slope, shape: { ...BOARD, left: n * w + 0.6, right: n * w + 0.6, railL: 1.4, railR: 1.4 } }), 'main').straight(18);
}

interface Decks { half?: number; under?: number; down?: number; slope?: number; style?: string; low?: string; rail?: number }
/** The deck that catches whoever leaves the one above; it runs on past the end of it, so that everybody ends up here. */
const catcher = (t: Turtle, name: string, len: number, slope: number, o: Decks) => { const half = o.under ?? 11; return t.b.ribbon(name, { ...t.offset(2, 0, o.down ?? 6.5, { slope, shape: { ...BOARD, left: half, right: half, railL: 3.2, railR: 3.2 } }), prog: t.prog + 2 }, o.low ?? 'alt').straight(len + 30); };
/** A deck with no sides at all, for shoving people off, over a wide one that catches them. */
export function ring(t: Turtle, name: string, len: number, o: Decks = {}, dress?: (up: Turtle, low: Turtle) => void): Turtle {
  const half = o.half ?? 5, slope = o.slope ?? 7, up = section(t, name, o.style ?? 'metal').straight(14, { ...BOARD, left: half, right: half, slope, railL: 1.2, railR: 1.2 }, 12).straight(6, { railL: o.rail ?? 0, railR: o.rail ?? 0 }, 6);
  const low = catcher(up, name + 'Under', len, slope + 0.6, o); up.straight(len); dress?.(up, low); up.ended = true; return low;
}
/** Holes in the floor that never shut, now on one side and now on the other, over a lower deck. */
export function holes(t: Turtle, name: string, n: number, o: Decks & { step?: number; long?: number; share?: number } = {}, dress?: (up: Turtle, low: Turtle) => void): Turtle {
  const half = o.half ?? 6.5, step = o.step ?? 17, len = n * step + 6, w = 2 * half * (o.share ?? 0.55);
  return ring(t, name, len, { rail: 1.2, under: half + 1.5, ...o, half }, (up, low) => { for (let i = 0; i < n; i++) up.trap(len - 5 - i * step, o.long ?? 7, i % 2 ? half - w : -half, i % 2 ? half : w - half, 1e7, 0.7); dress?.(up, low); });
}
/** Stepping stones, one to the left and one to the right, over a lower deck. */
export function stones(t: Turtle, name: string, n: number, o: Decks & { len?: number; gap?: number; step?: number; side?: number } = {}, dress?: (stone: Turtle, i: number, low: Turtle) => void): Turtle {
  const half = o.half ?? 3.6, slope = o.slope ?? 7, len = o.len ?? 13, gap = o.gap ?? 2.6, step = o.step ?? 0.8, side = o.side ?? 1.7, shape = { ...BOARD, left: half, right: half, railL: o.rail ?? 0, railR: o.rail ?? 0 };
  let up = section(t, name).straight(16, { ...BOARD, left: half + 1, right: half + 1, slope }, 14);
  const low = catcher(up, name + 'Under', n * (len + gap), Math.atan((len * Math.sin(slope * rad) + step) / (len * Math.cos(slope * rad) + gap)) / rad + 0.3, o);
  for (let i = 0; i < n; i++) { up = up.gap(gap, step, `${name}_${i}`, { right: (i % 2 ? 2 : -2) * side * (i ? 1 : 0.5), slope, shape, style: o.style ?? (i % 2 ? 'main' : 'metal') }).straight(len); dress?.(up, i, low); }
  up.ended = true; return low;
}
/** A winding stair: short treads that each turn a bit further, with a low wall on the inside. */
export function winding(t: Turtle, name: string, side: -1 | 1, n: number, radius: number, o: { each?: number; down?: number; half?: number; slope?: number; style?: string; inner?: number } = {}, dress?: (t: Turtle, i: number) => void): Turtle {
  const half = o.half ?? 5.5, inner = o.inner ?? 0.5, sh: Partial<Shape> = { R: 20, left: half, right: half, bank: side * 24, slope: o.slope ?? 5, railL: side > 0 ? 2.2 : inner, railR: side > 0 ? inner : 2.2 };
  t = section(t, name).straight(14, { ...sh, bank: side * 8 }, 14);
  for (let i = 0; i < n; i++) { t = t.gap(1.2, o.down ?? 1.4, `${name}_${i}`, { shape: { ...sh, [side > 0 ? 'left' : 'right']: half + 1.5, [side > 0 ? 'railL' : 'railR']: i < 3 ? 2.8 : 2.2 }, slope: sh.slope, style: i % 2 ? 'main' : o.style ?? 'alt' }).turn(side * (o.each ?? 40) * (i ? 1 : 0.6), radius * (i ? 1 : 1.5), {}, { blend: 0.02 }); dress?.(t, i); }
  return section(t, name + 'Out').straight(16, { ...BOARD, left: half, right: half, slope: 9 }, 16);
}
/** Low hurdles over two thirds of the road, slanting across it from one side and then the other: hop them or be led round. */
export function hurdles(t: Turtle, name: string, n: number, o: { half?: number; step?: number; slope?: number; h?: number; style?: string } = {}): Turtle {
  const half = o.half ?? 6.5, step = o.step ?? 13; t = section(t, name, o.style).straight(14, { ...BOARD, left: half, right: half, slope: o.slope ?? 11, railL: 2.4, railR: 2.4 }, 12).straight(n * step + 4);
  for (let i = 0; i < n; i++) for (let x = 0.4; x < half * 1.15; x += 0.8) t.peg((n - i) * step - x * 0.8, (i % 2 ? 1 : -1) * (half - x), 0.45, o.h ?? 0.4);
  return t;
}
/** Sharp corners to and fro, with a wall outside and only a kerb inside. */
export function zigzag(t: Turtle, name: string, side: -1 | 1, n: number, o: { deg?: number; radius?: number; leg?: number; half?: number; slope?: number; kerb?: number; style?: string } = {}, dress?: (t: Turtle, i: number) => void): Turtle {
  const half = o.half ?? 5.5, kerb = o.kerb ?? 0.35, slope = o.slope ?? 10;
  for (let i = 0; i < n; i++) { const k = (i % 2 ? -side : side) * (i === 0 || i === n - 1 ? 0.5 : 1), r = k > 0;
    t = section(t, `${name}_${i}`, i % 2 ? 'main' : o.style ?? 'alt').turn(k * (o.deg ?? 96), o.radius ?? 13, { R: 14, left: half, right: half, bank: Math.sign(k) * 18, slope, railL: r ? 1.8 : kerb, railR: r ? kerb : 1.8 }, { blend: 0.2, ease: 12 }).straight(o.leg ?? 24, { bank: 0 }, 14); dress?.(t, i); }
  return t;
}
