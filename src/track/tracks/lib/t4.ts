import type { Turtle } from '../../builder.ts';

/** Repeatable 0..1 noise, so scattered trees and rocks are the same for everybody. */
export const noise = (a: number, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

/** Scatter posts over the last `back` metres of a wide board: a row every `gap` metres for `len` metres, `per` to a row, never two in line. */
export function forest(t: Turtle, back: number, len: number, half: number, gap: number, per: number, seed = 1, r = 0.5, h = 2.2) {
  for (let i = 0, d = 0; d <= len; i++, d += gap) for (let k = 0; k < per; k++) {
    const cell = (2 * half) / per, x = -half + cell * (k + 0.5) + (i % 2 ? 0.25 : -0.25) * cell + (noise(seed + i, k) - 0.5) * cell * 0.35;
    t.peg(back - d - (noise(seed + k, i) - 0.5) * gap * 0.5, x, r * (0.8 + 0.5 * noise(i, k + seed)), h);
  }
  return t;
}
/** Slalom poles: pairs that leave a gap `open` wide, alternately left and right of the middle. */
export function slalom(t: Turtle, back: number, count: number, gap: number, off: number, open = 3.2) {
  for (let i = 0; i < count; i++) { const c = i % 2 ? off : -off; t.peg(back - i * gap, c - open / 2, 0.25, 1.8).peg(back - i * gap, c + open / 2, 0.25, 1.8); }
  return t;
}
/** Two lanes of conveyor side by side: `paysLeft` = the left one is the fast one. */
export function belts(t: Turtle, back: number, len: number, half: number, fast: number, slow: number, paysLeft: boolean) {
  return t.belt(back, len, -half, -0.4, paysLeft ? fast : slow).belt(back, len, 0.4, half, paysLeft ? slow : fast);
}
/** A flight of short drops: each tread is its own little ribbon. Returns the last one. */
export function stairs(t: Turtle, name: string, count: number, tread: number, drop: number, o: { slope?: number; gap?: number; style?: string } = {}) {
  for (let i = 0; i < count; i++) t = t.gap(o.gap ?? 2.5, drop, `${name}${i + 1}`, { style: o.style }).straight(tread, { slope: o.slope ?? 5 });
  return t;
}
/** Like cannonShot() in parts.ts, but the bay is a flat board, so a crowded shot goes straight instead of fanning out. */
export function volley(t: Turtle, name: string, o: { fwd: number; up: number; down: number; slope: number; len: number; half: number; style?: string }): Turtle {
  t.straight(16, { R: 40, left: 5, right: 5, bank: 0, slope: 0, railL: 2, railR: 2 }).cannon(6, 6, -9, 9, o.fwd, o.up);
  let x = -3, y = 0, vx = o.fwd, vy = o.up; const dt = 1 / 120;
  while (vy > 0 || y > -o.down) { vy -= 22 * dt; const m = 1 - 0.0045 * Math.hypot(vx, vy) * dt; vx *= m; vy *= m; x += vx * dt; y += vy * dt; }
  return t.gap(x - 14, o.down - 14 * Math.tan((o.slope * Math.PI) / 180), name, { slope: o.slope, style: o.style, shape: { R: 24, left: o.half, right: o.half, railL: 2, railR: 2, bank: 0 } }).straight(o.len);
}
