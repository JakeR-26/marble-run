import type { Shape, Turtle } from '../../builder.ts';

const rad = Math.PI / 180;
/** Where Turtle.turn(deg, 1, {}, { blend }) ends up on the flat, for a unit radius: [forward, right]. */
export function reach(deg: number, blend = 0.2): [number, number] {
  let x = 0, z = 0, h = 0; const n = 2000, L = (Math.abs(deg) * rad) / (1 - blend), ds = L / n, sg = Math.sign(deg);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, k = Math.min(1, t / blend, (1 - t) / blend); h += (k * ds) / 2; x += Math.sin(h) * ds; z += Math.cos(h) * ds; h += (k * ds) / 2; }
  return [z, sg * x];
}
/**
 * Turn aside by 90 degrees and come right round the other way: ends lined up with the start, running back underneath it, about 2 radii further on.
 * side: which way it swings out first (-1 left, 1 right).
 */
export function comeback(t: Turtle, side: -1 | 1, radius: number, out: Partial<Shape>, round: Partial<Shape>, ease = 20, blend = 0.08) {
  const r2 = (-radius * Math.abs(reach(90, blend)[1])) / reach(270, blend)[0];
  return t.turn(side * 90, radius, out, { blend }).turn(-side * 270, r2, round, { ease, blend });
}

export interface BowlOpts { rim: number; hole: number; depth: number; /** race metres credited from rim to hole */ prog: number; /** compass turn (degrees, + right) from the end of the road to the way out */ exit: number; below?: number; /** wedges, painted in turn */ styles?: string[]; wedges?: number; /** m/s2 of push round the bowl over the top part of it */ swirl?: number }
/**
 * A real funnel: wide at the top, narrow at the bottom, round one upright axis. Built from wedges, each a ribbon that runs straight down the wall.
 * `t` is the road that runs round inside the rim and simply stops: side = which way it curves (1 right), radius = how far from the axis.
 * Bank the end of the road about 50 degrees towards the axis and it rolls straight on to the wall; the rim is `below` metres under the end of the road.
 * Returns the throat: a closed pipe hanging from the hole, pointing straight down.
 */
export function bowl(t: Turtle, name: string, side: -1 | 1, radius: number, o: BowlOpts): Turtle {
  const c = t.offset(0, side * radius, 0).p, out = t.yaw - o.exit * rad, R0 = o.rim, y0 = c[1] - (o.below ?? -0.3), n = Math.round(o.depth / 0.5), W = o.wedges ?? 8, prog = t.prog + 4;
  const w: number[] = []; let sum = 0; for (let i = 0; i < n; i++) { const k = 0.75 + 0.6 * Math.sin(Math.PI * Math.pow((i + 0.5) / n, 0.8)); w.push(k); sum += k; } // steep at the rim, flattest two thirds of the way in, steep again at the hole
  t.ended = true;
  for (let q = 0; q < W; q++) {
    const yaw = out + (2 * Math.PI * (q + 0.5)) / W, sy = Math.sin(yaw), cy = Math.cos(yaw), ring = (R: number): Shape => ({ R, left: (Math.PI * R) / W, right: (Math.PI * R) / W, railL: 0, railR: 0, bank: 0, slope: 90 });
    const b = t.b.ribbon(name + (q || ''), { p: [c[0] - sy * R0, y0, c[2] - cy * R0], yaw, slope: 90, prog, shape: ring(R0) }, (o.styles ?? ['main', 'alt'])[q % (o.styles?.length ?? 2)]), raw = b as unknown as { emit(yaw: number, slope: number, s: Shape): void; s: number };
    let R = R0; for (let i = 0; i < n; i++) { R -= ((R0 - o.hole) * w[i]) / sum; raw.s += o.depth / n; b.prog += o.prog / n; b.p = [c[0] - sy * R, y0 - ((i + 1) * o.depth) / n, c[2] - cy * R]; raw.emit(yaw, Math.PI / 2, ring(R)); }
    if (o.swirl) b.wind(o.depth * 0.8, o.depth * 0.3, side * o.swirl); b.ended = true;
  }
  const h = o.hole;
  return t.b.ribbon(name + 'Throat', { p: [c[0] - Math.sin(out) * h, y0 - o.depth, c[2] - Math.cos(out) * h], yaw: out, slope: 90, prog: prog + o.prog, shape: { R: h, left: Math.PI * h, right: Math.PI * h, railL: 0, railR: 0, bank: 0, slope: 90 } }, 'glass');
}
