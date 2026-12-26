import type { MeshChunk, Track, Vec3 } from '../../types.ts';
import { Geo, splitChunks } from '../meshkit.ts';
import type { Kit } from '../meshkit.ts';
import type { RGB } from '../themes.ts';
import type { Space } from '../scenery.ts';

/** Shared by the worlds with ground that rises with the run: a height field that stays under every ribbon, and small helpers. */
export const TAU = Math.PI * 2, clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x), smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const hex = (s: string): RGB => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)], hexes = (s: string) => s.split(' ').map(hex);

export interface Land { xs: Float64Array; zs: Float64Array; h: Float64Array; /** highest the ground may be at each node */ cap: Float64Array; n: number; m: number; cell: number; at(x: number, z: number): number }
export interface LandShape {
  /** metres kept free below the ribbons */ drop: number; /** how steeply the ground may climb away from them */ steep: number; /** detail margin and total margin around the course */ pad: number; out: number;
  /** wanted height from the mean height of the run nearby, the distance outside the course's box and the distance to the nearest ribbon */ y(mean: number, x: number, z: number, d: number, near: number): number;
}
export const boxDist = (t: Track, x: number, z: number) => Math.hypot(Math.max(0, t.min[0] - x, x - t.max[0]), Math.max(0, t.min[2] - z, z - t.max[2]));
const axis = (lo: number, hi: number, cell: number, out: number) => { const n = Math.ceil((hi - lo) / cell), a: number[] = [], e: number[] = []; for (let s = cell * 1.5, d = 0; d < out; s *= 1.6) e.push((d += s)); for (let i = e.length - 1; i >= 0; i--) a.push(lo - e[i]); for (let i = 0; i <= n; i++) a.push(lo + i * cell); for (const d of e) a.push(lo + n * cell + d); return Float64Array.from(a); };
const slot = (a: Float64Array, x: number) => { let lo = 0, hi = a.length - 2; while (lo < hi) { const k = (lo + hi + 1) >> 1; if (a[k] <= x) lo = k; else hi = k - 1; } return lo; };

export function makeLand(t: Track, o: LandShape): Land {
  const W = t.max[0] - t.min[0] + 2 * o.pad, D = t.max[2] - t.min[2] + 2 * o.pad, cell = clamp(Math.sqrt((W * D) / 900), 13, 20), xs = axis(t.min[0] - o.pad, t.max[0] + o.pad, cell, o.out), zs = axis(t.min[2] - o.pad, t.max[2] + o.pad, cell, o.out), n = xs.length, m = zs.length;
  const h = new Float64Array(n * m), cap = new Float64Array(n * m), S: number[] = [], flat = cell * 1.42 + 8, step = Math.max(1, Math.round(t.ribbons.length > 0 ? t.length / 2600 : 1));
  for (const r of t.ribbons) for (let i = 0, last = -9; i < r.n; i++) { if (r.S[i] - last < 4 * step && i < r.n - 1) continue; last = r.S[i]; S.push(r.P[3 * i], r.P[3 * i + 1], r.P[3 * i + 2]); }
  const p = Float64Array.from(S);
  for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) {
    const x = xs[a], z = zs[b]; let c = 1e9, w = 0, s = 0, q = 1e9;
    for (let i = 0; i < p.length; i += 3) { const dx = p[i] - x, dz = p[i + 2] - z, d2 = dx * dx + dz * dz, y = p[i + 1] - o.drop; if (d2 < q) q = d2; const k = 1 / ((d2 + 500) * (d2 + 500)); w += k; s += k * p[i + 1]; if (y < c) { const d = Math.sqrt(d2) - flat, e = d > 0 ? y + d * o.steep : y; if (e < c) c = e; } }
    const i = a * m + b; cap[i] = c; h[i] = Math.min(c, o.y(s / w, x, z, boxDist(t, x, z), Math.sqrt(q)));
  }
  const at = (x: number, z: number) => { const a = slot(xs, x), b = slot(zs, z), f = clamp((x - xs[a]) / (xs[a + 1] - xs[a]), 0, 1), g = clamp((z - zs[b]) / (zs[b + 1] - zs[b]), 0, 1), i = a * m + b, h0 = h[i], h2 = h[i + m + 1]; return g > f ? h0 + (h[i + 1] - h0) * (g - f) + (h2 - h0) * f : h0 + (h[i + m] - h0) * (f - g) + (h2 - h0) * g; };
  return { xs, zs, h, cap, n, m, cell, at };
}
/** Levels a disc of ground, never higher than it was where a ribbon might mind; returns the level. */
export function level(L: Land, x: number, z: number, r: number, y = Infinity, rim = 2.2): number {
  const R = r + L.cell * 1.5; for (let a = 0; a < L.n; a++) for (let b = 0; b < L.m; b++) if (Math.hypot(L.xs[a] - x, L.zs[b] - z) < R) y = Math.min(y, L.cap[a * L.m + b]);
  for (let a = 0; a < L.n; a++) for (let b = 0; b < L.m; b++) { const d = Math.hypot(L.xs[a] - x, L.zs[b] - z) - R; if (d < 90) { const i = a * L.m + b, k = Math.max(0, d) * 0.55; L.h[i] = d <= 0 ? y : clamp(L.h[i], Math.max(y - rim * k, -1e9), y + rim * k); } }
  return y;
}
/** Somewhere to put a landmark: a disc free of ribbons, near race progress `prog` (0..1), not too far out, on ground as even as can be had. */
export function site(t: Track, L: Land, sp: Space, prog: number, r: number, tall: number, near = 0, side = 0): [number, number] {
  const p = sp.p, m = p.length / 6, i0 = 6 * Math.min(m - 1, Math.floor(prog * m)), px = p[i0], pz = p[i0 + 2], py = p[i0 + 1]; let best = 1e9, bx = t.max[0] + r + 30, bz = pz;
  for (let k = 0; k < 90; k++) { const a = k * 2.399 + side, d = near + r + 14 + k * 2.1, x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d; let lo = 1e9, hi = -1e9; for (let q = 0; q < 7; q++) { const u = q === 6 ? 0 : r, y = L.at(x + Math.cos(q * 1.047) * u, z + Math.sin(q * 1.047) * u); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const s = (hi - lo) * 0.6 + d * 0.35 + Math.abs(py - 10 - lo) * 0.8; if (s < best && sp.free(x, z, r, lo - 2, lo + tall, 5)) { best = s; bx = x; bz = z; } }
  return [bx, bz];
}
/** The ground itself, one flat colour per triangle: col(mean height, steepness 0.., x, z, i). */
export function paintLand(L: Land, k: Kit, out: MeshChunk[], col: (y: number, sl: number, x: number, z: number, i: number) => RGB, floor = -Infinity) {
  k.at(0, 0, 0); const { xs, zs, h, m } = L;
  for (let a = 0; a + 1 < L.n; a++) for (let b = 0; b + 1 < m; b++) { const i = a * m + b, x0 = xs[a], x1 = xs[a + 1], z0 = zs[b], z1 = zs[b + 1], q: Vec3[] = [[x0, h[i], z0], [x0, h[i + 1], z1], [x1, h[i + m + 1], z1], [x1, h[i + m], z0]]; if (Math.max(q[0][1], q[1][1], q[2][1], q[3][1]) < floor) continue;
    for (const T of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const y0 = T[0][1], y1 = T[1][1], y2 = T[2][1], sl = (Math.max(y0, y1, y2) - Math.min(y0, y1, y2)) / Math.min(x1 - x0, z1 - z0); k.poly(T, col((y0 + y1 + y2) / 3, sl, (T[0][0] + T[1][0] + T[2][0]) / 3, (T[0][2] + T[1][2] + T[2][2]) / 3, a * 3 + b * 5)); } }
  splitChunks(k, out, 85);
}
/** Hands what is in the kit over as one chunk. */
export const done = (k: Kit, out: MeshChunk[], far = Infinity) => { if (k.g.tris) out.push(k.g.chunk(false, far)); k.g = new Geo(); };
/** A straight bar of square section between two local points. */
export function bar(k: Kit, a: Vec3, b: Vec3, w: number, c: RGB, sides = 3) {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u: Vec3 = Math.abs(d[1]) > 0.8 * l ? [1, 0, 0] : [0, 1, 0]; let e: Vec3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const el = Math.hypot(...e); e = [e[0] / el, e[1] / el, e[2] / el];
  const f: Vec3 = [(e[1] * d[2] - e[2] * d[1]) / l, (e[2] * d[0] - e[0] * d[2]) / l, (e[0] * d[1] - e[1] * d[0]) / l], v = k.g.pos.length / 3;
  for (let i = 0; i < sides; i++) { const t = (i / sides) * TAU, s = Math.sin(t), q = Math.cos(t), n: Vec3 = [e[0] * q + f[0] * s, e[1] * q + f[1] * s, e[2] * q + f[2] * s]; for (const p of [a, b]) k.l(p[0] + n[0] * w, p[1] + n[1] * w, p[2] + n[2] * w, n[0], n[1], n[2], c); }
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; k.g.quad(v + 2 * i, v + 2 * j, v + 2 * j + 1, v + 2 * i + 1); }
}
/** Gable roof over x0..x1, z0..z1 with the ridge along X; e = overhang. Two-tone: slopes c, gables g. */
export function gable(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, h: number, e: number, c: RGB, g: RGB) {
  const zm = (z0 + z1) / 2, dy = (e * h) / ((z1 - z0) / 2);
  k.poly([[x0 - e, y - dy, z1 + e], [x1 + e, y - dy, z1 + e], [x1 + e, y + h, zm], [x0 - e, y + h, zm]], c, 1.05); k.poly([[x1 + e, y - dy, z0 - e], [x0 - e, y - dy, z0 - e], [x0 - e, y + h, zm], [x1 + e, y + h, zm]], c, 1.05);
  k.poly([[x1, y, z1], [x1, y, z0], [x1, y + h, zm]], g); k.poly([[x0, y, z0], [x0, y, z1], [x0, y + h, zm]], g);
}
/** Flat panel on the +Z face at depth z. */
export const pane = (k: Kit, x0: number, y0: number, x1: number, y1: number, z: number, c: RGB, m = 1) => k.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, m);
/** Is there room among the ribbons alone (earlier props ignored)? */
export function clear(sp: Space, x: number, z: number, rad: number, y0: number, y1: number): boolean { const p = sp.p; for (let i = 0; i < p.length; i += 6) { const d = rad + p[i + 3], dx = p[i] - x, dz = p[i + 2] - z; if (dx * dx + dz * dz < d * d && p[i + 1] > y0 - 9 && p[i + 1] < y1 + 5) return false; } return true; }
