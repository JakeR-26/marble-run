import type { MeshChunk, Track, Vec3 } from '../../types.ts';
import type { Kit } from '../meshkit.ts';
import { dim, mix, splitChunks } from '../meshkit.ts';
import type { RGB } from '../themes.ts';
import { tiles } from '../scenery.ts';
import type { Space } from '../scenery.ts';
import { TAU, bar, boxDist, clamp, done, gable, hex, hexes, makeLand, paintLand, pane, site, smooth } from './land.ts';
import type { Land } from './land.ts';

/** A seaside holiday: one enormous sandcastle of a hill, bunting-bright huts and brollies, and the sea on three sides. */
interface Bay { L: Land; sea: number }
const lands = new WeakMap<Track, Bay>();
function bay(t: Track): Bay {
  let v = lands.get(t); if (v) return v; const sea = t.min[1] - 12, S = 15;
  const L = makeLand(t, { drop: 5.5, steep: 0.9, pad: 50, out: 110, y: (mean, x, z, d) => {
    let y = mean - 2 + 12 * Math.sin(x * 0.035 + 0.7) * Math.cos(z * 0.029 + 1); const f = y / S, q = Math.floor(f); y = (q + smooth((f - q - 0.5) * 3)) * S; // terraces, as if patted into shape
    y += (Math.min(y, sea + 7) - y) * 0.9 * smooth((x - t.min[0]) / (t.max[0] - t.min[0]) * 1.7 - 0.75); // and the sea side is open
    const land = clamp((t.min[0] + 40 - x) / 90, 0, 1), k = Math.max(0, d - 6 + 9 * Math.sin(x * 0.03) * Math.sin(z * 0.04)); // the town lies on the -x side
    return Math.max(sea - 6 + land * 10, sea - 6 + (y - sea + 6) * (1 - smooth(k / 65))); } });
  v = { L, sea }; lands.set(t, v); return v;
}
export const ground = (t: Track): ((x: number, z: number) => number) => bay(t).L.at;

const W = hex('fffaf0'), SAND = hexes('ffe9ae ffe2a0'), WET = hex('e8c283'), STONE = hexes('f2b56c eaa45c f7c27e'), GAY = hexes('ef4550 ffc72e 1fa8b8 ff7fa6 3a7fe0 ff8a3d 58c072'), WOOD = hexes('c98f56 b57d47'), DARK = hex('24407c');

/** Striped parasol (or a very tall one) with canopy radius r and pole foot at y. */
function brolly(k: Kit, x: number, y: number, z: number, h: number, r: number, c: RGB, lean: number, yaw: number, d: RGB = W) {
  const s = Math.sin(lean), q = Math.cos(lean), cy = Math.cos(yaw), sy = Math.sin(yaw), big = r > 5, n = big ? 12 : 8; k.soft = 0.3; k.frame([x, y, z], [cy * q, -s, -sy * q], [cy * s, q, -sy * s], [sy, 0, cy]); k.lathe([[r * 0.05 + 0.12, -1.5], [r * 0.05 + 0.12, h]], 5, W, false);
  const R: [number, number][] = [[r, h - r * 0.42], [r * 0.62, h - r * 0.1], [0, h]]; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, col = i & 1 ? d : c, P = (u: number, j: number): Vec3 => [Math.cos(u) * R[j][0], R[j][1], Math.sin(u) * R[j][0]]; k.poly([P(a, 1), P(b, 1), P(b, 0), P(a, 0)].reverse(), col, 1.06); k.poly([P(a, 1), P(b, 1), P(b, 2)].reverse(), col, 1.12); if (big) k.poly([P(a, 0), [Math.cos((a + b) / 2) * r * 0.96, R[0][1] - r * 0.16, Math.sin((a + b) / 2) * r * 0.96], P(b, 0)], col, 1); }
  if (big) k.ball(0, h + r * 0.05, 0, r * 0.08 + 0.1, 5, 3, c); k.soft = 0;
}
/** Beach hut on stilts, door to +Z, striped boards. */
function hut(k: Kit, x: number, c: RGB, s = 1, roof = W) {
  const w = 3.1 * s, d = 3.4 * s, b = 1.4 * s, h = 7 * s; for (const u of [-1, 1]) k.box(x + u * w * 0.8 - 0.3 * s, -4, -d * 0.8, x + u * w * 0.8 + 0.3 * s, b, d * 0.9, WOOD[1], 'yYz');
  k.box(x - w - 0.3 * s, b - 0.4 * s, -d, x + w + 0.3 * s, b, d + 1.6 * s, WOOD[0]); k.box(x - w, b, -d, x + w, h, d, c, 'yYZ');
  for (let i = 0; i < 6; i++) { const u = x - w + (i * w) / 3; pane(k, u, b, u + w / 3, h, d, i & 1 ? W : c); } gable(k, x - w, -d, x + w, d, h, 0.01, 0.01, W, W);
  const H = h + 2.7 * s, e = 0.6 * s; for (const q of [1, -1]) k.poly(q > 0 ? [[x - w, h, d], [x + w, h, d], [x, H, d]] : [[x + w, h, -d], [x - w, h, -d], [x, H, -d]], c, 1.1); const D = d + 0.9 * s; k.poly([[x + w + e, h - 0.55 * s, D], [x + w + e, h - 0.55 * s, -d - e], [x, H + 0.1, -d - e], [x, H + 0.1, D]], roof); k.poly([[x - w - e, h - 0.55 * s, -d - e], [x - w - e, h - 0.55 * s, D], [x, H + 0.1, D], [x, H + 0.1, -d - e]], roof);
  pane(k, x - 1.1 * s, b, x + 1.1 * s, h - 1 * s, d + 0.12, roof === W ? DARK : W); 
}
function lighthouse(k: Kit, h: number, r: number) {
  const n = 12, R = hex('e8404a'), rings: [number, number][] = [], cs: RGB[] = [], m = 7; k.foot = 0.8; k.lathe([[r * 1.9, -8], [r * 1.7, 2], [r * 1.35, 4]], 9, STONE, true);
  for (let i = 0; i <= m; i++) { rings.push([r * (1.05 - (0.42 * i) / m), 3 + ((h - 3) * i) / m]); cs.push(i & 1 ? W : R); } k.lathe(rings, n, cs, false); const q = r * 0.63; k.lathe([[q, h], [q * 1.5, h + 1], [q * 1.5, h + 2.4]], n, [W, DARK], true); k.glow = true; k.lathe([[q * 0.85, h + 2.4], [q * 0.85, h + 7]], 8, [hex('ffe98a'), hex('fff7cf')], false); k.glow = false; k.lathe([[q * 1.15, h + 7], [q * 0.7, h + 9.6], [0, h + 12]], n, R, false); k.ball(0, h + 12.4, 0, 0.9, 6, 3, hex('ffc72e'));
  k.foot = 0.82; for (let i = 0; i < 3; i++) { const y = h * (0.28 + i * 0.22), z = r * (1.05 - 0.42 * ((y - 3) / (h - 3))) + 0.15; pane(k, -r * 0.13, y, r * 0.13, y + r * 0.42, z, DARK); } pane(k, -r * 0.24, 4, r * 0.24, 4 + r * 0.75, r * 1.05, DARK);
}
/** Bucket-shaped sandcastle with flags, half width about 1.5 r. */
function sandcastle(k: Kit, r: number, i: number) {
  const S = hexes('f3bd70 f8cb85'); k.foot = 0.72; const tower = (x: number, z: number, a: number, h: number, f: boolean) => { k.lathe([[a, -3], [a * 0.8, h * 0.8], [a * 0.98, h * 0.84], [a * 0.94, h]], 9, [S[0], S[1], S[1]], true, true, x, z); for (let q = 0; q < 5; q++) { const u = (q / 5) * TAU, X = x + Math.cos(u) * a * 0.72, Z = z + Math.sin(u) * a * 0.72; k.box(X - a * 0.16, h, Z - a * 0.16, X + a * 0.16, h + a * 0.3, Z + a * 0.16, S[1]); } if (f) { bar(k, [x, h, z], [x, h + a * 1.7, z], a * 0.05, W); k.poly([[x, h + a * 1.7, z], [x, h + a * 1.05, z], [x + a * 1.1, h + a * 1.4, z]], GAY[i % 7], 1.15); } };
  tower(0, 0, r * 0.62, r * 1.5, true); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tower(u * r, v * r, r * 0.42, r * 0.95, (u + v + i) % 3 !== 0); for (const [a, b, c, d] of [[-r, -r * 1.12, r, -r * 0.88], [-r, r * 0.88, r, r * 1.12], [-r * 1.12, -r, -r * 0.88, r], [r * 0.88, -r, r * 1.12, r]]) k.box(a, -3, b, c, r * 0.6, d, S[0], 'y', S[1]); pane(k, -r * 0.22, 0, r * 0.22, r * 0.42, r * 1.13, hex('b87b3c')); k.foot = 0.82;
}
function beachBall(k: Kit, r: number) { // six bright gores and white caps
  k.soft = 0.3;
  const n = 12, m = 7, c = GAY, f = (a: number, b: number): Vec3 => [Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r]; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, b0 = (j / m) * Math.PI, b1 = ((j + 1) / m) * Math.PI, q = j ? [f(a0, b0), f(a1, b0), f(a1, b1), f(a0, b1)] : [f(a0, 0), f(a1, b1), f(a0, b1)], col = j === 0 || j === m - 1 ? W : [c[0], W, c[1], W, c[4], W][(i >> 1) % 6], v = q.map((p) => k.l(p[0], p[1], p[2], p[0] / r, p[1] / r, p[2] / r, col)); if (j) k.g.quad(v[0], v[1], v[2], v[3]); else k.g.tri(v[0], v[1], v[2]); } k.soft = 0;
}
function boat(k: Kit, s: number, c: RGB, d: RGB) {
  const w = 3 * s, l = 8 * s, h = 2.4 * s; k.poly([[-w, h, -l], [-w, h, l * 0.3], [-w * 0.6, -0.6 * s, l * 0.3], [-w * 0.6, -0.6 * s, -l * 0.9]].reverse() as Vec3[], c); k.poly([[w, h, -l], [w, h, l * 0.3], [w * 0.6, -0.6 * s, l * 0.3], [w * 0.6, -0.6 * s, -l * 0.9]], c); k.poly([[-w, h, l * 0.3], [0, h * 1.2, l], [0, -0.4 * s, l * 0.7], [-w * 0.6, -0.6 * s, l * 0.3]].reverse() as Vec3[], c); k.poly([[w, h, l * 0.3], [0, h * 1.2, l], [0, -0.4 * s, l * 0.7], [w * 0.6, -0.6 * s, l * 0.3]], c); k.poly([[-w, h, -l], [w, h, -l], [w * 0.6, -0.6 * s, -l * 0.9], [-w * 0.6, -0.6 * s, -l * 0.9]], c); k.poly([[-w, h, -l], [-w, h, l * 0.3], [0, h * 1.2, l], [w, h, l * 0.3], [w, h, -l]], W);
  bar(k, [0, h, 0], [0, 19 * s, 0], 0.22 * s, WOOD[1], 4); k.poly([[0, 18.5 * s, -0.4 * s], [0, 4.4 * s, -0.4 * s], [0.8 * s, 4.4 * s, -8 * s]], d, 1.1); k.poly([[0, 11.5 * s, -0.42 * s], [0.03, 8.2 * s, -0.42 * s], [0.55 * s, 8.2 * s, -5.6 * s], [0.4 * s, 10.7 * s, -4.3 * s]], c, 1.1); k.poly([[0, 17 * s, 0.4 * s], [0.7 * s, 4 * s, 7 * s], [0, 4 * s, 0.4 * s]], W, 1.1);
}
/** Wooden lookout tower on four legs, as tall as the run. */
function lookout(k: Kit, h: number, i: number) {
  const a = 3.4, b = 5 + h * 0.03, c = GAY[(i * 3) % 7]; for (const u of [-1, 1]) for (const v of [-1, 1]) bar(k, [u * b, -3, v * b], [u * a, h, v * a], 0.5, W, 4); const n = Math.min(3, Math.max(1, Math.round(h / 20))); for (let q = 0; q < n; q++) { const y0 = h - ((q + 1) * h) / n, y1 = h - (q * h) / n, e = (y: number) => b + (a - b) * (y / h); for (const v of [-1, 1]) { bar(k, [-e(y0), y0, v * e(y0)], [e(y1), y1, v * e(y1)], 0.28, c, 3); bar(k, [v * e(y0), y0, e(y0)], [v * e(y1), y1, -e(y1)], 0.28, c, 3); } }
  k.box(-5, h, -5, 5, h + 0.8, 5, WOOD[0], ''); k.box(-3.6, h + 0.8, -3.6, 3.6, h + 7, 3.6, c, 'yY'); k.box(-3.8, h + 3.6, -3.8, 3.8, h + 5.6, 3.8, DARK, 'yY'); for (const u of [-1, 1]) { k.poly(u > 0 ? [[5, h + 6.8, 5], [5, h + 6.8, -5], [0, h + 10, 0]] : [[-5, h + 6.8, -5], [-5, h + 6.8, 5], [0, h + 10, 0]], W); k.poly(u > 0 ? [[-5, h + 6.8, 5], [5, h + 6.8, 5], [0, h + 10, 0]] : [[5, h + 6.8, -5], [-5, h + 6.8, -5], [0, h + 10, 0]], W); }
  bar(k, [0, h + 10, 0], [0, h + 15, 0], 0.15, W, 3); k.poly([[0, h + 15, 0], [0, h + 12.4, 0], [4.4, h + 13.7, 0]], GAY[0], 1.2);
}
function kite(k: Kit, x: number, y: number, z: number, i: number, yaw: number) {
  const c = GAY[i % 7], d = GAY[(i + 2) % 7], q = 0.5; k.frame([x, y, z], [Math.cos(yaw) * Math.cos(q), Math.sin(q), -Math.sin(yaw) * Math.cos(q)], [-Math.sin(q) * Math.cos(yaw), Math.cos(q), Math.sin(q) * Math.sin(yaw)], [Math.sin(yaw), 0, Math.cos(yaw)]); k.soft = 0.4;
  k.poly([[0, 1, 0.5], [3.4, 1, 0], [0, 5.5, 0]], c, 1.1); k.poly([[0, 1, 0.5], [0, 5.5, 0], [-3.4, 1, 0]], d, 1.1); k.poly([[0, 1, 0.5], [-3.4, 1, 0], [0, -6, 0]], c, 1.1); k.poly([[0, 1, 0.5], [0, -6, 0], [3.4, 1, 0]], d, 1.1);
  let px = 0, py = -6; for (let j = 1; j < 6; j++) { const qx = Math.sin(j * 1.1 + i) * 1.6, qy = -6 - j * 2.6; k.poly([[px - 0.12, py, 0], [qx - 0.12, qy, 0], [qx + 0.12, qy, 0], [px + 0.12, py, 0]], W); k.poly([[qx, qy, 0.05], [qx - 1.1, qy + 0.7, 0.05], [qx - 1.1, qy - 0.7, 0.05]], j & 1 ? c : d, 1.1); k.poly([[qx, qy, 0.05], [qx + 1.1, qy - 0.7, 0.05], [qx + 1.1, qy + 0.7, 0.05]], j & 1 ? c : d, 1.1); px = qx; py = qy; } k.soft = 0;
}
const gull = (k: Kit, x: number, y: number, z: number, yaw: number, s: number) => { k.at(x, y, z, yaw); k.soft = 0.4; for (const u of [-1, 1]) { k.poly([[0, 0, s * 0.5], [u * 1.6 * s, 0.9 * s, 0], [0, 0, -s * 0.5]], W, 1.1); k.poly([[u * 1.6 * s, 0.9 * s, 0.1], [u * 3.4 * s, 0.4 * s, -0.7 * s], [u * 1.5 * s, 0.8 * s, -0.5 * s]], hex('b9c4d2')); } k.poly([[-0.4 * s, 0.05, 0], [0, 0.05, 1.4 * s], [0.4 * s, 0.05, 0], [0, 0.05, -1.5 * s]], W, 1.1); k.poly([[-0.15 * s, 0, 1.3 * s], [0, 0, 1.9 * s], [0.15 * s, 0, 1.3 * s]], hex('ff9a2e')); k.soft = 0; };

export function build(t: Track, k: Kit, sp: Space, out: MeshChunk[]) {
  const { L, sea } = bay(t), G = L.at, rnd = sp.rnd, len = clamp(t.length, 500, 4500), per = (m: number) => Math.round(len / m), cx = (t.min[0] + t.max[0]) / 2, cz = (t.min[2] + t.max[2]) / 2;
  paintLand(L, k, out, (y, sl, x, z) => (y < sea + 0.6 ? WET : sl > 0.55 ? STONE[Math.floor((y + 5 * Math.sin(x * 0.03 + z * 0.02)) / 13 + 100) % 3] : mix(SAND[0], SAND[1], 0.5 + 0.5 * Math.sin(x * 0.04 + z * 0.03))), sea - 5);
  { const R = 400, S = hexes('1b9fd2 1793c8 23a9d8'), sh = hex('7fe3da'), x0 = t.min[0] - 330, x1 = t.max[0] + R, z0 = t.min[2] - R, z1 = t.max[2] + R; tiles(k, x0, z0, x1, z1, 80, 80, () => sea, (i, j, x, z) => mix(sh, S[(i * 5 + j * 3) % 3], smooth((boxDist(t, x, z) - 50) / 110))); splitChunks(k, out, 160);
    k.glow = true; k.at(0, sea + 0.5, 0); for (let i = 0; i < 46; i++) { const a = rnd() * TAU, d = 95 + rnd() * 130, x = cx + Math.cos(a) * ((t.max[0] - t.min[0]) / 2 + d), z = cz + Math.sin(a) * ((t.max[2] - t.min[2]) / 2 + d), w = 5 + rnd() * 7; if (G(x, z) > sea - 2) continue; k.poly([[x - w, 0, z], [x, 0, z + 1], [x + w, 0, z], [x, 0, z - 1]], hex('d7f7f5')); } k.glow = false; splitChunks(k, out, 120, 300); }
  // landmarks: the lighthouse close to the start, the beach ball by the finish
  const face = (x: number, z: number) => { const q = nearest(sp, x, z); return Math.atan2(q[0] - x, q[2] - z); }, prop = (p: number, r: number, h: number, near: number, f: (x: number, y: number, z: number) => void, sink = 1) => { const [x, z] = site(t, L, sp, p, r, h, near, p * 7), y = Math.min(G(x, z), ...[0, 1.57, 3.14, 4.71].map((a) => G(x + Math.cos(a) * r * 0.4, z + Math.sin(a) * r * 0.4))) - sink; sp.take(x, z, r, y, y + h); k.at(x, y, z, face(x, z)); f(x, y, z); done(k, out); };
  prop(0.06, 13, 74, 6, () => lighthouse(k, 60, 8.5)); prop(0.96, 25, 52, 3, () => { k.o[1] += 23; k.X = [0.94, 0.34, 0]; k.Y = [-0.32, 0.88, 0.34]; k.Z = [0.12, -0.32, 0.94]; beachBall(k, 25); });
  if (len > 1200) prop(0.52, 17, 40, 4, () => { // bucket and spade
    const c = GAY[4]; k.lathe([[8.5, 0], [12, 20], [13.2, 20], [13.2, 22.5], [11.5, 22.5]], 12, [c, c, GAY[1], GAY[1]], true); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI, b = ((i + 1) / 8) * Math.PI; bar(k, [Math.cos(a) * 12.4, 22 + Math.sin(a) * 12, 0], [Math.cos(b) * 12.4, 22 + Math.sin(b) * 12, 0], 0.7, W, 4); } for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; if (i & 1) k.poly([[Math.cos(a) * 10.2, 9, Math.sin(a) * 10.2], [Math.cos(a + 0.3) * 10.8, 12.5, Math.sin(a + 0.3) * 10.8], [Math.cos(a) * 11.6, 15.5, Math.sin(a) * 11.6], [Math.cos(a - 0.3) * 10.8, 12.5, Math.sin(a - 0.3) * 10.8]].reverse() as Vec3[], GAY[1], 1.1); }
    k.box(15, 3, -1, 17, 28, 1, GAY[1], 'y'); k.box(12.5, 28, -1.2, 19.5, 30.5, 1.2, GAY[0], ''); k.box(12, -6, -0.8, 20, 6, 0.8, GAY[0], 'y'); });
  if (len > 1200) prop(0.74, 14, 34, 3, () => sandcastle(k, 10, 2)); if (len > 3000) prop(0.3, 13, 70, 5, () => lighthouse(k, 48, 7)); if (len > 3000) prop(0.62, 20, 40, 4, () => { k.o[1] += 17; beachBall(k, 18); });
  pier(t, k, sp, out, sea, G);
  // tall things as high as the run: lookout towers, brollies on masts
  sp.along(per(170), 7, 26, (x, z, y) => { const g = G(x, z); return y - g < 14 || y - g > 190 ? [0, -1] : [g, y + 15]; }, (x, z, a, b, i, yaw) => { k.at(x, a, z, yaw); lookout(k, b - a - 15 - (i % 3) * 2, i); done(k, out); }, 5);
  sp.along(per(95), 6, 22, (x, z, y) => { const g = G(x, z); return y - g < 9 ? [0, -1] : [g, y + 6 + rnd() * 8]; }, (x, z, _a, b, i) => { const g = G(x, z); k.foot = 0.9; const h = Math.min(60, b - g); if (b - g > 60) { k.at(x, g, z); k.lathe([[0.45, 0], [0.45, b - g - 58]], 5, W, false); done(k, out); } brolly(k, x, b - h, z, h, 6.5, GAY[(i * 3) % 7], 0, i, i % 3 === 1 ? GAY[1] : W); k.foot = 0.82; done(k, out); }, 5);
  // rows of huts
  sp.along(per(150), 11, 24, (x, z, y) => { const g = G(x, z); return y - g > 45 || g < sea + 1 ? [0, -1] : [g, g + 12]; }, (x, z, a, _b, i, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); for (let q = -1; q < 2; q++) { const g = G(x + c * q * 7, z - s * q * 7); k.at(x, Math.max(a - 2, Math.min(a + 3, g)), z, yaw); hut(k, q * 7, GAY[(i * 2 + q + 7) % 7], 0.95); } done(k, out, 260); }, 4);
  // sandcastles, brollies with towels, loungers, small balls, rock pools of starfish
  sp.along(per(210), 8, 26, (x, z, y) => { const g = G(x, z); return y - g > 60 || g < sea + 1 ? [0, -1] : [g, g + 16]; }, (x, z, a, _b, i, yaw) => { k.at(x, a, z, yaw + 0.3); sandcastle(k, 4.6 + (i % 3), i); done(k, out, 210); }, 4);
  const camp = (x: number, z: number, a: number, _b: number, i: number) => { const u = rnd() * TAU, c = GAY[(i * 3 + 1) % 7]; brolly(k, x, a, z, 7.5, 5, c, 0.16, u); for (const s of i & 1 ? [-1, 1] : [1]) { const px = x + Math.cos(u) * 3.4 * s, pz = z - Math.sin(u) * 3.4 * s, g = G(px, pz) + 0.35; k.at(px, g, pz, u); k.poly([[-1.5, 0, -3.4], [-1.5, 0, 3.4], [1.5, 0, 3.4], [1.5, 0, -3.4]], GAY[(i + 3 + s) % 7]); k.poly([[-0.5, 0.06, -3.4], [-0.5, 0.06, 3.4], [0.5, 0.06, 3.4], [0.5, 0.06, -3.4]], W); } if (i % 3 === 0) { const px = x + 5, pz = z + 3; k.at(px, G(px, pz) + 1.3, pz); k.ball(0, 0, 0, 1.6, 7, 4, [GAY[0], W, GAY[4], W]); } };
  const flat = (h: number) => (x: number, z: number): [number, number] => { const g = G(x, z); return g < sea + 1 || Math.abs(G(x + 5, z) - G(x - 5, z)) + Math.abs(G(x, z + 5) - G(x, z - 5)) > 9 ? [0, -1] : [g, g + h]; };
  sp.along(per(54), 5, 24, (x, z, y) => (y - G(x, z) > 50 ? [0, -1] : flat(9)(x, z)), camp, 4); sp.spread(per(85), 5, 45, flat(9), camp, 3); splitChunks(k, out, 48, 190);
  // boats, kites, gulls, clouds
  for (let i = 0; i < 9 + per(400); i++) { const n = 9 + per(400), a = ((i + 0.5) / n) * 4.4 - 2.2, d = 120 + rnd() * 110, x = cx + Math.cos(a) * ((t.max[0] - t.min[0]) / 2 + d), z = cz + Math.sin(a) * ((t.max[2] - t.min[2]) / 2 + d); if (G(x, z) > sea - 3 || !sp.free(x, z, 14, sea, sea + 30, 5)) continue; k.at(x, sea + 0.3, z, rnd() * TAU); boat(k, 1.2 + rnd() * 0.9, GAY[i % 7], i & 1 ? W : GAY[(i + 1) % 7]); done(k, out); }
  sp.along(per(95), 5, 30, (_x, _z, y) => { const d = rnd() * 14 + 6; return [y + d - 20, y + d + 7]; }, (x, z, a, _b, i, yaw) => { kite(k, x, a + 20, z, i, yaw + (rnd() - 0.5)); done(k, out, 260); }, 6);
  sp.along(per(130), 5, 22, (_x, _z, y) => [y + 5, y + 14], (x, z, a) => { for (let q = 0; q < 2; q++) gull(k, x + q * 4 - 4, a + 3 + q * 1.7, z + (q % 2) * 4, rnd() * TAU, 1 + rnd() * 0.4); done(k, out, 170); }, 5);
  sp.along(per(280), 16, 80, (_x, _z, y) => { const d = 20 + rnd() * 45; return [y + d - 8, y + d + 8]; }, (x, z, a) => { k.at(x, a + 8, z, rnd() * 6); k.soft = 0.65; for (let j = -1; j < 2; j++) k.ball(j * 11, (1 - Math.abs(j)) * 3, j * 3, 11 - Math.abs(j) * 3, 7, 3, W, 0.55); k.soft = 0; done(k, out); }, 9);
}
const nearest = (sp: Space, x: number, z: number): Vec3 => { let b = 1e18, i = 0; const p = sp.p; for (let q = 0; q < p.length; q += 6) { const d = (p[q] - x) ** 2 + (p[q + 2] - z) ** 2; if (d < b) { b = d; i = q; } } return [p[i], p[i + 1], p[i + 2]]; };
/** The pier: runs out to sea from the beach at the foot of the course, helter-skelter and pavilion on the end; and the promenade with its hotels. */
function pier(t: Track, k: Kit, sp: Space, out: MeshChunk[], sea: number, G: (x: number, z: number) => number) {
  const x0 = t.max[0] + 12, z = t.min[2] + (t.max[2] - t.min[2]) * 0.38, y = sea + 9; { k.at(x0, y, z, Math.PI / 2); const S = 150; // local Z runs out to sea
    for (let i = 0; i < 6; i++) k.box(-7, -1.2, (i * S) / 6, 7, 0, ((i + 1) * S) / 6, WOOD[i & 1], 'yzZ'); k.box(-19, -1.2, S, 19, 0, S + 44, WOOD[0], 'yz'); for (let i = 1; i < 9; i++) for (const u of [-5.5, 5.5]) { bar(k, [u, -13, i * 18], [u, -1, i * 18], 0.6, DARK, 4); if (u < 0) bar(k, [-5.5, -8, i * 18], [5.5, -2, i * 18], 0.3, DARK, 3); } for (const u of [-17, 17]) for (const v of [S + 4, S + 40]) bar(k, [u, -13, v], [u, -1, v], 0.8, DARK, 4);
    for (const u of [-7, 7]) { k.box(u - 0.2, 1.6, 0, u + 0.2, 2.2, S, W, 'yzZ'); for (let i = 0; i < 6; i++) { const v = 12 + i * 25; bar(k, [u, 0, v], [u, 6.5, v], 0.2, DARK, 3); k.glow = true; k.ball(u, 7, v, 0.8, 5, 3, hex('ffe98a')); k.glow = false; } }
    // helter-skelter
    const hx = -8, hz = S + 14, H = 34; k.lathe([[6.4, 0], [4, H], [5.4, H], [5.4, H + 1.4]], 10, [GAY[1], W, GAY[0]], true, true, hx, hz); k.lathe([[4.8, H + 5], [0, H + 13]], 10, GAY[0], false, true, hx, hz); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; bar(k, [hx + Math.cos(a) * 4.4, H + 1, hz + Math.sin(a) * 4.4], [hx + Math.cos(a) * 4.4, H + 5.2, hz + Math.sin(a) * 4.4], 0.25, W, 3); }
    let P: Vec3[] | null = null; for (let i = 0; i <= 40; i++) { const f = i / 40, a = f * TAU * 3.5, yy = H * (1 - f) + 0.8, r = 4.2 + 2.3 * f, q: Vec3[] = [[hx + Math.cos(a) * r, yy, hz + Math.sin(a) * r], [hx + Math.cos(a) * (r + 3), yy, hz + Math.sin(a) * (r + 3)], [hx + Math.cos(a) * (r + 3.2), yy + 1.6, hz + Math.sin(a) * (r + 3.2)]]; if (P) { k.poly([P[0], q[0], q[1], P[1]], GAY[4]); k.poly([P[1], q[1], q[2], P[2]], i & 1 ? W : GAY[0]); } P = q; }
    // pavilion
    const px = 7, pz = S + 30; k.box(px - 10, 0, pz - 9, px + 10, 9, pz + 9, W); k.box(px - 10.6, 9, pz - 9.6, px + 10.6, 10.4, pz + 9.6, GAY[2]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(px - 8.4 + i * 4.6, 1.5, pz + s * 9 - 0.15, px - 5.4 + i * 4.6, 7, pz + s * 9 + 0.15, GAY[3], 'yY'); k.ball(px, 10.4, pz, 8, 10, 5, GAY[2], 0.95, 0.5); bar(k, [px, 17, pz], [px, 25, pz], 0.25, W, 3); k.poly([[px, 25, pz], [px, 21.6, pz], [px, 23.3, pz + 6]], GAY[0], 1.2); splitChunks(k, out, 90); }
  { // promenade
    const X = t.min[0] - 92, n = Math.max(6, Math.round((t.max[2] - t.min[2]) / 26)); for (let i = 0; i < n; i++) { const zz = t.min[2] + ((i + 0.5) / n) * (t.max[2] - t.min[2]), g = G(X, zz) - 1, h = 24 + ((i * 7) % 4) * 6, w = 10, c = mix(GAY[(i * 3) % 7], W, 0.55); if (!sp.free(X, zz, 13, g, g + h + 8, 5)) continue; sp.take(X, zz, 12, g, g + h + 8); k.at(X, g, zz, Math.PI / 2); k.box(-w, -4, -9, w, h, 9, c, 'yYz'); gable(k, -w, -9, w, 9, h, 7, 1, dim(GAY[(i * 3 + 2) % 7], 0.95), c); for (let r = 0; r < Math.floor(h / 7); r++) for (let q = 0; q < 3; q++) pane(k, -8 + q * 6, 2.4 + r * 7, -4 + q * 6, 6.4 + r * 7, 9.12, r || q !== 1 ? hex('bfe9f6') : DARK); k.box(-w - 0.4, 6.8, 9, w + 0.4, 8, 12, GAY[(i * 3) % 7], 'z', W); done(k, out); } }
}
