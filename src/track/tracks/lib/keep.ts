/** Castle pieces for siege and dungeon. */
import type { Turtle } from '../../builder.ts';

let nth = 0;
/**
 * A battlemented curtain wall standing across the way, `fwd` metres past the end of `t`: something to be fired over, or to have a gate in.
 * top: height of the battlements above the end of `t` (minus = below). from..to: where it runs, metres right of the centre line.
 */
export function wall(t: Turtle, fwd: number, top: number, from: number, to: number, tall = 14, style = 'metal') {
  // a sliver of floor with very tall rails: marbles bounce off rails; progress stays 0 so that nobody is ever put back on one
  const w = t.b.ribbon('wall' + ++nth, { ...t.offset(fwd, from, tall - top, { turn: 90, slope: 0, shape: { R: 400, left: 0.15, right: 0.15, railL: tall, railR: tall, bank: 0 } }), prog: 0 }, style); w.progScale = 0;
  const n = Math.max(3, Math.round((to - from) / 5) | 1), step = (to - from) / n;
  for (let i = 0; i < n; i++) { const h = i % 2 ? tall - 1.6 : tall; w.straight(0.02, { railL: h, railR: h }, 0.01).straight(step - 0.02); }
  return w;
}

/** A portcullis with a stretch of wall either side of it, `back` metres before the end of the board. */
export function portcullis(t: Turtle, half: number, speed: number, phase = 0, tall = 8, span = 16, clear = 0.8) {
  t.swing(4, half, speed, phase);
  const e = half + clear; wall(t, -4, tall - 1, -e - span, -e, tall + 2); wall(t, -4, tall - 1, e, e + span, tall + 2);
  return t;
}
/**
 * A catapult: like cannonShot() in parts.ts, but the bay is flat, so nobody is thrown sideways, and curtain walls stand under the flight.
 * walls: metres past the muzzle. Each is as tall as the shot allows with `clear` metres to spare.
 */
export function volley(t: Turtle, name: string, o: { fwd: number; up: number; down: number; half?: number; len?: number; slope?: number; walls?: number[]; clear?: number; style?: string; span?: number }): Turtle {
  t.straight(17, { R: 50, left: 4.6, right: 4.6, bank: 0, slope: 0, railL: 2, railR: 2 }).cannon(7, 7, -9, 9, o.fwd, o.up);
  const at = (stop: (x: number, y: number, vy: number) => boolean) => { let x = -3, y = 0, vx = o.fwd, vy = o.up; const dt = 1 / 120; while (!stop(x, y, vy)) { vy -= 22 * dt; const m = 1 - 0.0045 * Math.hypot(vx, vy) * dt; vx *= m; vy *= m; x += vx * dt; y += vy * dt; } return [x, y]; };
  for (const d of o.walls ?? []) wall(t, d, at((x) => x >= d + 1)[1] - (o.clear ?? 3.4), -(o.span ?? 34), o.span ?? 34, 26 + d * 0.3);
  const x = at((_, y, vy) => vy < 0 && y < -o.down)[0], slope = o.slope ?? 12, half = o.half ?? 9;
  return t.gap(x - 14, o.down - 14 * Math.tan((slope * Math.PI) / 180), name, { slope, style: o.style ?? 'alt', shape: { R: 14, left: half, right: half, railL: 2, railR: 2, bank: 0 } }).straight(o.len ?? 46);
}
export const resetWalls = () => { nth = 0; };
