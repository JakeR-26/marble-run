import type { MeshChunk, Track, Vec3 } from '../../types.ts';
import { Geo, dim, mix, rng, splitChunks } from '../meshkit.ts';
import type { Kit } from '../meshkit.ts';
import type { RGB } from '../themes.ts';
import { Space, puff } from '../scenery.ts';
import { TAU, bar, clamp, done, hex, hexes, level, makeLand, paintLand, smooth } from './land.ts';
import type { Land } from './land.ts';

/** Deep jungle: hills that come down with the run, one river cut through them, a stepped temple or three. */
interface Wild { L: Land; /** x, y, z per point */ river: number[]; temples: [number, number, number][] }
const lands = new WeakMap<Track, Wild>(), TEMPLE = 36;
function wild(t: Track): Wild {
  let w = lands.get(t); if (w) return w;
  const L = makeLand(t, { drop: 9, steep: 0.7, pad: 60, out: 190, y: (mean, x, z, d) => mean - 3 + 9 * Math.sin(x * 0.041 + 0.7) * Math.cos(z * 0.036) + 5 * Math.sin(x * 0.09 + z * 0.07) + smooth((d - 20) / 170) * (34 + 26 * Math.sin(x * 0.023) * Math.sin(z * 0.019 + 1)) });
  // the river sets off under the first straight and feels its way downhill, never back towards itself
  const r0 = t.ribbons[0], s = 3 * Math.min(r0.n - 1, 30), river: number[] = []; let x = r0.P[s] + 20, z = r0.P[s + 2], a = Math.atan2(r0.T[s], r0.T[s + 2]) + 0.5, y = L.at(x, z) - 1;
  for (let i = 0; i < 110; i++) {
    river.push(x, y, z); let best = 1e9, turn = 0;
    for (let q = -4; q <= 4; q++) { const b = a + q * 0.2, px = x + Math.sin(b) * 42, pz = z + Math.cos(b) * 42; let c = L.at(px, pz) + 0.5 * L.at(x + Math.sin(b) * 90, z + Math.cos(b) * 90) + Math.abs(q) * 1.2; for (let j = 0; j < river.length - 15; j += 3) { const d = Math.hypot(river[j] - px, river[j + 2] - pz); if (d < 75) c += (75 - d) * 1.6; } if (c < best) { best = c; turn = q; } }
    a += clamp(turn * 0.2, -0.32, 0.32); x += Math.sin(a) * 13; z += Math.cos(a) * 13; if (x < t.min[0] - 150 || x > t.max[0] + 150 || z < t.min[2] - 150 || z > t.max[2] + 150) break;
    y = Math.min(y - 0.25, Math.max(y - 9, L.at(x, z) - 1));
  }
  const m = L.m; for (let i = 0; i < L.n; i++) for (let j = 0; j < m; j++) { let c = 1e9; for (let q = 0; q < river.length; q += 3) { const d = Math.hypot(L.xs[i] - river[q], L.zs[j] - river[q + 2]); if (d > 110) continue; c = Math.min(c, river[q + 1] - 2.2 + Math.max(0, d - 9 - L.cell) * 0.85); } if (c < L.h[i * m + j]) L.h[i * m + j] = c; }
  // temples stand where the riders are looking
  const temples: Wild['temples'] = [], sp = new Space(t, rng(91)); sp.ahead(Math.round(clamp(sp.metres / 1300, 1, 4)), TEMPLE, 80, 170, (px, pz) => { for (let q = 0; q < river.length; q += 3) if (Math.hypot(river[q] - px, river[q + 2] - pz) < TEMPLE + 22) return [0, 0]; const g = L.at(px, pz); return [g - 4, g + 58]; }, (px, pz) => { temples.push([px, level(L, px, pz, TEMPLE - 6), pz]); }, 8);
  w = { L, river, temples }; lands.set(t, w); return w;
}
export const ground = (t: Track): ((x: number, z: number) => number) => wild(t).L.at;

const LEAF = hexes('35ab40 55c044 229a52 74cc40'), DEEP = hexes('1c7a45 25883f 16694a'), TRUNK = hexes('8f6a48 7a5638'), STONE = hexes('d9cba4 c9b98f e6dab8'), MOSS = hex('6fae3e'), BLOOM = hexes('ff4f8f ff8a2b b04fe0 ff5a48 ffd23a'), WATER = hexes('38c5cf 2bb4c6'), FOAM = hex('e9fff6');

/** Flat-bottomed dome of leaves. */
const crown = (k: Kit, x: number, y: number, z: number, r: number, c: RGB, n = 7, flat = 0.7) => { k.foot = 0.66; k.ball(x, y, z, r, n, 2, [dim(c, 0.92), mix(c, [205, 240, 90], 0.3)], flat, 0.34); k.foot = 0.82; };
/** Rounder, fuller head of leaves for trees that are seen from close by. */
const head = (k: Kit, x: number, y: number, z: number, r: number, c: RGB, n = 7) => { k.foot = 0.62; k.lathe([[r * 0.66, y - r * 0.34], [r, y + r * 0.02], [r * 0.66, y + r * 0.46], [0, y + r * 0.66]], n, [dim(c, 0.84), mix(c, [205, 240, 90], 0.1), mix(c, [225, 250, 110], 0.38)], false, true, x, z, y); k.foot = 0.82; };
/** Tall forest tree with leaves in storeys, the top one at h; hanging vines. */
function kapok(k: Kit, x: number, y: number, z: number, h: number, i: number, rnd: () => number) {
  k.at(x, y, z, rnd() * 6); const r = 1.1 + h * 0.013, c = TRUNK[i & 1], s = 7.5 + rnd() * 2.5; k.foot = 0.6; k.lathe([[r * 2.6, -2], [r * 1.25, 5], [r, h * 0.55], [r * 0.7, h - 3]], 5, [c, c, dim(c, 1.1)], false); k.foot = 0.82;
  head(k, 0, h - 6, 0, s * 1.15, LEAF[i % 4], 8); const L = h > 30 && i % 2 ? 3 : 2; for (let q = 0; q < L; q++) { const a = q * 2.4 + i, u = h - 10 - q * 7.5, d = s * 0.6, X = Math.cos(a) * d, Z = Math.sin(a) * d; bar(k, [0, u - 5, 0], [X, u, Z], 0.45, c, 3); head(k, X, u - 0.5, Z, s * (0.72 - q * 0.08), LEAF[(i + q + 1) % 4], 6); }
  for (let u = h - 58, q = 0; u > 26 && q < 2; u -= 52, q++) { const a = i + q * 2.6, X = Math.cos(a) * r * 2.6, Z = Math.sin(a) * r * 2.6; crown(k, X, u, Z, s * 0.72, LEAF[(i + q) % 4], 6); } // tufts for the decks further down
  for (let q = 0; q < 2; q++) { const a = q * 2.1 + i * 2, X = Math.cos(a) * s * 0.8, Z = Math.sin(a) * s * 0.8, l = 8 + rnd() * 9; k.poly([[X - 0.18, h - 5, Z], [X + 0.18, h - 5, Z], [X + 0.12, h - 5 - l, Z + 0.3], [X - 0.12, h - 5 - l, Z + 0.3]], DEEP[q]); }
}
/** Clump of huge arching leaves, about s metres high. */
function leaves(k: Kit, x: number, y: number, z: number, s: number, i: number, rnd: () => number, n = 7) {
  k.at(x, y, z, rnd() * 6); const g = LEAF[i % 4], g2 = mix(g, [190, 235, 80], 0.35); for (let q = 0; q < n; q++) { const a = (q / n) * TAU + rnd() * 0.4, c = Math.cos(a), e = Math.sin(a), l = s * (0.75 + rnd() * 0.35), w = l * 0.2, up = q & 1 ? 1 : 0.72, P = (d: number, h: number, o: number): Vec3 => [c * d - e * o, h, e * d + c * o], A = P(0.2, 0, 0), M = P(l * 0.42, l * 0.8 * up, 0), T = P(l * 1.02, l * 0.5 * up, 0); for (const o of [-1, 1]) { const E = P(l * 0.42, l * 0.72 * up, o * w * 1.3); k.poly(o > 0 ? [A, M, E] : [A, E, M], o > 0 ? g : g2, 0.85, 1); k.poly(o > 0 ? [M, T, E] : [M, E, T], o > 0 ? g : g2, 1.05); } }
}
/** Big daisy-like flower facing the run on a bent stalk; h = height of the bloom. */
function flower(k: Kit, x: number, y: number, z: number, h: number, r: number, yaw: number, c: RGB, i: number) {
  k.at(x, y, z, yaw); bar(k, [0, -1, -r * 0.6], [0, h, -0.2], 0.3 + h * 0.006, DEEP[1], 4); for (const s of [-1, 1]) k.poly([[0, h * 0.3, -r * 0.4], [s * r * 0.9, h * 0.3 + r * 0.7, 0], [s * r * 1.5, h * 0.3 + r * 0.5, 0.6], [s * r * 0.7, h * 0.3 - r * 0.1, 0.3]], LEAF[3]);
  const o = k.o, Z = k.Z, X = k.X; k.frame([o[0], y + h, o[2]], X, [-Z[0] * 0.45, 0.893, -Z[2] * 0.45], [Z[0] * 0.893, 0.45, Z[2] * 0.893]); const n = 6, c2 = mix(c, [255, 250, 230], 0.35);
  for (let q = 0; q < n; q++) { const a = (q / n) * TAU, C = Math.cos(a), S = Math.sin(a), P = (d: number, w: number, e: number): Vec3 => [C * d - S * w, S * d + C * w, e]; k.poly([[0, 0, 0], P(r * 0.62, -r * 0.42, r * 0.22), P(r * 0.66, 0, r * 0.08), P(r * 0.62, r * 0.42, r * 0.22)], c2, 1.05); k.poly([P(r * 0.62, -r * 0.42, r * 0.22), P(r * 1.08, 0, r * 0.3), P(r * 0.62, r * 0.42, r * 0.22), P(r * 0.66, 0, r * 0.08)], c, 1.05); }
  k.ball(0, 0, r * 0.12, r * 0.26, 6, 3, hex(i & 1 ? 'fff1b0' : 'ffd23a')); }
function toucan(k: Kit, x: number, y: number, z: number, s: number, yaw: number, i: number, fly: boolean) {
  k.at(x, y, z, yaw); const red = i % 2 === 1, K = hex(red ? 'e63a34' : '27303f'), W = hex('fff6dc'), beak = red ? hexes('fff1cf 3c3a4a 27303f') : hexes('ffb21f ff7d1f e8392e'), wing = hexes(red ? 'ffc62b 2b7fea' : '39506e 2bb8ea'), o = k.o, X = k.X, Z = k.Z, by = fly ? 0.35 : 0.95, F = (dy: number, dz: number, p: number) => { const a = Math.cos(p), b = Math.sin(p); k.frame([o[0] + Z[0] * dz * s, o[1] + dy * s, o[2] + Z[2] * dz * s], X, [Z[0] * a, b, Z[2] * a], [-Z[0] * b, a, -Z[2] * b]); };
  F(0, 0, by); k.lathe([[0, -1.8 * s], [0.75 * s, -1 * s], [1.05 * s, 0.1 * s], [0.75 * s, 1.1 * s], [0, 1.6 * s]], 7, [K, K, K, W], false); k.poly([[-0.4 * s, -1.4 * s, 0], [0.4 * s, -1.4 * s, 0], [0.75 * s, -3.6 * s, 0], [-0.75 * s, -3.6 * s, 0]], K, 1.3);
  const hy = fly ? 0.9 : 1.75, hz = fly ? 1.7 : 1; F(hy, hz, 1.5); k.ball(0, 0, 0, 0.82 * s, 6, 3, K); F(hy, hz + 0.6, 0.12); k.lathe([[0.52 * s, 0], [0.56 * s, 0.8 * s], [0.4 * s, 1.7 * s], [0, 2.4 * s]], 5, beak, false); k.at(x, y, z, yaw);
  for (const e of [-1, 1]) { k.ball(e * 0.62 * s, (hy + 0.25) * s, (hz + 0.35) * s, 0.3 * s, 4, 2, W); if (fly) for (const [a, b, c] of [[0.6, 3.2, wing[0]], [3.2, 5, wing[1]]] as [number, number, RGB][]) { const h = (q: number) => 0.45 * s + q * 0.42 * s * (i & 1 ? 1 : 0.5); k.poly([[e * a * s, h(a), 0.9 * s], [e * b * s, h(b), (b > 4 ? 0 : 0.8) * s], [e * b * s, h(b), (b > 4 ? -0.6 : -1) * s], [e * a * s, h(a), -0.8 * s]], c, 1.1); } }
}
function butterfly(k: Kit, x: number, y: number, z: number, s: number, yaw: number, c: RGB) { k.at(x, y, z, yaw); for (const e of [-1, 1]) { k.poly([[0, 0, s * 0.1], [e * s, s * 0.7, s * 0.7], [e * s * 1.15, s * 0.8, 0], [0, 0, -s * 0.1]], c, 1.1); k.poly([[0, 0, 0], [e * s * 0.95, s * 0.6, -s * 0.05], [e * s * 0.7, s * 0.45, -s * 0.75]], mix(c, [255, 255, 255], 0.4), 1.1); } bar(k, [0, 0, s * 0.45], [0, 0, -s * 0.5], s * 0.06, hex('27303f'), 3); }
/** Stepped pyramid, stairs on all four sides, painted trims and a crowned house on top. */
function temple(k: Kit, x: number, y: number, z: number, yaw: number) {
  const B = 32, n = 6, H = 6.6, red = hex('d8452f'), teal = hex('1fa39a'), gold = hex('ffc93e'); k.at(x, y, z, yaw); k.foot = 0.72;
  for (let i = 0; i < n; i++) { const b = B - i * 4.4, y0 = i * H - (i ? 0 : 5), c = STONE[i % 3]; k.box(-b, y0, -b, b, (i + 1) * H - 1.4, b, c, 'yY'); k.box(-b - 0.7, (i + 1) * H - 1.4, -b - 0.7, b + 0.7, (i + 1) * H, b + 0.7, i % 2 ? red : teal, 'y', i % 3 === 1 ? MOSS : STONE[2]); }
  const T = n * H, run = B - (n - 1) * 4.4; for (let s = 0; s < 4; s++) { k.at(x, y, z, yaw + s * Math.PI / 2); const m = 9; for (let i = 0; i < m; i++) { const q0 = B + 6 - ((B + 6 - run) * i) / m, y1 = (T * (i + 1)) / m; k.box(-5, y1 - T / m - 0.2, run - 1, 5, y1, q0, STONE[2], 'yz'); } for (const e of [-1, 1]) k.poly(e > 0 ? [[5, 0, B + 7], [6.6, 0, B + 7], [6.6, T + 1.4, run + 0.6], [5, T + 1.4, run + 0.6]] : [[-6.6, 0, B + 7], [-5, 0, B + 7], [-5, T + 1.4, run + 0.6], [-6.6, T + 1.4, run + 0.6]], gold), k.poly(e > 0 ? [[6.6, -2, B + 7], [6.6, -2, run], [6.6, T + 1.4, run + 0.6]] : [[-6.6, -2, run], [-6.6, -2, B + 7], [-6.6, T + 1.4, run + 0.6]], STONE[1]); }
  k.at(x, y + T, z, yaw); k.box(-7.4, 0, -7.4, 7.4, 8, 7.4, STONE[0], 'yY'); k.box(-9, 8, -9, 9, 10.4, 9, red, '', MOSS); k.box(-6, 10.4, -6, 6, 13, 6, STONE[1], 'y'); k.box(-1.4, 13, -5, 1.4, 17, 5, gold, 'y'); k.box(-5, 13, -1.4, 5, 17, 1.4, gold, 'y'); k.foot = 0.82;
  for (let s = 0; s < 4; s++) { k.at(x, y + T, z, yaw + s * Math.PI / 2); k.poly([[-2.4, 0, 7.5], [2.4, 0, 7.5], [1.8, 5.8, 7.5], [-1.8, 5.8, 7.5]], hex('3c3a4a')); for (const e of [-1, 1]) k.poly([[e * 5 - 1.1, 3, 7.5], [e * 5 + 1.1, 3, 7.5], [e * 5 + 1.1, 5.4, 7.5], [e * 5 - 1.1, 5.4, 7.5]], teal, 1.1); }
}
/** Mossy stone idol, h metres tall. */
function idol(k: Kit, x: number, y: number, z: number, h: number, yaw: number, i: number) {
  const u = h / 16, c = STONE[i % 3], d = hex('6a5f52'); k.at(x, y, z, yaw); k.foot = 0.62; k.box(-5.4 * u, -4, -4.4 * u, 5.4 * u, 3 * u, 4.4 * u, STONE[(i + 1) % 3], 'y', MOSS); k.box(-4 * u, 3 * u, -3.4 * u, 4 * u, 13 * u, 3.2 * u, c, 'y'); k.box(-5 * u, 12.6 * u, -4 * u, 5 * u, 14.4 * u, 4 * u, BLOOM[(i * 3) % 5], '', MOSS); k.lathe([[3 * u, 14.4 * u], [2.2 * u, 17 * u], [0, 18 * u]], 6, hex('ffc93e'), false);
  k.box(-0.9 * u, 6.4 * u, 3 * u, 0.9 * u, 10.4 * u, 4.4 * u, c, 'z'); k.box(-2.6 * u, 4 * u, 3.1 * u, 2.6 * u, 5.6 * u, 3.4 * u, d, 'z'); for (const e of [-1, 1]) { k.box(e * 2.3 * u - 1.1 * u, 8.6 * u, 3.1 * u, e * 2.3 * u + 1.1 * u, 10.8 * u, 3.6 * u, hex('fff6dc'), 'z'); k.box(e * 2.3 * u - 0.5 * u, 9 * u, 3.5 * u, e * 2.3 * u + 0.5 * u, 10 * u, 3.8 * u, d, 'z'); k.box(e * 4.6 * u - 0.9 * u, 6 * u, -1.4 * u, e * 4.6 * u + 0.9 * u, 11 * u, 1.4 * u, STONE[(i + 2) % 3], 'y'); } k.foot = 0.82;
}
/** Table mountain with a waterfall down the side that faces the run. */
function falls(k: Kit, x: number, y: number, z: number, h: number, r: number, yaw: number, i: number, rnd: () => number) {
  const n = 8, R = hexes('a5826a 8f6f5c b8967a'), w = [1.25, 1.02, 1.1, 0.96, 1.06], top = Math.max(18, Math.min(h, 80)), y0 = h - top; k.at(x, y, z, yaw); k.foot = 0.62; const rings: [number, number][] = [[r * 1.3, -4]]; if (y0 > 4) rings.push([r * 1.1, y0]); for (let q = 1; q < 5; q++) rings.push([r * w[q], y0 + (top * q) / 5]); rings.push([r * 1.02, h - 2.5], [r * 1.1, h - 2], [r * 0.9, h]);
  const t0 = Math.PI / 2 - Math.PI / n; k.lathe(rings, n, rings.slice(1).map((_, q) => (q >= rings.length - 3 ? LEAF[q & 1] : R[(q + i) % 3])), true, true, 0, 0, t0); k.foot = 0.82;
  // water: down the flat face at +Z, steps out over each ledge
  const f = Math.cos(Math.PI / n), W = r * 0.34; let px = r * 0.35, py = h + 0.35; k.glow = true; const pts: [number, number][] = [[px, py], [r * 1.12 * f + 0.8, h + 0.1]]; for (let q = rings.length - 4; q >= 0; q--) pts.push([Math.max(rings[q][0] * f + 1.2, pts[pts.length - 1][0] + 0.3), Math.max(rings[q][1], -1)]);
  for (let q = 0; q + 1 < pts.length; q++) { const [a, b] = pts[q], [c, d] = pts[q + 1], g = 0.9 + q * 0.12; for (const [u0, u1, col] of [[-1, -0.55, FOAM], [-0.55, 0.05, hex('9be9e8')], [0.05, 0.5, hex('c4f6ee')], [0.5, 1, FOAM]] as [number, number, RGB][]) k.poly([[u0 * W * g, b, a], [u1 * W * g, b, a], [u1 * W * (g + 0.12), d, c], [u0 * W * (g + 0.12), d, c]], q ? col : WATER[0]); }
  k.glow = false; const e = pts[pts.length - 1]; for (let q = 0; q < 3; q++) { k.soft = 0.7; k.ball((q - 1) * W * 0.8, e[1] + 0.8, e[0] + 1.5 + rnd(), 2.8 + rnd() * 1.4, 6, 2, FOAM, 0.6, 0.3); } k.soft = 0;
  crown(k, -r * 0.5, h + 1, -r * 0.2, r * 0.5, LEAF[i % 4]); crown(k, r * 0.55, h + 0.5, -r * 0.1, r * 0.42, LEAF[(i + 1) % 4]);
}

export function build(t: Track, k: Kit, sp: Space, out: MeshChunk[]) {
  const { L, river, temples } = wild(t), G = L.at, rnd = sp.rnd, M = Math.min(sp.metres, 400 + sp.metres * 0.72), per = (n: number) => Math.max(1, Math.round((n * M) / 1500)), end = (far = Infinity) => done(k, out, far);
  const grass = hexes('4fae3c 5cba42 46a43e'), deep = hexes('2f8f45 278443'), earth = hexes('a9764a 976640');
  paintLand(L, k, out, (_y, sl, x, z, i) => (sl > 0.95 ? earth[i & 1] : Math.sin(x * 0.03 + 1.4 * Math.sin(z * 0.024)) > 0.25 ? deep[i & 1] : grass[i % 3]));
  const wet = (x: number, z: number, d: number) => { for (let q = 0; q < river.length; q += 3) if ((river[q] - x) ** 2 + (river[q + 2] - z) ** 2 < d * d) return true; return false; };
  const stand = (x: number, z: number, h: number, d = 13): [number, number] => { if (wet(x, z, d)) return [0, 0]; const g = G(x, z); return [g - 1, g + h]; };
  { // the river: broad bands of blue with foam at the banks, white where it tumbles
    k.at(0, 0, 0); k.glow = true; const N = river.length / 3, W = 9.5, side = (i: number, u: number): Vec3 => { const a = 3 * Math.max(0, i - 1), b = 3 * Math.min(N - 1, i + 1), dx = river[b] - river[a], dz = river[b + 2] - river[a + 2], l = Math.hypot(dx, dz) || 1; return [river[3 * i] + (dz / l) * u * W, river[3 * i + 1], river[3 * i + 2] - (dx / l) * u * W]; };
    for (let i = 0; i + 1 < N; i++) { const fall = river[3 * i + 1] - river[3 * i + 4]; for (const [a, b, c] of [[-1.12, -0.8, FOAM], [-0.8, 0.1, WATER[i & 1]], [0.1, 0.8, mix(WATER[i & 1], [160, 245, 235], 0.25)], [0.8, 1.12, FOAM]] as [number, number, RGB][]) k.poly([side(i, a), side(i, b), side(i + 1, b), side(i + 1, a)], fall > 3.5 ? mix(c, FOAM, i & 1 ? 0.75 : 0.55) : c); } k.glow = false; splitChunks(k, out, 70);
    for (let i = 3; i + 3 < N; i += 5) { const p = side(i, i & 1 ? 1.15 : -1.15); k.at(p[0], p[1], p[2], i); k.lathe([[2.6, -2], [2.3, 1], [1, 2.2]], 6, STONE[i % 3], true); } splitChunks(k, out, 70, 200);
  }
  temples.forEach(([x, y, z], i) => { sp.take(x, z, TEMPLE, y - 6, y + 62); temple(k, x, y, z, i * 0.7 + 0.25); splitChunks(k, out, 90); });
  // table mountains with waterfalls, some straight ahead and some beside the run
  sp.ahead(per(2) + 1, 17, 70, 135, (x, z, y) => { if (wet(x, z, 27)) return [0, 0]; const g = G(x, z); return [g - 3, Math.max(g + 30, y + 14 + rnd() * 18)]; }, (x, z, a, b, i, yaw) => { falls(k, x, a + 3, z, b - a - 5, 13 + rnd() * 2, yaw, i + 1, rnd); if (b - a > 90) splitChunks(k, out, 80); else end(); }, 8);
  sp.along(per(3), 13, 26, (x, z, y) => { if (wet(x, z, 24)) return [0, 0]; const g = G(x, z); return [g - 3, Math.max(g + 26, y + 6 + rnd() * 14)]; }, (x, z, a, b, i, yaw) => { falls(k, x, a + 3, z, b - a - 5, 9.5 + rnd() * 1.5, yaw, i, rnd); if (b - a > 90) splitChunks(k, out, 80); else end(); }, 6);
  sp.along(per(5), 7, 12, (x, z) => stand(x, z, 21, 17), (x, z, a, _b, i, yaw) => { idol(k, x, a + 1, z, 17 + rnd() * 4, yaw, i); end(240); }, 4);
  sp.along(per(16), 10, 22, (x, z, y) => { const s = stand(x, z, 0, 15); return s[0] || s[1] ? [s[0], Math.max(s[1] + 24 + rnd() * 10, y + 5 + rnd() * 16)] : s; }, (x, z, a, b, i) => { kapok(k, x, a + 1, z, b - a - 4, i, rnd); if (b - a > 70) splitChunks(k, out, 70, 235); else end(235); }, 3.5);
  sp.along(per(12), 4.5, 9, (x, z, y) => { const s = stand(x, z, 0); return s[0] || s[1] ? [s[0], Math.max(s[1] + 9, Math.min(s[1] + 46, y + 1 + rnd() * 5))] : s; }, (x, z, a, b, i, yaw) => { flower(k, x, a + 1, z, b - a - 3, 3.2 + rnd() * 1.4, yaw, BLOOM[i % 5], i); if (b - a > 17) leaves(k, x, a + 1, z, 6, i, rnd, 5); end(220); }, 2.5);
  sp.along(per(26), 6, 15, (x, z) => stand(x, z, 10, 12), (x, z, a, _b, i) => { leaves(k, x, a + 0.8, z, 7.5 + rnd() * 3.5, i, rnd); end(170); }, 2);
  // birds and butterflies at eye level
  sp.along(per(7), 6, 16, (_x, _z, y) => { const d = rnd() * 9; return [y - 2 + d, y + 4 + d]; }, (x, z, a, b, i, yaw) => { toucan(k, x, (a + b) / 2, z, 1.15 + rnd() * 0.35, yaw + (i & 1 ? 1.5 : -1.5), i, true); end(200); }, 2.5);
  sp.along(per(12), 3, 9, (_x, _z, y) => [y + 1, y + 5], (x, z, a, b, i) => { butterfly(k, x, (a + b) / 2, z, 1.7 + rnd() * 0.7, rnd() * 6, hexes('2b9bff ff8a2b ffd23a ff5fa8')[i % 4]); end(130); }, 1.5);
  // scraps of cloud caught between the treetops
  sp.along(per(6), 12, 46, (_x, _z, y) => { const d = rnd() * 26 - 4; return [y - 6 + d, y + 6 + d]; }, (x, z, a) => { puff(k, x, a + 6, z, 7.5 + rnd() * 4, rnd, hex('fbfde6'), 3); end(); }, 8);
  // the forest behind: plain domes on sticks, and bushes on the floor
  sp.spread(per(24), 8, 95, (x, z) => { const s = stand(x, z, 0, 16); return s[0] || s[1] ? [s[0], s[1] + 17 + rnd() * 12] : [1, 0]; }, (x, z, a, b, i) => { k.at(x, a, z, rnd() * 6); const h = b - a, c = LEAF[i % 4]; k.lathe([[1.3, -2], [0.8, h - 5]], 4, TRUNK[i & 1], false); crown(k, 0, h - 6, 0, 8.5 + rnd() * 2, c, 7, 0.62); if (i & 1) crown(k, 4, h - 11, 2, 5.5, LEAF[(i + 2) % 4], 6); }, 4); splitChunks(k, out, 60, 225);
  sp.spread(per(22), 4, 40, (x, z) => { const s = stand(x, z, 5, 12); return s[1] ? s : [1, 0]; }, (x, z, a, _b, i) => { k.at(x, a + 0.5, z, rnd() * 6); const s = 3 + rnd() * 2; crown(k, 0, 0, 0, s, i % 3 ? LEAF[i % 4] : DEEP[i % 3], 6, 0.75); if (i % 4 === 0) k.ball(s * 0.5, s * 0.55, s * 0.4, 0.8, 5, 3, BLOOM[i % 5]); }, 2); splitChunks(k, out, 50, 170);
  // drifting mist, low down
  sp.spread(per(6), 14, 20, (x, z) => { const g = G(x, z); return [g + 3, g + 8]; }, (x, z, a) => { k.at(x, a + 1, z, rnd() * 6); k.glow = true; k.alpha = 105; k.ball(0, 0, 0, 13 + rnd() * 5, 8, 2, hex('eefad2'), 0.16, 0.5); k.ball(9, 0.5, 4, 8, 7, 2, hex('f4fde0'), 0.16, 0.5); k.alpha = 255; k.glow = false; out.push(k.g.chunk(true, 190)); k.g = new Geo(); }, 4);
}
