import type { MeshChunk, Track, Vec3 } from '../../types.ts';
import type { Kit } from '../meshkit.ts';
import { dim, mix, splitChunks } from '../meshkit.ts';
import type { RGB } from '../themes.ts';
import type { Space } from '../scenery.ts';
import { TAU, bar, clamp, clear, done, hex, hexes, level, makeLand, paintLand, pane, site, smooth } from './land.ts';
import type { Land } from './land.ts';

/** A toy ski resort at sunny tea time: peach sky, blue shadows, warm windows. */
interface Alp { L: Land; lake: [number, number, number]; lakeR: number }
const lands = new WeakMap<Track, Alp>();
function alp(t: Track): Alp {
  let a = lands.get(t); if (a) return a;
  const L = makeLand(t, { drop: 6, steep: 0.62, pad: 45, out: 200, y: (mean, x, z, d) => mean + 2 + 13 * Math.sin(x * 0.037 + 1.2) * Math.cos(z * 0.031) + 7 * Math.sin(x * 0.083 + z * 0.06) + smooth((d - 25) / 190) * (55 + 50 * Math.sin(x * 0.019 + 2) * Math.sin(z * 0.023 + 0.4)) - 0.25 * Math.min(d, 60) });
  // the lake lies where the ground is evenest near the finish
  const lr = t.ribbons.at(-1)!, e = 3 * (lr.n - 1), fx = lr.P[e], fz = lr.P[e + 2], lakeR = 34; let best = 1e9, lx = fx, lz = fz;
  for (let k = 0; k < 40; k++) { const q = k * 2.4, d = 52 + k * 2, x = fx + Math.cos(q) * d, z = fz + Math.sin(q) * d; let lo = 1e9, hi = -1e9; for (let i = 0; i < 8; i++) { const y = L.at(x + Math.cos(i) * lakeR, z + Math.sin(i) * lakeR); lo = Math.min(lo, y); hi = Math.max(hi, y); } const s = hi - lo + d * 0.3 + Math.abs(lr.P[e + 1] - 8 - lo); if (s < best) { best = s; lx = x; lz = z; } }
  const y = level(L, lx, lz, lakeR, L.at(lx, lz)); a = { L, lake: [lx, y, lz], lakeR }; lands.set(t, a); return a;
}
export const ground = (t: Track): ((x: number, z: number) => number) => alp(t).L.at;

const SNOW = hexes('fbfcff eef4ff f6f8ff'), SHADE = hexes('d3e3ff c2d6fb'), ROCK = hexes('8593bd 7281b0 98a5cc'), WOOD = hexes('a8683c 8f5530'), LIT = hex('ffd36b'), RED = hex('e2363f'), GREENS = hexes('1f7a5c 2a8f68 17664f'), CAP = hex('ffffff'), LINE = hex('39415c');

/** Christmas-tree pine with snow on its shoulders. */
function pine(k: Kit, x: number, y: number, z: number, h: number, i: number, fine = true) {
  k.at(x, y, z, i * 1.7); const r = h * 0.27, g = GREENS[i % 3], n = fine ? 6 : 4; k.foot = 0.72; k.lathe([[r * 0.24, -1.5], [r * 0.2, h * 0.2]], 4, WOOD[1], false);
  if (fine) { k.lathe([[r, h * 0.15], [r * 0.42, h * 0.45]], n, g, false); k.lathe([[r * 0.8, h * 0.39], [r * 0.3, h * 0.68]], n, dim(g, 1.12), false, true, 0, 0, 0.4); k.lathe([[r * 0.57, h * 0.61], [r * 0.3, h * 0.78], [0, h]], n, [dim(g, 1.2), CAP], false); }
  else k.lathe([[r, h * 0.15], [r * 0.5, h * 0.56], [0, h]], n, [g, CAP], false); k.foot = 0.82;
}
/** Chalet, front to +Z, about 13 wide and 13 high. */
function chalet(k: Kit, i: number, s = 1) {
  const w = 6.5 * s, d = 5 * s, h = 7.6 * s, c = WOOD[i & 1], shutter = [RED, hex('2a8f68'), hex('2f62d8')][i % 3]; k.foot = 0.75;
  k.box(-w, -6, -d, w, 2.4 * s, d, hex('d9d3cf')); k.box(-w * 0.97, 2.4 * s, -d * 0.97, w * 0.97, h, d * 0.97, c, 'yY'); k.foot = 0.82;
  // gable end faces the front: turn the ridge
  const e = 1.5 * s, H = 4.8 * s, W2 = w + e, D = d + e * 1.2, dy = (e * H) / w; for (const u of [-1, 1]) { k.poly(u > 0 ? [[W2, h - dy, D], [W2, h - dy, -D], [0, h + H, -D], [0, h + H, D]] : [[-W2, h - dy, -D], [-W2, h - dy, D], [0, h + H, D], [0, h + H, -D]], CAP, 1.02); k.poly(u > 0 ? [[W2, h - dy - 0.9 * s, D], [W2, h - dy, D], [0, h + H, D], [0, h + H - 0.9 * s, D]] : [[0, h + H - 0.9 * s, D], [0, h + H, D], [-W2, h - dy, D], [-W2, h - dy - 0.9 * s, D]], shutter); }
  k.poly([[-w, h, d * 0.97], [w, h, d * 0.97], [0, h + H, d * 0.97]], dim(c, 1.12)); k.poly([[w, h, -d * 0.97], [-w, h, -d * 0.97], [0, h + H, -d * 0.97]], c);
  k.box(-w, 2.6 * s, d, w, 3.9 * s, d + 1.5 * s, dim(c, 0.8), 'z'); const z = d * 0.97 + 0.12; k.glow = true;
  for (const u of [-1, 1]) { pane(k, u * 3.6 * s - 1.1 * s, 4.7 * s, u * 3.6 * s + 1.1 * s, 6.7 * s, z, LIT); pane(k, -0.9 * s, h + 0.7 * s, 0.9 * s, h + 2.3 * s, z, LIT); for (const q of [-2.5, 2.5]) k.poly(u > 0 ? [[w + 0.1, 4 * s, q * s + s], [w + 0.1, 4 * s, q * s - s], [w + 0.1, 6 * s, q * s - s], [w + 0.1, 6 * s, q * s + s]] : [[-w - 0.1, 4 * s, q * s - s], [-w - 0.1, 4 * s, q * s + s], [-w - 0.1, 6 * s, q * s + s], [-w - 0.1, 6 * s, q * s - s]], LIT); }
  k.glow = false; pane(k, -1.1 * s, 0, 1.1 * s, 2.4 * s, d + 0.1, shutter); k.box(2.6 * s, h, -3 * s, 4.4 * s, h + H + 0.8 * s, -1.2 * s, hex('b3a7a0'), 'y', CAP);
}
function snowman(k: Kit, x: number, y: number, z: number, s: number, yaw: number) {
  const K = hex('2f3446'), W = hex('fdfdff'), n = 12, N = 6; k.at(x, y, z, yaw); k.foot = 0.78; k.ball(0, 15 * s, 0, 19 * s, n, N, W, 0.92); k.ball(0, 40 * s, 0, 13.5 * s, n, 5, W, 0.95); k.ball(0, 58.5 * s, 0, 9.6 * s, 10, 6, W); k.foot = 0.85;
  const P = (cy: number, r: number, yw: number, up: number, o = 0): Vec3 => [Math.sin(yw) * Math.cos(up) * (r + o) * s, (cy + Math.sin(up) * (r + o)) * s, Math.cos(yw) * Math.cos(up) * (r + o) * s];
  for (const u of [-1, 1]) { const e = P(58.5, 9.6, u * 0.36, 0.25); k.ball(e[0], e[1], e[2], 1.5 * s, 6, 4, K); } for (let i = -2; i <= 2; i++) { const e = P(58.5, 9.6, i * 0.23, -0.42 + Math.abs(i) * 0.09); k.ball(e[0], e[1], e[2], 0.75 * s, 5, 3, K); } for (let i = 0; i < 3; i++) { const e = P(40, 13.5, 0, 0.55 - i * 0.45); k.ball(e[0], e[1], e[2], 1.4 * s, 6, 4, K); }
  { const a: Vec3 = [0, 58 * s, 9 * s], v = k.g.pos.length / 3; for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU; k.l(a[0] + Math.cos(q) * 1.8 * s, a[1] + Math.sin(q) * 1.8 * s, a[2], Math.cos(q), Math.sin(q), 0.2, hex('ff8a1f')); } const tip = k.l(0, 57 * s, 21 * s, 0, 0, 1, hex('ffa53d')); for (let i = 0; i < 6; i++) k.g.tri(v + i, v + ((i + 1) % 6), tip); }
  k.lathe([[8.6 * s, 48.6 * s], [10.4 * s, 49.6 * s], [10.4 * s, 51.6 * s], [8.4 * s, 52.8 * s]], 14, [RED, dim(RED, 1.15), RED], false); k.box(4 * s, 33 * s, 11.6 * s, 7.6 * s, 50 * s, 13.6 * s, RED, 'z'); for (const q of [35, 39]) k.box(3.9 * s, q * s, 11.6 * s, 7.7 * s, (q + 1.6) * s, 13.8 * s, CAP, 'z');
  k.lathe([[11.5 * s, 65.5 * s], [11.5 * s, 66.9 * s], [7.4 * s, 67 * s], [7.4 * s, 69.4 * s], [7.4 * s, 77 * s]], 12, [K, K, RED, K], true); for (const u of [-1, 1]) { bar(k, [u * 12 * s, 42 * s, 2 * s], [u * 27 * s, 52 * s, 7 * s], 0.8 * s, WOOD[1], 4); for (const v of [[31, 58, 6], [32, 52, 10]]) bar(k, [u * 25.5 * s, 51 * s, 6.5 * s], [u * v[0] * s, v[1] * s, v[2] * s], 0.5 * s, WOOD[1], 3); } k.foot = 0.82;
}
/** A big far peak: rock with a snow cap that runs down the gullies. */
function horn(k: Kit, x: number, y: number, z: number, h: number, r: number, rnd: () => number) {
  k.at(x, y, z, rnd() * TAU); const n = 9, f = [1, 0.66, 0.4, 0.2, 0], g = [0, 0.3, 0.56, 0.8, 1], P: Vec3[][] = f.map((q, j) => Array.from({ length: n }, (_, i) => { const a = ((i + (j & 1) * 0.5) / n) * TAU, u = q * r * (0.82 + rnd() * 0.36); return [Math.cos(a) * u + (j * r * 0.04), h * (g[j] + (j && j < 4 ? (rnd() - 0.5) * 0.12 : 0)), Math.sin(a) * u] as Vec3; }));
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const i1 = (i + 1) % n, a = P[j][i], b = P[j][i1], c = P[j + 1][i], d = P[j + 1][i1], sn = (q: number): RGB => (j >= 2 || (j === 1 && (i * 7 + q * 3) % 5 < 3) || (j === 0 && (i + q) % 4 === 0) ? SNOW[(i + q) % 3] : ROCK[(i * 2 + q) % 3]); if (j & 1) { k.poly([a, c, b], sn(0)); if (j < 3) k.poly([b, c, d], sn(1)); } else { k.poly([a, d, b], sn(0)); if (j < 3) k.poly([a, c, d], sn(1)); } }
}
export function build(t: Track, k: Kit, sp: Space, out: MeshChunk[]) {
  const { L, lake, lakeR } = alp(t), G = L.at, rnd = sp.rnd, len = clamp(t.length, 500, 4500), per = (m: number) => Math.round(len / m);
  paintLand(L, k, out, (_y, sl, x, z, i) => (sl > 1.02 ? ROCK[i % 3] : sl > 0.62 ? SHADE[1] : mix(SNOW[0], SHADE[0], smooth(0.35 + 0.65 * Math.sin(x * 0.028 + Math.sin(z * 0.022) * 2)))));
  { // lake
    const [x, y, z] = lake, ice = hexes('9fdcf2 b4e6f7 8fd2ec'); k.at(x, y + 0.5, z); const R = (i: number) => lakeR * (0.92 + 0.1 * Math.sin(i * 1.9)); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, b = ((i + 1) / 16) * TAU, P = (q: number, r: number, h = 0): Vec3 => [Math.cos(q) * r, h, Math.sin(q) * r]; k.poly([[0, 0, 0], P(b, R(i + 1) * 0.9), P(a, R(i) * 0.9)], ice[(i * 2) % 3]); k.poly([P(a, R(i) * 0.9), P(b, R(i + 1) * 0.9), P(b, R(i + 1) + 2, 1), P(a, R(i) + 2, 1)], CAP); }
    for (let j = 0; j < 3; j++) { const u = (j - 1) * 13, w = (j % 2) * 8 - 6, r = 6 + j; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, b = ((i + 1) / 10) * TAU; k.poly([[u + Math.cos(a) * r, 0.25, w + Math.sin(a) * r], [u + Math.cos(b) * r, 0.25, w + Math.sin(b) * r], [u + Math.cos(b) * (r + 0.7), 0.25, w + Math.sin(b) * (r + 0.7)], [u + Math.cos(a) * (r + 0.7), 0.25, w + Math.sin(a) * (r + 0.7)]], hex('eefaff')); } }
    for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 10 + (i % 3) * 7; const c = hexes('e2363f ffc52e 2f62d8 8b5cf0 ff8a1f')[i]; if (!sp.free(x + Math.cos(a) * r, z + Math.sin(a) * r, 1, y, y + 7, 3)) continue; k.at(x + Math.cos(a) * r, y + 0.5, z + Math.sin(a) * r, a * 3); k.lathe([[1.1, 0], [1.4, 1.6], [0.9, 3.4]], 6, [LINE, c], true); k.ball(0, 4.3, 0, 1, 6, 4, hex('f3c9a0')); k.lathe([[1.1, 4.6], [0, 6.2]], 6, c, false); } sp.take(x, z, lakeR * 0.8, y - 2, y + 3); done(k, out); }
  // snowmen: a giant one by the finish, smaller cousins on long courses
  for (const [p, s] of [[0.97, 1], [0.05, 0.62], ...(len > 1800 ? [[0.5, 0.8]] : []), ...(len > 3200 ? [[0.27, 0.6], [0.73, 0.7]] : [])]) { const r = 18 * s, [x, z] = site(t, L, sp, p, r, 78 * s, 8, p * 9), y = Math.min(G(x, z), ...[0, 1.57, 3.14, 4.71].map((a) => G(x + Math.cos(a) * r * 0.6, z + Math.sin(a) * r * 0.6))) + s; sp.take(x, z, r, y, y + 78 * s); const q = nearest(sp, x, z); snowman(k, x, y, z, s, Math.atan2(q[0] - x, q[2] - z)); done(k, out); }
  // ring of peaks
  { const cx = (t.min[0] + t.max[0]) / 2, cz = (t.min[2] + t.max[2]) / 2, n = 10; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd() * 0.3, x = cx + Math.cos(a) * ((t.max[0] - t.min[0]) / 2 + 135 + rnd() * 40), z = cz + Math.sin(a) * ((t.max[2] - t.min[2]) / 2 + 135 + rnd() * 40), q = nearest(sp, x, z), y = Math.min(G(x, z), q[1]) - 30, h = q[1] - y + 45 + rnd() * 75; horn(k, x, y, z, h, 62 + h * 0.16, rnd); done(k, out); } }
  lifts(t, L, sp, k, out, Math.max(2, per(650)));
  // stacks of rock beside the run where the ground lies far below, with a chalet or pines on their snowy tops
  sp.along(per(125), 10, 24, (x, z, y) => { const g = G(x, z) - 4; return y - g < 24 ? [0, -1] : [g, y + 14]; }, (x, z, a, b, i, yaw) => { const top = b - 16 - (i % 3) * 3, h = top - a, r = 8.5, s0 = Math.max(0, h - 90), w = [1.05, 0.82, 0.98, 0.76, 0.9]; k.at(x, a, z, rnd() * 6); k.foot = 0.62; if (s0 > 0) { k.lathe([[r * 1.4, 0], [r * 1.1, s0]], 7, ROCK[i % 3], false); done(k, out); } const rings: [number, number][] = [[r * (s0 ? 1.1 : 1.4), s0]], cs: RGB[] = []; for (let q = 0; q < 4; q++) { rings.push([r * w[(q + i) % 5], s0 + ((h - s0) * (q + 1)) / 5]); cs.push(ROCK[(q + i) % 3]); } rings.push([r * 1.12, h - 2.4], [r * 1.16, h - 0.8], [r * 0.92, h]); cs.push(ROCK[0], SHADE[0], CAP, CAP); k.lathe(rings, 7, cs, true); k.foot = 0.82; if (i % 2 === 0) { k.at(x, top, z, yaw); chalet(k, i >> 1, 0.8); } else for (let q = 0; q < 4; q++) { const u = q * 1.6 + i; pine(k, x + Math.cos(u) * (q ? 5.4 : 0), top - 0.5, z + Math.sin(u) * (q ? 5.4 : 0), q ? 8 + rnd() * 3 : 14, q + i); } done(k, out, 270); }, 5);
  // chalets
  sp.along(per(125), 9, 26, (x, z, y) => { const g = G(x, z); return y - g > 40 ? [0, -1] : [g - 1, g + 15]; }, (x, z, a, _b, i, yaw) => { k.at(x, a + 1.5, z, yaw); chalet(k, i, 1); done(k, out); }, 4);
  sp.spread(per(210), 9, 60, (x, z) => { const g = G(x, z); return [g - 1, g + 15]; }, (x, z, a, _b, i) => { k.at(x, a + 1.5, z, rnd() * TAU); chalet(k, i + 1, 1.05); done(k, out, 260); }, 3);
  // pines: tall ones close to the run, little woods further out
  const wood = (fine: boolean) => (x: number, z: number, _a: number, b: number, i: number) => { const n = 2; for (let q = 0; q < n; q++) { const u = rnd() * TAU, d = q ? 4 + rnd() * 2.5 : 0, px = x + Math.cos(u) * d, pz = z + Math.sin(u) * d, g = G(px, pz); if (clear(sp, px, pz, 8, g - 4, g + b - G(x, z))) pine(k, px, g - 0.6, pz, (b - G(x, z)) * (q ? 0.6 + rnd() * 0.2 : 1), i + q, fine); } };
  sp.along(per(31), 5, 24, (x, z, y) => { const g = G(x, z); return y - g > 60 ? [0, -1] : [g, g + clamp(y - g + 9, 14, 30) * (0.75 + rnd() * 0.4)]; }, wood(true), 4); splitChunks(k, out, 48, 190);
  sp.spread(per(42), 6, 90, (x, z) => { const g = G(x, z); return [g, g + 15 + rnd() * 9]; }, wood(false), 3); splitChunks(k, out, 60, 210);
  // slalom flags and candy-striped poles in the snow
  sp.along(per(75), 2, 7, (x, z, y) => { const g = G(x, z); return y - g > 30 ? [0, -1] : [g, y + 4]; }, (x, z, a, b, i, yaw) => { const c = i & 1 ? hex('2f62d8') : RED, h = b - a; k.at(x, a, z, yaw + Math.PI / 2); k.lathe([[0.35, -1], [0.35, h * 0.33], [0.35, h * 0.66], [0.35, h]], 5, [c, CAP, c], false); k.poly([[0.3, h, 0], [0.3, h - 4, 0], [5.5, h - 2, 0]], c, 1.15); }, 3); splitChunks(k, out, 60, 170);
  // sunset clouds
  for (let i = 0; i < per(260); i++) { const q = 6 * Math.floor(((i + 0.5) / per(260)) * (sp.p.length / 6)), a = rnd() * TAU, d = 90 + rnd() * 70, x = sp.p[q] + Math.cos(a) * d, z = sp.p[q + 2] + Math.sin(a) * d, y = sp.p[q + 1] + 30 + rnd() * 35; if (!sp.free(x, z, 18, y - 9, y + 9, 9)) continue; k.at(x, y, z, a); k.soft = 0.6; for (let j = -1; j < 2; j++) k.ball(j * 11, (1 - Math.abs(j)) * 2.5, j * 3, 11 - Math.abs(j) * 3, 7, 3, hex(i & 1 ? 'fff1ea' : 'ffffff'), 0.55); k.soft = 0; done(k, out); }
}
const nearest = (sp: Space, x: number, z: number): Vec3 => { let b = 1e18, i = 0; const p = sp.p; for (let q = 0; q < p.length; q += 6) { const d = (p[q] - x) ** 2 + (p[q + 2] - z) ** 2; if (d < b) { b = d; i = q; } } return [p[i], p[i + 1], p[i + 2]]; };
/** Cable cars: straight lines of pylons that run beside parts of the course at about its height. */
function lifts(_t: Track, L: Land, sp: Space, k: Kit, out: MeshChunk[], count: number) {
  const G = L.at, p = sp.p, m = p.length / 6, cols = hexes('e2363f ffc52e 2f62d8 2a9d6e');
  for (let q = 0; q < count; q++) {
    const i = 6 * Math.floor(((q + 0.35) / count) * (m - 1)); let best: [Vec3, Vec3] | null = null, bs = 1e9;
    for (let a = 0; a < 40; a++) { const yaw = a * 0.785 + q, off = 15 + (a >> 3) * 9, sd = a & 1 ? 1 : -1, c = Math.cos(yaw), s = Math.sin(yaw), l = 75, x = p[i] + p[i + 4] * sd * off, z = p[i + 2] + p[i + 5] * sd * off, y = p[i + 1] + 7, up = clamp((G(x + c * l, z + s * l) - G(x - c * l, z - s * l)) * 0.5, -35, 35), A: Vec3 = [x - c * l, y - up, z - s * l], B: Vec3 = [x + c * l, y + up, z + s * l]; let ok = true, cost = 0;
      for (let u = 0; u <= 10 && ok; u++) { const f = u / 10, X = A[0] + (B[0] - A[0]) * f, Y = A[1] + (B[1] - A[1]) * f, Z = A[2] + (B[2] - A[2]) * f, g = G(X, Z); if (Y - g < 9 || !sp.free(X, Z, 4, Y - 7, Y + 3, 5)) ok = false; if (u % 5 === 0) { cost += Y - g; if (!sp.free(X, Z, 2, g, Y + 3, 4)) ok = false; } }
      if (ok && cost + off < bs) { bs = cost + off; best = [A, B]; } }
    if (!best) continue; const [A, B] = best, yaw = Math.atan2(B[0] - A[0], B[2] - A[2]), c = cols[q % 4], P = (f: number, s: number, y = 0): Vec3 => [A[0] + (B[0] - A[0]) * f + Math.cos(yaw) * s, A[1] + (B[1] - A[1]) * f + y, A[2] + (B[2] - A[2]) * f - Math.sin(yaw) * s];
    for (const f of [0, 0.5, 1]) { const o = P(f, 0), g = G(o[0], o[2]), h = o[1] - g; sp.take(o[0], o[2], 2, g, o[1] + 3); k.at(o[0], g, o[2], yaw); k.lathe([[1.5, -2], [0.8, h - 1]], 6, LINE, false); k.box(-4.6, h - 1, -0.7, 4.6, h + 0.6, 0.7, c, ''); k.box(-5, h + 0.6, -0.9, 5, h + 1.1, 0.9, CAP, 'y'); }
    k.at(0, 0, 0); for (const s of [-4, 4]) for (let u = 0; u < 4; u++) { const sag = (v: number) => -Math.sin(((v % 2) / 2) * Math.PI) * 1.6; k.at(0, 0, 0); bar(k, P(u / 4, s, sag(u)), P((u + 1) / 4, s, sag(u + 1)), 0.16, LINE, 3); }
    for (const s of [-4, 4]) for (let u = 0; u < 3; u++) { const o = P(0.12 + u * 0.33 + (s > 0 ? 0.1 : 0), s, -1.4), cc = cols[(u + q + (s > 0 ? 1 : 0)) % 4]; sp.take(o[0], o[2], 3, o[1] - 7, o[1]); k.at(o[0], o[1], o[2], yaw); k.box(-0.15, -2.4, -0.15, 0.15, 0, 0.15, LINE, 'yY'); k.box(-1.9, -6.6, -2.3, 1.9, -5, 2.3, cc, ''); k.box(-1.9, -5, -2.3, 1.9, -3.4, 2.3, hex('cfeefb'), 'yY'); k.box(-2.1, -3.4, -2.5, 2.1, -2.4, 2.5, cc, 'y', CAP); }
    splitChunks(k, out, 70, 330);
  }
}
