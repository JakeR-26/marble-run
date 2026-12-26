import type { MeshChunk, Track, Vec3 } from '../../types.ts';
import type { Kit } from '../meshkit.ts';
import { dim, mix, rng, splitChunks } from '../meshkit.ts';
import type { RGB } from '../themes.ts';
import { Space } from '../scenery.ts';
import { TAU, bar, boxDist, clamp, clear, done, gable, hex, hexes, level, makeLand, paintLand, pane, site, smooth } from './land.ts';
import type { Land } from './land.ts';

/** A storybook kingdom at apricot o'clock: quilted fields, cream towers with bright hats, somebody else's dragon. */
interface Realm { L: Land; forts: [number, number, number, number][] /* x, y, z, size */; dragons: Realm['forts'] }
const lands = new WeakMap<Track, Realm>();
function realm(t: Track): Realm {
  let v = lands.get(t); if (v) return v;
  const L = makeLand(t, { drop: 6, steep: 0.75, pad: 45, out: 180, y: (mean, x, z, d) => mean - 1 + 11 * Math.sin(x * 0.033 + 2) * Math.cos(z * 0.036 + 0.6) + 5 * Math.sin(x * 0.07 - z * 0.05) - 0.3 * Math.min(d, 70) + smooth((d - 60) / 160) * (22 + 26 * Math.sin(x * 0.02 + 1) * Math.sin(z * 0.022 + 1.3)) });
  // castles with their moats need level ground, so they are settled here; supports ask for the ground before the scenery is built
  const sp = new Space(t, rng(5)), forts: Realm['forts'] = []; for (const [p, s] of [[0.95, 1], [0.08, 0.62], ...(t.length > 2600 ? [[0.5, 0.8]] : []), ...(t.length > 3700 ? [[0.28, 0.6], [0.72, 0.7]] : [])]) { const r = 57 * s, [x, z] = site(t, L, sp, p, r, 95 * s, 0, p * 5); if (!sp.free(x, z, r, L.at(x, z) - 30, L.at(x, z) + 90 * s, 2)) continue; const y = level(L, x, z, 50 * s, L.at(x, z) + 2); sp.take(x, z, r, y - 40, y + 95 * s); forts.push([x, y, z, s]); }
  const dragons: Realm['forts'] = []; for (const [p, s] of [[0.66, 1], ...(t.length > 2600 ? [[0.2, 0.7]] : []), ...(t.length > 3700 ? [[0.42, 0.85]] : [])]) { const r = 24 * s, [x, z] = site(t, L, sp, p, r, 32 * s, 0, p * 4); if (!sp.free(x, z, r, L.at(x, z) - 15, L.at(x, z) + 30 * s, 2)) continue; const y = level(L, x, z, 20 * s, L.at(x, z) + 1); sp.take(x, z, r, y - 40, y + 32 * s); dragons.push([x, y, z, s]); }
  v = { L, forts, dragons }; lands.set(t, v); return v;
}
export const ground = (t: Track): ((x: number, z: number) => number) => realm(t).L.at;

const STONE = hexes('f7e4bf ecd4a8 fdf0d6'), CLIFF = hexes('c2ab92 b19a84 d0bba3'), GRASS = hexes('62b944 55ad3e 72c64f'), FIELD = hexes('62b944 8fce52 f0cd5a 4da53f 7fc64c c9d95a'), HAT = hexes('e2404c 2f78dd f2a31f 1fa58f e2404c 8a4fd0'), PLASTER = hex('fff3da'), HATBAND = hex('dcc49c'), BEAM = hex('7a4a2c'), TILE = hexes('e0663a cf5432'), DOOR = hex('6b3f26'), WATER = hexes('38b3e0 4cc0e8'), TREES = hexes('2f9147 47a84c 257d45 ff9fc0');

/** Pennant on a pole from y, flying along +X. */
const pennant = (k: Kit, x: number, y: number, z: number, h: number, c: RGB, s = 1) => { bar(k, [x, y, z], [x, y + h, z], 0.16 * s, BEAM, 3); k.poly([[x, y + h, z], [x, y + h - 2.6 * s, z], [x + 3.2 * s, y + h - 2.2 * s, z + 0.5 * s], [x + 5.6 * s, y + h - 1.1 * s, z]], c, 1.2); };
/** Round tower with a bright cone hat, or an open crown when hat is null. */
function tower(k: Kit, x: number, z: number, r: number, y0: number, h: number, hat: RGB | null, n = 8, flag = true, stone = STONE[0]) {
  k.foot = 0.78; const R = r * 1.22; k.lathe([[r * 1.1, y0], [r * 0.94, h - r * 1.5], [R, h - r * 0.8], [R, h]], n, [stone, HATBAND, stone], !hat, true, x, z); k.foot = 0.82;
  if (hat) { const H = r * 2.7; k.lathe([[R * 1.14, h - 0.1 * r], [r * 0.5, h + H * 0.6], [0, h + H]], n, [hat, dim(hat, 1.1)], false, true, x, z); if (flag) pennant(k, x, h + H - 0.6, z, r * 1.3 + 1.6, hat === HAT[2] ? HAT[0] : HAT[2], 0.35 + r * 0.1); }
  else { for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU, c = Math.cos(a) * R * 0.86, s = Math.sin(a) * R * 0.86, w = r * 0.24; k.box(x + c - w, h, z + s - w, x + c + w, h + r * 0.46, z + s + w, stone, 'yx'); } if (flag) pennant(k, x, h, z, r * 2.4, HAT[0], 0.35 + r * 0.1); }
}
const slits = (k: Kit, x: number, z: number, r: number, y: number, s: number) => { pane(k, x - s * 0.5, y, x + s * 0.5, y + s * 2.2, z + r + 0.12, hex('4b5a7d')); };
/** Wall along X with merlons, top at y1. */
function wall(k: Kit, x0: number, x1: number, z: number, y0: number, y1: number, d: number, m: number) { k.foot = 0.8; k.box(x0, y0, z - d, x1, y1, z + d, STONE[1], 'yxX', STONE[2]); k.foot = 0.95; const n = Math.max(2, Math.round((x1 - x0) / m / 2)); for (let i = 0; i < n; i++) { const u = x0 + ((i + 0.5) / n) * (x1 - x0), w = ((x1 - x0) / n) * 0.27; k.box(u - w, y1, z + d - 0.9, u + w, y1 + m * 0.75, z + d, STONE[0], 'yz'); } k.foot = 0.82; }

/** The castle: moat, drawbridge, curtain wall, keep. Front to +Z. */
function fort(k: Kit, x: number, y: number, z: number, yaw: number, s: number, i: number, G: (x: number, z: number) => number, sp: Space) {
  const at = (a = 0) => k.at(x, y, z, yaw + a), A = 31 * s; at();
  for (let j = 0; j < 16; j++) { const a = (j / 16) * TAU, b = ((j + 1) / 16) * TAU, P = (u: number, r: number, h: number): Vec3 => [Math.cos(u) * r, h, Math.sin(u) * r]; k.poly([P(a, 40 * s, 0.7), P(b, 40 * s, 0.7), P(b, 51 * s, 0.7), P(a, 51 * s, 0.7)].reverse(), WATER[j & 1], 1.05); k.poly([P(a, 51 * s, 0.7), P(b, 51 * s, 0.7), P(b, 53.5 * s, 1.5), P(a, 53.5 * s, 1.5)].reverse(), STONE[2]); }
  k.lathe([[42 * s, -3], [40 * s, 2.6 * s], [38 * s, 3 * s]], 16, [CLIFF[0], GRASS[0]], true);
  const h = 17 * s, b = 2 * s; for (let q = 0; q < 4; q++) { at(q * Math.PI / 2); if (q) wall(k, -A, A, A * 0.86, b, h, 1.7 * s, 3 * s); else { wall(k, -A, -8 * s, A * 0.86, b, h, 1.7 * s, 3 * s); wall(k, 8 * s, A, A * 0.86, b, h, 1.7 * s, 3 * s); } }
  at(); for (const u of [-1, 1]) for (const v of [-1, 1]) tower(k, u * A * 0.88, v * A * 0.86, 6 * s, b, 25 * s, HAT[(i + 1) % 6], 7); // corners
  { const g = A * 0.9; k.box(-9 * s, b, g - 6 * s, 9 * s, 21 * s, g + 4 * s, STONE[0], 'y'); for (const u of [-1, 1]) tower(k, u * 9 * s, g + 2 * s, 4 * s, b, 26 * s, HAT[i % 6], 7, false); const zz = g + 4.15 * s; k.poly([[-4.4 * s, b, zz], [4.4 * s, b, zz], [4.4 * s, 10 * s, zz], [2.6 * s, 13 * s, zz], [0, 14 * s, zz], [-2.6 * s, 13 * s, zz], [-4.4 * s, 10 * s, zz]], hex('4a2f22')); for (let j = -1; j < 2; j++) pane(k, j * 2.4 * s - 0.3 * s, b, j * 2.4 * s + 0.3 * s, 12.6 * s, zz + 0.1, hex('b98a4a')); pane(k, -3 * s, 14.8 * s, 3 * s, 20 * s, zz, HAT[i % 6], 1.1); pane(k, -0.7 * s, 15.2 * s, 0.7 * s, 19.6 * s, zz + 0.1, HAT[2], 1.2); pane(k, -2.4 * s, 16.8 * s, 2.4 * s, 18 * s, zz + 0.1, HAT[2], 1.2);
    k.box(-4 * s, 1.2, g + 4 * s, 4 * s, 2.4 * s, 54 * s, BEAM, 'yz', hex('b98a4a')); for (const u of [-3.8, 3.8]) bar(k, [u * s, 14 * s, zz], [u * s, 2.6 * s, 47 * s], 0.22 * s, hex('5b6478'), 3); }
  // keep
  k.box(-13 * s, b, -13 * s, 13 * s, 34 * s, 9 * s, STONE[2], 'y'); for (const u of [-1, 1]) for (const v of [-1, 1]) tower(k, u * 13 * s, v * 11 * s - 2 * s, 4.6 * s, b, (u * v > 0 ? 46 : 40) * s, HAT[(i + (u > 0 ? 0 : 3)) % 6], 7); tower(k, 0, -4 * s, 8 * s, 30 * s, 58 * s, HAT[i % 6], 9); slits(k, 0, -4 * s, 7.8 * s, 44 * s, 2.4 * s); for (const u of [-6.5, 0, 6.5]) for (const v of [12, 22]) { pane(k, (u - 1.4) * s, v * s, (u + 1.4) * s, (v + 5) * s, 9.15 * s, hex('4b5a7d')); } for (const u of [-1, 1]) pane(k, (u * 10 - 1.6) * s, 14 * s, (u * 10 + 1.6) * s, 31 * s, 9.2 * s, HAT[i % 6], 1.1);
  for (let j = 0; j < 7; j++) { const a = j * 0.9 + 0.5, r = 57 * s, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, g = G(px, pz); if (sp.free(px, pz, 4, g, g + 15, 4)) tree(k, px, g - 0.5, pz, 9 + (j % 3) * 2, j); }
}
/** Lollipop trees and poplars. */
function tree(k: Kit, x: number, y: number, z: number, h: number, i: number) { k.at(x, y, z, i); const c = TREES[i % 7 === 5 ? 3 : i % 3]; k.lathe([[h * 0.06, -1], [h * 0.05, h * 0.42]], 4, BEAM, false); if (i % 4 === 1) k.lathe([[0, h * 0.2], [h * 0.2, h * 0.4], [h * 0.16, h * 0.8], [0, h * 1.25]], 6, c, false, false); else k.ball(0, h * 0.66, 0, h * 0.36, 6, 3, c, 0.95); }
/** Half-timbered house, about 9 by 8, door to +Z. */
function house(k: Kit, x: number, z: number, i: number, y = 0) {
  const w = 4.6, d = 4, h = 4.4 + (i % 3) * 1.6, c = [PLASTER, hex('ffe2b0'), hex('f7d3c0')][i % 3], r = [TILE[0], TILE[1], hex('4f7fc8')][i % 3], e = z + d + 0.1; k.box(x - w, y - 4, z - d, x + w, y + h, z + d, c, 'yY'); gable(k, x - w, z - d, x + w, z + d, y + h, 4.4, 0.9, r, c);
  for (const u of [-w, -w * 0.36, w * 0.36, w]) k.box(x + u - 0.25, y, e - 0.05, x + u + 0.25, y + h, e + 0.12, BEAM, 'zyY'); k.box(x - w, y + h * 0.55, e - 0.05, x + w, y + h * 0.55 + 0.45, e + 0.1, BEAM, 'zxX'); pane(k, x - 1, y, x + 1, y + h * 0.52, e + 0.15, DOOR); for (const u of [-1, 1]) pane(k, x + u * 3.1 - 0.8, y + h * 0.62, x + u * 3.1 + 0.8, y + h * 0.9, e + 0.15, hex('5a78a8')); k.box(x + 2, y + h + 1, z - 2.4, x + 3.4, y + h + 6, z - 1, CLIFF[0], 'y');
}
function tent(k: Kit, r: number, c: RGB) { const n = 10; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, q = i & 1 ? PLASTER : c, P = (u: number, R: number, y: number): Vec3 => [Math.cos(u) * R, y, Math.sin(u) * R]; k.poly([P(b, r, -1), P(a, r, -1), P(a, r * 0.94, r * 0.9), P(b, r * 0.94, r * 0.9)], q); k.poly([P(b, r * 1.12, r * 0.8), P(a, r * 1.12, r * 0.8), [0, r * 2.1, 0]], q, 1.1); } pennant(k, 0, r * 2, 0, r * 0.8, c, r * 0.14); }
const sheep = (k: Kit, x: number, y: number, z: number, yaw: number) => { k.at(x, y, z, yaw); k.ball(0, 1.7, 0, 1.5, 6, 3, hex('fffdf6'), 0.85); k.box(-0.5, 1.6, 1.1, 0.5, 2.7, 2.2, hex('4a4350'), 'z'); for (const u of [-0.7, 0.7]) k.box(u - 0.2, -0.3, -0.7, u + 0.2, 0.8, 0.7, hex('4a4350'), 'yY'); };

/** Tapering tube through points [x, y, z, r]; belly colour on the underside. */
function sweep(k: Kit, P: [number, number, number, number][], n: number, c: RGB, belly: RGB, spike?: RGB) {
  let prev = -1; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], T: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...T), S: Vec3 = [T[2] / l, 0, -T[0] / l], sl = Math.hypot(S[0], S[2]) || 1; S[0] /= sl; S[2] /= sl; const U: Vec3 = [(T[1] * S[2]) / l, (T[2] * S[0] - T[0] * S[2]) / l, (-T[1] * S[0]) / l], p = P[i], v = k.g.pos.length / 3;
    for (let j = 0; j < n; j++) { const q = (j / n) * TAU, C = Math.sin(q), D = Math.cos(q), nx = S[0] * C + U[0] * D, ny = U[1] * D, nz = S[2] * C + U[2] * D; k.l(p[0] + nx * p[3], p[1] + ny * p[3], p[2] + nz * p[3], nx, ny, nz, D < -0.3 ? belly : c); }
    if (prev >= 0) for (let j = 0; j < n; j++) { const m = (j + 1) % n; k.g.quad(prev + j, v + j, v + m, prev + m); } prev = v;
    if (spike && i > 0 && i < P.length - 1) { const h = p[3] * 0.55 + 0.7, w = l * 0.17, t: Vec3 = [T[0] / l, T[1] / l, T[2] / l], o: Vec3 = [p[0] + U[0] * p[3] * 0.9, p[1] + U[1] * p[3] * 0.9, p[2] + U[2] * p[3] * 0.9]; const f = (s: number): Vec3 => [o[0] + t[0] * w * s, o[1] + t[1] * w * s, o[2] + t[2] * w * s], tip: Vec3 = [o[0] + U[0] * h - t[0] * w * 0.5, o[1] + U[1] * h, o[2] + U[2] * h - t[2] * w * 0.5]; for (const s of [-1, 1]) { const e: Vec3 = [o[0] + S[0] * s * p[3] * 0.2, o[1], o[2] + S[2] * s * p[3] * 0.2]; k.poly(s > 0 ? [f(-1), tip, e] : [f(-1), e, tip], spike); k.poly(s > 0 ? [f(1), e, tip] : [f(1), tip, e], spike); } } }
}
/** Curled up fast asleep, about 26 in radius, head to the front. */
function dragon(k: Kit, s: number) {
  const c = hex('e0483f'), b = hex('ffd98a'), y = hex('ffb52e'), K = hex('3a2430'), S = (p: number[]): [number, number, number, number] => [p[0] * s, p[1] * s, p[2] * s, p[3] * s]; k.foot = 0.75;
  sweep(k, [[-9, 5, -13, 3], [-3, 8, -11, 7.5], [4, 9.5, -7, 10.5], [9, 9, 0, 10.5], [10, 8, 8, 8], [6, 7.5, 15, 5], [0, 8, 18, 3.6], [-5, 6, 19.5, 3.2], [-9, 4, 20, 3.4]].map(S), 10, c, b, y); // back and neck
  sweep(k, [[-6, 6, -12, 5], [-13, 4.5, -10, 4], [-18, 3.5, -3, 3.2], [-18, 2.8, 6, 2.6], [-12, 2.4, 12, 2], [-4, 2, 12.5, 1.4], [2, 1.6, 10, 0.4]].map(S), 7, c, b, y); // tail
  k.poly([S([2, 0.8, 11, 0]), S([6, 1.4, 7, 0]), S([1, 2.8, 7.6, 0])].map((p) => [p[0], p[1], p[2]] as Vec3), y);
  const hx = -13 * s, hy = 3.4 * s, hz = 20 * s; k.ball(hx, hy, hz, 4.4 * s, 9, 5, c, 0.8); k.ball(hx - 4.6 * s, hy - 0.7 * s, hz + 0.6 * s, 3 * s, 8, 4, c, 0.72); k.ball(hx - 4 * s, hy - 1.7 * s, hz + 0.5 * s, 3.1 * s, 8, 3, b, 0.5); for (const u of [-1, 1]) { bar(k, [hx + 1.5 * s, hy + 2.4 * s, hz + u * 2.4 * s], [hx + 7 * s, hy + 5.6 * s, hz + u * 3.4 * s], 0.75 * s, b, 4); k.ball(hx - 6.6 * s, hy + 0.9 * s, hz + (0.6 + u * 1.3) * s, 0.7 * s, 5, 3, K); const e: Vec3 = [hx - 1.8 * s, hy + 1.1 * s, hz + u * 3.7 * s]; for (let i = 0; i < 4; i++) { const f = (q: number): Vec3 => [e[0] + (q - 2) * 0.85 * s, e[1] - Math.sin((q / 4) * Math.PI) * 0.9 * s, e[2] - Math.abs(q - 2) * u * 0.14 * s]; bar(k, f(i), f(i + 1), 0.28 * s, K, 3); } }
  for (const [x, z, a] of [[2, 11, 2.6], [14, 10, 0.4]]) { k.ball(x * s, 3 * s, z * s, 3.6 * s, 7, 4, c, 0.8); for (let i = -1; i < 2; i++) k.ball((x + Math.cos(a + i * 0.6) * 3.4) * s, 1 * s, (z + Math.abs(Math.sin(a + i * 0.6)) * 3.4) * s, 1 * s, 5, 3, b); }
  // wings folded over the back
  for (const u of [0, 1]) { const o: Vec3 = u ? [15 * s, 15 * s, 4 * s] : [1 * s, 17 * s, -2 * s], tips: Vec3[] = u ? [[8, 27, -8], [18, 20, -14], [22, 10, -12], [22, 4, -4]].map((p) => p.map((q) => q * s) as Vec3) : [[-4, 28, -14], [-10, 20, -16], [-13, 12, -14], [-10, 7, -8]].map((p) => p.map((q) => q * s) as Vec3); for (let i = 0; i < 3; i++) { const m: Vec3 = [0, 1, 2].map((q) => ((tips[i][q] + tips[i + 1][q]) / 2) * 0.8 + o[q] * 0.2) as Vec3; k.poly([o, tips[i], m], i & 1 ? hex('ff8a4a') : hex('f77a3c'), 1.1); k.poly([o, m, tips[i + 1]], hex('ff9a55'), 1.05); } for (const p of tips) bar(k, o, p, 0.5 * s, c, 3); }
  k.soft = 0.6; for (let i = 0; i < 3; i++) k.ball(hx - (9 + i * 3) * s, hy + (3 + i * 5) * s, hz + i * s, (1.1 + i * 0.7) * s, 6, 4, hex('ffffff')); k.soft = 0; k.foot = 0.82;
}

/** A young dragon out for a flap. */
function wyrm(k: Kit, i: number) {
  const c = hexes('35a853 e2404c 2f78dd f2a31f')[i % 4], b = hex('fff0c0'), w = hexes('9be06a ffa14a 8fd0ff fff0a0')[i % 4]; k.soft = 0.2; sweep(k, [[-1, -0.6, -8.5, 0.15], [0.4, 0, -5.5, 0.6], [0, 0.2, -2, 1.5], [0, 0.4, 1, 1.7], [0, 1.6, 4, 0.9], [0, 2.6, 5.4, 0.9]], 5, c, b); k.ball(0, 3, 6.4, 1.5, 6, 3, c, 0.9); k.box(-0.8, 2, 7.2, 0.8, 3.1, 8.9, c, 'z');
  for (const u of [-1, 1]) { const up = i & 1 ? 3 : 1.6, o: Vec3 = [u * 0.8, 1.6, 1.6], e: Vec3 = [u * 5, 1.6 + up, 2.6], t: Vec3 = [u * 9.5, 1 + up * 0.7, -1], m: Vec3 = [u * 5.4, 0.8 + up * 0.7, -2.2], q: Vec3 = [u * 1, 1.2, -2.6]; k.poly([o, e, m], w, 1.1); k.poly([o, m, q], w); k.poly([e, t, m], c, 1.1); bar(k, [u * 0.6, 3.8, 6], [u * 1.1, 5.4, 4.8], 0.25, b, 3); k.box(u - 0.35, 3.2, 6.9, u + 0.35, 3.9, 7.5, hex('33233a'), 'yz'); } k.soft = 0;
}

export function build(t: Track, k: Kit, sp: Space, out: MeshChunk[]) {
  const { L, forts, dragons } = realm(t), G = L.at, rnd = sp.rnd, len = clamp(t.length, 500, 4500), per = (m: number) => Math.round(len / m), cx = (t.min[0] + t.max[0]) / 2, cz = (t.min[2] + t.max[2]) / 2, face = (x: number, z: number) => { const q = nearest(sp, x, z); return Math.atan2(q[0] - x, q[2] - z); };
  paintLand(L, k, out, (_y, sl, x, z, i) => { if (sl > 0.92) return CLIFF[i % 3]; const u = x * 0.8 + z * 0.6, w = z * 0.8 - x * 0.6, f = Math.floor(u / 52) * 7 + Math.floor(w / 44) * 5; return sl < 0.6 && boxDist(t, x, z) > 4 ? FIELD[((f % 6) + 6) % 6] : mix(GRASS[0], Math.sin(u * 0.05) * Math.sin(w * 0.04) > 0 ? GRASS[1] : GRASS[2], 0.7); });
  forts.forEach(([x, y, z, s], i) => { fort(k, x, y, z, face(x, z), s, i * 3, G, sp); sp.take(x, z, 60 * s, y - 40, y + 95 * s); splitChunks(k, out, 60 * s + 25); });
  dragons.forEach(([x, y, z, s]) => { sp.take(x, z, 26 * s, y - 40, y + 32 * s); k.at(x, y - 0.6, z, face(x, z)); dragon(k, s); done(k, out); });
  // far castles on the hills round about
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4, x = cx + Math.cos(a) * ((t.max[0] - t.min[0]) / 2 + 120), z = cz + Math.sin(a) * ((t.max[2] - t.min[2]) / 2 + 120), g = G(x, z); if (!sp.free(x, z, 22, g, g + 60, 6)) continue; sp.take(x, z, 22, g, g + 60); k.at(x, g, z, face(x, z)); k.box(-13, -12, -7, 13, 18, 7, STONE[1], 'y'); for (const [u, h] of [[-13, 30], [13, 26], [3, 44]]) tower(k, u, u === 3 ? -2 : 3, u === 3 ? 6 : 4.6, -12, h, HAT[(i + (u > 0 ? 1 : 0)) % 6], 7, u === 3); done(k, out); }
  // watchtowers as tall as the run, some with a stretch of wall
  sp.along(per(125), 8, 20, (x, z, y) => { const g = G(x, z) - 4; return y - g < 14 ? [0, -1] : [g, y + 20]; }, (x, z, a, b, i, yaw) => { k.at(x, a, z, yaw); const r = 5 + (i % 3) * 0.8, h = b - a - 16 + (i % 4) * 3, hat = i % 3 === 2 ? null : HAT[(i * 5 + 1) % 6], y0 = 0; if (h > 90) { k.lathe([[r * 1.5, 0], [r * 1.1, h - 60]], 7, CLIFF[1], false); done(k, out); tower(k, 0, 0, r, h - 62, h, hat, 8); } else tower(k, 0, 0, r, y0, h, hat, 8); slits(k, 0, 0, r * 0.94, h - 15, 1.6); const c = HAT[(i * 5 + 3) % 6]; k.poly([[-1.9, h - 17, r * 1.06], [0, h - 19.5, r * 1.06], [1.9, h - 17, r * 1.06], [1.9, h - 8.5, r * 1.24], [-1.9, h - 8.5, r * 1.24]], i & 1 ? c : HAT[(i * 5 + 4) % 6], 1.15); done(k, out, 250); }, 5);
  // crags with a little castle on top where the ground lies far below
  sp.along(per(330), 11, 20, (x, z, y) => { const g = G(x, z) - 4; return y - g < 55 ? [0, -1] : [g, y + 24]; }, (x, z, a, b, i, yaw) => { const h = b - a - 28 - (i % 3) * 3, s0 = Math.max(0, h - 80), r = 9.5; k.at(x, a, z, yaw); k.foot = 0.65; if (s0 > 0) { k.lathe([[r * 1.3, 0], [r * 0.9, s0]], 7, CLIFF[1], false); done(k, out); } k.lathe([[s0 ? r * 0.9 : r * 1.3, s0], [r * 0.7, s0 + (h - s0) * 0.3], [r * 0.85, s0 + (h - s0) * 0.55], [r * 0.72, s0 + (h - s0) * 0.75], [r * 1.05, h - 2.5], [r * 1.02, h]], 7, [CLIFF[1], CLIFF[0], CLIFF[2], CLIFF[1], GRASS[1], GRASS[0]], true); k.foot = 0.82; k.box(-4, h, -3.5, 4, h + 7, 3, STONE[1], 'y'); pane(k, -1.2, h, 1.2, h + 4, 3.1, DOOR); tower(k, -4.4, 1, 2.6, h - 0.5, h + 11, HAT[i % 6], 7, false); tower(k, 4.4, 1, 2.3, h - 0.5, h + 8.5, HAT[(i + 3) % 6], 7, false); tower(k, 0.5, -3, 3, h - 0.5, h + 17, HAT[i % 6], 7); done(k, out, 260); }, 5);
  // small dragons, awake
  sp.along(per(165), 7, 24, (_x, _z, y) => { const d = rnd() * 12; return [y + d - 3, y + d + 10]; }, (x, z, a, _b, i) => { k.at(x, a + 4, z, rnd() * TAU); wyrm(k, i); done(k, out, 240); }, 6);
  sp.along(per(300), 17, 14, (x, z, y) => { const g = G(x, z) - 6; return y - g > 70 ? [0, -1] : [g, Math.max(g + 22, y + 9)]; }, (x, z, a, b, i, yaw) => { k.at(x, a, z, yaw); const h = b - a - 6; wall(k, -13, 13, 0, 0, h - 4, 1.8, 2.6); for (const u of [-13, 13]) tower(k, u, 0, 3.6, 0, h, u > 0 ? HAT[i % 6] : null, 8, true); for (const u of [-6, 0, 6]) k.poly([[u - 1.5, h - 13, 1.95], [u, h - 15, 1.95], [u + 1.5, h - 13, 1.95], [u + 1.5, h - 6, 1.95], [u - 1.5, h - 6, 1.95]], HAT[(i + u / 6 + 7) % 6], 1.1); done(k, out, 280); }, 4);
  // villages
  const hamlet = (x: number, z: number, _a: number, _b: number, i: number) => { const yaw = i * 2.1; for (let q = 0; q < 3; q++) { const a = yaw + q * 2.1, px = x + Math.cos(a) * 8, pz = z + Math.sin(a) * 8; k.at(px, G(px, pz) - 0.4, pz, Math.atan2(-Math.cos(a), -Math.sin(a)) + 0.6 * (q - 1)); house(k, 0, 0, i + q * 2); } done(k, out, 230); };
  const meadow = (h: number, up = 45) => (x: number, z: number, y = 0): [number, number] => { const g = G(x, z); return (y && y - g > up) || Math.abs(G(x + 6, z) - G(x - 6, z)) + Math.abs(G(x, z + 6) - G(x, z - 6)) > 9 ? [0, -1] : [g, g + h]; };
  sp.along(per(200), 14, 26, meadow(15, 70), hamlet, 3); sp.spread(per(700), 14, 60, meadow(15), hamlet, 3);
  // tournament tents, sheep
  sp.along(per(210), 6, 20, meadow(13), (x, z, a, _b, i) => { k.at(x, a, z, rnd() * 6); tent(k, 4.6, HAT[(i * 2) % 6]); done(k, out, 220); }, 4);
  sp.along(per(300), 6, 22, meadow(4), (x, z) => { for (let q = 0; q < 4; q++) { const px = x + (rnd() - 0.5) * 10, pz = z + (rnd() - 0.5) * 10; sheep(k, px, G(px, pz), pz, rnd() * TAU); } done(k, out, 130); }, 3);
  // trees: by the run, and in woods
  const wood = (n: number) => (x: number, z: number, _a: number, b: number, i: number) => { const h = b - G(x, z); for (let q = 0; q < n; q++) { const u = rnd() * TAU, d = q ? 3 + rnd() * 2.5 : 0, px = x + Math.cos(u) * d, pz = z + Math.sin(u) * d, g = G(px, pz); if (clear(sp, px, pz, 8, g - 4, g + h)) tree(k, px, g - 0.4, pz, h * 0.8 * (q ? 0.6 + rnd() * 0.25 : 1), i * 2 + q); } };
  sp.along(per(60), 6, 24, (x, z, y) => { const g = G(x, z); return y - g > 55 ? [0, -1] : [g, g + clamp(y - g + 7, 13, 26) * (0.8 + rnd() * 0.4)]; }, wood(2), 4); splitChunks(k, out, 48, 200);
  sp.spread(per(88), 8, 80, (x, z) => { const g = G(x, z); return [g, g + 14 + rnd() * 6]; }, wood(2), 3); splitChunks(k, out, 60, 230);
  sp.along(per(300), 16, 80, (_x, _z, y) => { const d = 26 + rnd() * 40; return [y + d - 8, y + d + 8]; }, (x, z, a) => { k.at(x, a + 8, z, rnd() * 6); k.soft = 0.65; for (let j = -1; j < 2; j++) k.ball(j * 11, (1 - Math.abs(j)) * 3, j * 3, 11 - Math.abs(j) * 3, 7, 3, hex('fff8ec'), 0.55); k.soft = 0; done(k, out); }, 9);
}
const nearest = (sp: Space, x: number, z: number): Vec3 => { let b = 1e18, i = 0; const p = sp.p; for (let q = 0; q < p.length; q += 6) { const d = (p[q] - x) ** 2 + (p[q + 2] - z) ** 2; if (d < b) { b = d; i = q; } } return [p[i], p[i + 1], p[i + 2]]; };
