import type { Shape, Turtle } from '../../builder.ts';
import { section } from '../parts.ts';

const rad = Math.PI / 180;
/** A flat board `half` metres to each side, railed unless told otherwise. */
export const wide = (half: number, o: Partial<Shape> = {}): Partial<Shape> => ({ R: 60, left: half, right: half, railL: 1.2, railR: 1.2, bank: 0, ...o });
/** Closed tube. */
export const PIPE: Partial<Shape> = { R: 2, left: 7, right: 7, railL: 0, railR: 0, bank: 0 };
/** Half-pipe: steep sides, nothing to fall over. */
export const HALF: Partial<Shape> = { R: 6, left: 8, right: 8, railL: 0.5, railR: 0.5, bank: 0 };

/** Free flight from the end of t at speed v (same drag as the physics): [forward, down, angle below level in degrees] once `down` metres below the take-off. */
function fly(slope: number, v: number, down: number): [number, number, number] {
  let x = 0, y = 0, vx = v * Math.cos(slope * rad), vy = -v * Math.sin(slope * rad); const dt = 1 / 120;
  while (vy > 0 || y > -down) { vy -= 22 * dt; const m = 1 - 0.0045 * Math.hypot(vx, vy) * dt; vx *= m; vy *= m; x += vx * dt; y += vy * dt; }
  return [x, -y, Math.atan2(-vy, vx) / rad];
}
/**
 * Ski jump: leaves t as it is now and puts a landing hill under the flight. v: usual take-off speed, slow: the slowest that still lands (share of v).
 * down: how far the slow ones have dropped where the hill begins. The hill is a little less steep than the flight, so landings are soft; it eases out to `out`.
 */
export function skiJump(t: Turtle, name: string, o: { v: number; slow?: number; fast?: number; down: number; half?: number; hill?: number; out?: number; run?: number; style?: string; rail?: number; right?: number; R?: number; /** take-off angle if not the slope of t (off a trampoline) */ from?: number }): Turtle {
  const s = o.from ?? t.shape.slope, half = o.half ?? 8, [x0, y0] = fly(s, o.v * (o.slow ?? 0.75), o.down), hill = o.hill ?? Math.min(38, fly(s, o.v, o.down * 1.4)[2] - 12);
  let y1 = o.down; while (y1 < 400 && y1 - y0 < (fly(s, o.v * (o.fast ?? 1.15), y1)[0] - x0) * Math.tan(hill * rad)) y1 += 1;
  const len = (y1 - y0) / Math.sin(hill * rad) + 8;
  return t.gap(x0, y0, name, { right: o.right, slope: hill, style: o.style ?? 'alt', shape: { R: o.R ?? 22, left: half, right: half, railL: o.rail ?? 1.8, railR: o.rail ?? 1.8, bank: 0 } }).straight(len).straight(o.run ?? 40, { slope: o.out ?? 8 }, o.run ?? 40);
}
/** Vertical loop on its own ribbon, with a push at the foot and up the far side for those who come in slowly. */
export function loop(t: Turtle, name: string, radius: number, shift: number, o: { sh?: Partial<Shape>; push?: number; v?: number; run?: number; style?: string; slope?: number } = {}): Turtle {
  const sh = o.sh ?? { R: 3.4, left: 4, right: 4, railL: 0.4, railR: 0.4, bank: 0 }, v = o.v ?? Math.sqrt(110 * radius) * 1.12, push = o.push ?? 34, run = o.run ?? 22;
  t = section(t, name + 'Run', o.style).straight(run, { ...sh, slope: 0 }, run).pad(run - 6, run - 7, -3, 3, push, v);
  t = section(t, name, o.style ?? 'glass').loop(radius, shift).pad(2 * Math.PI * radius - 1, Math.PI * radius * 0.8, -4, 4, push, v * 0.94);
  return section(t, name + 'Out', o.style).straight(8, { slope: o.slope ?? 9 }, 8);
}
/** A field of pegs like a pachinko: rows across a board of half width `half`, every other row shifted. */
export function pegs(t: Turtle, from: number, rows: number, gap: number, half: number, step = 3, r = 0.4) {
  for (let i = 0; i < rows; i++) for (let x = i % 2 ? step / 2 : 0; x < half - 0.8; x += step) { t.peg(from - i * gap, x, r, 1.3); if (x > 0) t.peg(from - i * gap, -x, r, 1.3); }
  return t;
}
/** Bring a lane in over the top of `lead`: it ends `up` metres above a point `back` metres before lead's end (which must be straight there) and spills on to it. */
export function spill(lane: Turtle, lead: Turtle, back: number, up = 2.6, x = 0): void {
  const o = lead.offset(-back * Math.cos(lead.shape.slope * rad), x, -up - back * Math.sin(lead.shape.slope * rad)); lane.connect({ ...o, prog: lead.prog - back, shape: { ...lane.shape, bank: 0, slope: lead.shape.slope } });
}
export interface Line { name: string; style: string; shape: Partial<Shape> }
/**
 * Interchange: a platform `half` wide splits into three lines side by side. The outer two swing out and then swap sides, one over and one under the
 * middle one, and all three spill on to the next platform (returned, `half` wide). len/down: how far on and how far below that platform starts. swing: how far out they go.
 */
export function interchange(t: Turtle, lines: [Line, Line, Line], next: string, o: { half?: number; len?: number; down?: number; swing?: number; over?: -1 | 1; clear?: number; slope?: number }): { lanes: Turtle[]; hub: Turtle } {
  const half = o.half ?? 9, w = half / 3, len = o.len ?? 170, down = o.down ?? 28, swing = o.swing ?? 24, over = o.over ?? -1, clear = o.clear ?? 6.5, slope = o.slope ?? 8, H = (f: number) => (down * f) / len, s0 = t.shape.slope;
  t.peg(0.5, -w, 0.4, 1.6).peg(0.5, w, 0.4, 1.6);
  const deg = Math.atan(down / len) / rad;
  const lanes = [-1, 0, 1].map((k, i) => {
    const l = t.b.ribbon(lines[i].name, { ...t.offset(0, k * 2 * w, 0, { slope: s0, shape: { R: 60, bank: 0, left: w, right: w, railL: k < 0 ? 1.2 : 0, railR: k > 0 ? 1.2 : 0 } }), prog: t.prog }, lines[i].style).straight(8, { railL: 1.2, railR: 1.2 });
    const sh = { ...t.shape, ...lines[i].shape };
    if (k) {
      const lift = k === over ? -clear : clear, f1 = len * 0.24, f2 = len * 0.52, f3 = len * 0.8, P = (f: number) => t.prog + f * 1.1;
      l.connect({ ...t.offset(f1, k * swing, H(f1) + lift * 0.8, { slope: deg, shape: { ...sh, bank: k * -8 } }), prog: P(f1) });
      l.connect({ ...t.offset(f2, 0, H(f2) + lift, { turn: -k * 46, slope: deg, shape: sh }), prog: P(f2) });
      l.connect({ ...t.offset(f3, -k * swing, H(f3) + lift * 0.5, { slope: deg, shape: { ...sh, bank: k * 8 } }), prog: P(f3) });
      l.connect({ ...t.offset(len, -k * 2 * w, down, { slope, shape: sh }), prog: P(len) });
    } else { l.connect({ ...t.offset(len * 0.7, 0, H(len * 0.7), { slope: deg, shape: sh }), prog: t.prog + len * 0.77 }); l.connect({ ...t.offset(len, 0, down, { slope, shape: sh }), prog: t.prog + len * 1.1 }); }
    return l;
  });
  const hub = t.b.ribbon(next, { ...t.offset(len - 3, 0, down + 1.2 - 3 * Math.tan(slope * rad), { slope, shape: { R: 60, left: half, right: half, railL: 1.4, railR: 1.4, bank: 0 } }), prog: t.prog + len * 1.1 - 3 });
  return { lanes, hub };
}
