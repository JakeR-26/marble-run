import type { ExtraHatId } from '../types.ts';
import { BLUE, BROWN, DARK, GOLD, GREEN, INK, ORANGE, RED, STEEL, Shape, TAN, TAU, VIOLET, WHITE, YEL, brim, dome, hex } from './hatkit.ts';
import type { Rgb, V } from './hatkit.ts';

/** The second helping of hats; see hats.ts for how they sit on the marble. Each stays under 500 triangles. */
const PAIR = [1, -1] as const;
const CREAM = hex(0xfff0cf), GREY = hex(0x8a94a6), SNOW = hex(0xf4f8ff), LEAF = hex(0x3fa94c);
/** Two dark eyes with a glint, looking along +z. */
const eyes = (s: Shape, x: number, y: number, z: number, r: number) => { const up: V = [0, 1, 0]; for (const k of PAIR) { s.ball([k * x, y, z], [r, r * 1.2, r], 6, 3, () => INK); const g: V[] = [[k * x - r * 0.5, y + r * 0.5, z + r], [k * x + r * 0.35, y + r * 0.55, z + r], [k * x, y - r * 0.15, z + r * 1.15]]; s.tri(g[0], g[2], g[1], WHITE, up, up, up); } };
/** Box from corner to corner; no bottom. */
const box = (s: Shape, a: V, b: V, c: Rgb, top: Rgb = c) => {
  const [x0, y0, z0] = a, [x1, y1, z1] = b; s.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top); s.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c); s.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c);
  s.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c); s.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c);
};
/** Flat leaf from a to b, w wide in the middle, seen from both sides. */
const leaf = (s: Shape, a: V, b: V, w: number, col: Rgb, back: Rgb = col) => {
  const d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(d[0], d[1]) || 1, ox = (-d[1] / l) * w, oz = (d[0] / l) * w, m = (k: number): V => [(a[0] + b[0]) / 2 + ox * k, (a[1] + b[1]) / 2 + w * 0.25, (a[2] + b[2]) / 2 + oz * k];
  s.quad(a, m(1), b, m(-1), col); s.quad(m(-1), b, m(1), a, back);
};

const cap = () => {
  const s = new Shape(); dome(s, 12, 0.2, (i) => (i > 6 && i < 11 ? WHITE : RED), 0.55, 4); s.ball([0, 0.56, 0], [0.05, 0.035, 0.05], 6, 3, () => RED);
  const p = (a: number, v: number, d: number): V => { const r = 0.5 + v * 0.42 * Math.cos(a * 1.15); return [Math.sin(a) * r, 0.24 - 0.1 * v * v - 0.1 * Math.sin(a) ** 2 * v - d, Math.cos(a) * r]; };
  s.surf(8, 2, (u, v) => p((0.5 - u) * 2, v, 0), () => hex(0xd8361f)); s.surf(8, 1, (u, v) => p((u - 0.5) * 2, v, 0.025), () => hex(0x8f2015)); return s.tilt(-0.12, 0.06);
};
const sweatband = () => { const s = new Shape(); s.lathe(16, [[0.5, 0.1], [0.55, 0.13], [0.56, 0.2], [0.53, 0.27], [0.5, 0.33], [0.42, 0.35]], (_, j) => (j === 2 ? RED : j === 3 ? BLUE : WHITE)); return s.tilt(-0.12, 0.05); };
const bucket = () => {
  const s = new Shape(), c = hex(0x4db6a8), d = hex(0x3a9488); brim(s, 14, 0.44, 0.72, (_, v) => 0.34 - 0.17 * v, c, d); s.lathe(14, [[0.46, 0.33], [0.45, 0.4], [0.38, 0.7], [0, 0.73]], (_, j) => (j === 0 ? CREAM : c));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.6, x = Math.cos(a) * 0.43, z = -Math.sin(a) * 0.43; s.ball([x, 0.56, z], [0.07, 0.07, 0.07], 5, 3, () => (i & 1 ? YEL : WHITE)); } return s.tilt(-0.06, 0.1);
};
const fez = () => {
  const s = new Shape(); s.lathe(14, [[0.37, 0.34], [0.28, 0.84], [0, 0.86]], () => hex(0xc22a35)); s.ball([0, 0.87, 0], [0.04, 0.03, 0.04], 5, 3, () => GOLD); s.rod([0, 0.88, 0], [0.29, 0.87, 0.1], 0.016, 0.016, GOLD, 4); s.rod([0.3, 0.88, 0.1], [0.37, 0.56, 0.13], 0.02, 0.055, GOLD, 6); return s.tilt(-0.05, 0.16);
};
const sprout = () => {
  const s = new Shape(); s.ball([0, 0.46, 0], [0.24, 0.1, 0.24], 9, 4, (i) => (i & 1 ? BROWN : hex(0x8f5a38))); s.rod([0, 0.5, 0], [0.02, 0.84, 0], 0.035, 0.028, LEAF, 6);
  for (const k of PAIR) { s.surf(4, 5, (u, v) => { const w = Math.sin(v * Math.PI) ** 0.7 * 0.14 * (u * 2 - 1); return [0.02 + k * (v * 0.42), 0.83 + 0.24 * Math.sin(v * 2.1) + Math.abs(w) * 0.5, w * k]; }, (i) => (i === 1 || i === 2 ? hex(0x7be05a) : LEAF)); s.surf(4, 5, (u, v) => { const w = Math.sin(v * Math.PI) ** 0.7 * 0.14 * (u * 2 - 1); return [0.02 + k * (v * 0.42), 0.82 + 0.24 * Math.sin(v * 2.1) + Math.abs(w) * 0.5, w * -k]; }, () => DARK); } return s;
};
const cherry = () => {
  const s = new Shape(), t: V = [0.02, 1.08, -0.04]; for (const [x, y, z] of [[-0.2, 0.62, 0.04], [0.2, 0.6, 0.08]]) { s.ball([x, y, z], [0.18, 0.17, 0.18], 10, 6, () => hex(0xd81f3a)); s.rod([x, y + 0.14, z], [x * 0.4, y + 0.36, z], 0.018, 0.018, LEAF, 4); s.rod([x * 0.4, y + 0.36, z], t, 0.018, 0.018, LEAF, 4); s.ball([x - 0.07, y + 0.08, z + 0.14], [0.035, 0.05, 0.03], 5, 3, () => WHITE); }
  leaf(s, t, [0.42, 1.16, 0.06], 0.13, hex(0x62c84a), DARK); return s;
};
const paperhat = () => {
  const s = new Shape(), W = hex(0xf6f3ea), G = hex(0xd9d5c8), a: V = [-0.62, 0.42, 0], b: V = [0.62, 0.42, 0], t: V = [0, 1.02, 0], f: V = [0, 0.38, 0.4], k: V = [0, 0.38, -0.4], u: V = [0, 0.64, 0.33], w: V = [0, 0.64, -0.33], c: V = [-0.56, 0.62, 0], d: V = [0.56, 0.62, 0];
  s.tri(c, u, t, W); s.tri(u, d, t, W); s.tri(d, w, t, W); s.tri(w, c, t, W); const o = (p: V): V => [p[0] * 1.06, p[1], p[2] * 1.14]; s.quad(o(a), o(f), o(u), o(c), G); s.quad(o(f), o(b), o(d), o(u), G); s.quad(o(b), o(k), o(w), o(d), G); s.quad(o(k), o(a), o(c), o(w), G);
  for (let i = 0; i < 3; i++) for (const m of PAIR) { const y = 0.44 + i * 0.055, P = (q: number, h: number): V => [m * (0.1 + q * 0.4), y + h + q * 0.02, (0.4 - q * 0.315) * 1.14 + 0.012]; const e = [P(0, 0), P(0.9, 0), P(0.9, 0.022), P(0, 0.022)]; m > 0 ? s.quad(e[0], e[1], e[2], e[3], GREY) : s.quad(e[3], e[2], e[1], e[0], GREY); } return s.tilt(0, 0.1);
};
const beret = () => {
  const s = new Shape(), c = hex(0x2f4fa8); s.lathe(12, [[0.4, 0.3], [0.41, 0.38]], () => INK); s.surf(14, 5, (u, v) => { const a = u * TAU, t = (v - 0.4) * Math.PI * 0.83, r = 0.5 * Math.max(0, Math.cos(t)); return [r * Math.cos(a) * 1.12 - 0.1, 0.48 + 0.15 * Math.sin(t) - 0.12 * r * Math.cos(a), -r * Math.sin(a)]; }, () => c); s.rod([-0.1, 0.61, 0], [-0.07, 0.72, 0], 0.025, 0.02, c, 5); return s.tilt(-0.08, 0.05);
};
const hardhat = () => {
  const s = new Shape(), c = hex(0xffc21f); brim(s, 14, 0.46, 0.64, (a, v) => 0.24 - 0.02 * v - 0.03 * v * Math.max(0, -Math.sin(a)), c, hex(0xc98d0e)); dome(s, 14, 0.22, () => c, 0.57, 4);
  s.surf(3, 7, (u, v) => { const a = -0.3 + v * (Math.PI + 0.1) - 0.05, x = (u - 0.5) * 0.18, r = 0.6 - Math.abs(u - 0.5) * 0.06; return [x, Math.max(0.24, r * Math.sin(a + 0.55)), r * Math.cos(a + 0.55)]; }, () => hex(0xffdf6b)); s.ball([0, 0.4, 0.45], [0.11, 0.09, 0.06], 6, 3, () => WHITE); return s.tilt(-0.08, 0.04);
};
const bowler = () => {
  const s = new Shape(), c = hex(0x3a3340); brim(s, 14, 0.36, 0.64, (a, v) => 0.4 + 0.12 * v * v * Math.cos(a) ** 2, c, INK); s.lathe(14, [[0.385, 0.4], [0.38, 0.49]], () => hex(0x8f2f3a)); s.surf(14, 4, (u, v) => { const t = v * (Math.PI / 2), r = 0.375 * Math.cos(t) ** 0.8; return [r * Math.cos(u * TAU), 0.48 + 0.36 * Math.sin(t), -r * Math.sin(u * TAU)]; }, () => c); return s.tilt(-0.08, 0.12);
};
const bulb = () => {
  const s = new Shape(), y = 0.47; s.lathe(8, [[0.09, y], [0.13, y + 0.06], [0.11, y + 0.09], [0.13, y + 0.13], [0.11, y + 0.17], [0.13, y + 0.21]], (_, j) => (j & 1 ? GREY : STEEL)); s.surf(12, 6, (u, v) => { const t = v * Math.PI, r = v < 0.5 ? 0.12 + 0.13 * Math.sin(t) ** 1.5 : 0.25 * Math.sin(t) ** 0.8; return [r * Math.cos(u * TAU), y + 0.21 + 0.5 * v ** 0.9, -r * Math.sin(u * TAU)]; }, (_, j) => (j < 2 ? hex(0xfff0a0) : hex(0xffe04a)));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, q = 0.36, p = 0.5, h = y + 0.52, sx = Math.cos(a), sy = Math.sin(a); s.rod([sx * q, h + sy * q, 0], [sx * p, h + sy * p, 0], 0.026, 0.026, YEL, 4); } for (let i = 0; i < s.col.length; i++) if (i % 4 < 3) s.col[i] = Math.min(255, s.col[i] + 30); return s;
};
const goggles = () => {
  const s = new Shape(); s.lathe(16, [[0.51, 0.16], [0.535, 0.18], [0.525, 0.29], [0.49, 0.31]], (i) => (i % 4 < 2 ? hex(0x2b2f45) : hex(0x44c8d8)));
  const f = (u: number, v: number, r: number, w: number, h: number): V => { const a = (0.5 - u) * w, t = v * Math.PI, e = 0.24 - Math.cos(t) * h, q = r + 0.05 * Math.sin(t); return [-Math.sin(a) * q, e, Math.cos(a) * q]; }; s.surf(9, 4, (u, v) => f(u, v, 0.545, 2, 0.19), () => WHITE); s.surf(9, 4, (u, v) => f(u, v, 0.59, 1.65, 0.13), (i, j) => (i + j < 4 ? hex(0xffd45a) : i + j < 7 ? hex(0xff8a3c) : hex(0xe0457a))); return s.tilt(-0.25, 0);
};
const bearears = () => { const s = new Shape(); for (const k of PAIR) { s.ball([k * 0.34, 0.5, -0.02], [0.19, 0.19, 0.09], 11, 6, () => BROWN); s.ball([k * 0.34, 0.5, 0.045], [0.115, 0.115, 0.06], 9, 5, () => hex(0xe8b48a)); } return s; };
const boater = () => { const s = new Shape(), c = hex(0xf2d58a), d = hex(0xd4b05e); brim(s, 16, 0.36, 0.68, () => 0.42, c, d); s.lathe(16, [[0.38, 0.42], [0.38, 0.54], [0.375, 0.66], [0.3, 0.68], [0, 0.68]], (_, j) => (j === 0 ? RED : j === 1 ? c : j === 2 ? d : c)); s.rod([0.37, 0.48, 0.12], [0.5, 0.44, 0.22], 0.03, 0.06, RED, 5); s.rod([0.37, 0.5, 0.12], [0.5, 0.54, 0.2], 0.03, 0.06, RED, 5); return s.tilt(-0.08, 0.14); };

const icecream = () => {
  const s = new Shape(), y = 0.52; s.surf(14, 5, (u, v) => { const a = u * TAU, t = v * (Math.PI / 2), r = (0.4 + 0.045 * Math.sin(a * 5) * (1 - v)) * Math.cos(t * 0.9), h = y - 0.24 + 0.1 * Math.sin(a * 3 + 1) * (1 - v); return [r * Math.cos(a), h + (y + 0.24 - h) * Math.sin(t), -r * Math.sin(a)]; }, () => hex(0xffa8cb));
  s.surf(10, 6, (u, v) => { const r = 0.29 * (1 - v), a = u * TAU + v * 0.6; return [r * Math.cos(a), y + 0.1 + 0.66 * v, -r * Math.sin(a)]; }, (i, j) => ((i + j) & 1 ? hex(0xe0a050) : hex(0xc98438))); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.37; s.ball([r * Math.cos(a), y + 0.06 + 0.05 * (i % 3) - 0.08, -r * Math.sin(a)], [0.032, 0.032, 0.032], 4, 3, () => [YEL, BLUE, WHITE, RED][i & 3]); } return s.tilt(0.05, 0.2);
};
const burger = () => {
  const s = new Shape(), y = 0.42, bun = hex(0xe39a45); s.lathe(12, [[0.3, y], [0.42, y + 0.03], [0.42, y + 0.11], [0.3, y + 0.12]], () => bun); s.lathe(12, [[0.3, y + 0.11], [0.45, y + 0.13], [0.45, y + 0.21], [0.3, y + 0.23]], () => hex(0x6b3a22));
  const c = y + 0.24, S = 0.42, Y = hex(0xffc42e); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, r = (x: number, h: number, z: number): V => [x * Math.cos(a) + z * Math.sin(a), h, -x * Math.sin(a) + z * Math.cos(a)]; s.tri(r(0, c, 0), r(-S * 0.75, c, S * 0.75), r(S * 0.75, c, S * 0.75), Y); s.tri(r(-S * 0.35, c, S * 0.8), r(0, c - 0.13, S * 1.13), r(S * 0.35, c, S * 0.8), Y); }
  s.surf(16, 1, (u, v) => { const a = u * TAU, r = 0.3 + 0.19 * v; return [r * Math.cos(a), c + 0.045 + 0.04 * Math.sin(a * 8) * v, -r * Math.sin(a)]; }, (i) => (i & 1 ? hex(0x6fcf45) : LEAF)); s.surf(16, 1, (u, v) => { const a = u * TAU, r = 0.49 - 0.19 * v; return [r * Math.cos(a), c + 0.03 + 0.04 * Math.sin(a * 8) * (1 - v), -r * Math.sin(a)]; }, () => LEAF);
  s.lathe(12, [[0.3, c + 0.05], [0.42, c + 0.06], [0.42, c + 0.11]], () => RED); s.surf(12, 4, (u, v) => { const t = v * (Math.PI / 2), r = 0.45 * Math.cos(t); return [r * Math.cos(u * TAU), c + 0.11 + 0.28 * Math.sin(t), -r * Math.sin(u * TAU)]; }, () => bun); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.08 + 0.032 * i, h = c + 0.12 + 0.28 * Math.sqrt(1 - (r / 0.45) ** 2); s.ball([r * Math.cos(a), h, -r * Math.sin(a)], [0.03, 0.018, 0.022], 4, 2, () => CREAM); } return s.tilt(0.02, 0.1);
};
const pineapple = () => {
  const s = new Shape(); s.surf(12, 7, (u, v) => { const t = (v - 0.5) * Math.PI * 0.94, a = u * TAU + v * 0.8, r = 0.27 * Math.cos(t) ** 0.7; return [r * Math.cos(a), 0.74 + 0.34 * Math.sin(t), -r * Math.sin(a)]; }, (i, j) => ((i + j) & 1 ? hex(0xffbf2e) : hex(0xd98a1c)));
  for (let q = 0; q < 3; q++) { const n = 6 - q, r = 0.3 - q * 0.09, h = 1.2 + q * 0.13; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + q * 0.5, x = Math.cos(a), z = Math.sin(a), b: V = [x * 0.05, 1.03, z * 0.05], w = 0.07, l: V = [x * 0.12 - z * w, 1.12 + q * 0.03, z * 0.12 + x * w], m: V = [x * 0.12 + z * w, 1.12 + q * 0.03, z * 0.12 - x * w], t: V = [x * r, h, z * r], c = q & 1 ? hex(0x5cc04a) : LEAF; s.quad(b, l, t, m, c); s.quad(m, t, l, b, DARK); } } return s.tilt(0, 0.08);
};
const cheese = () => {
  const s = new Shape(), y = 0.44, h = 0.38, Y = hex(0xffd04a), R = hex(0xf0a82a), a: V = [0, y, 0.52], b: V = [-0.42, y, -0.32], c: V = [0.42, y, -0.32], up = (p: V): V => [p[0], p[1] + h, p[2]]; s.tri(up(a), up(c), up(b), R); s.quad(a, c, up(c), up(a), Y); s.quad(b, a, up(a), up(b), Y); s.quad(c, b, up(b), up(c), R); s.tri(a, b, c, R);
  const hole = (p: V, q: V, t: number, v: number, r: number) => { const d = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(d[0], d[1]), ex = d[0] / l, ez = d[1] / l, nx = -ez, nz = ex, o: V = [p[0] + d[0] * t - nx * 0.006, y + v, p[2] + d[1] * t - nz * 0.006], n: V = [-nx, 0, -nz]; for (let i = 0; i < 9; i++) { const f = (k: number): V => { const g = (k / 9) * TAU; return [o[0] + ex * r * Math.cos(g), o[1] + r * Math.sin(g), o[2] + ez * r * Math.cos(g)]; }; s.tri(o, f(i), f(i + 1), hex(0xd88a1a), n, n, n); s.tri(o, f(i + 1), f(i), hex(0xd88a1a), n, n, n); } };
  for (const [t, v, r] of [[0.25, 0.2, 0.08], [0.5, 0.11, 0.055], [0.7, 0.25, 0.095], [0.88, 0.1, 0.05]]) { hole(c, a, 1 - t, v, r); hole(a, b, t, h - v, r); } return s.tilt(0.04, 0.08);
};
const froggy = () => {
  const s = new Shape(), y = 0.44, g = hex(0x62c946), d = hex(0x48a834); s.ball([0, y + 0.2, 0], [0.32, 0.22, 0.32], 10, 5, (_, j) => (j < 2 ? hex(0xe4f7b4) : g)); for (const k of PAIR) { s.ball([k * 0.17, y + 0.42, 0.12], [0.115, 0.115, 0.115], 7, 4, () => g); s.ball([k * 0.17, y + 0.44, 0.19], [0.085, 0.085, 0.07], 6, 4, () => WHITE); s.ball([k * 0.165, y + 0.44, 0.245], [0.05, 0.058, 0.03], 5, 3, () => INK); s.ball([k * 0.31, y + 0.1, -0.06], [0.11, 0.13, 0.2], 6, 4, () => d); s.ball([k * 0.22, y + 0.02, 0.27], [0.09, 0.04, 0.11], 6, 3, () => d); }
  s.surf(8, 2, (u, v) => { const a = (u - 0.5) * 1.7, t = -v * TAU, q = 0.32 + 0.014 * Math.cos(t); return [Math.sin(a) * q, y + 0.2 + 0.07 * a * a + 0.014 * Math.sin(t), Math.cos(a) * q]; }, () => DARK); return s;
};
const crab = () => {
  const s = new Shape(), y = 0.62, c = hex(0xf0502e), d = hex(0xc93a1c); s.ball([0, y, 0], [0.35, 0.18, 0.25], 12, 6, (_, j) => (j < 2 ? hex(0xffc9a0) : c)); for (const k of PAIR) { s.rod([k * 0.1, y + 0.14, 0.13], [k * 0.12, y + 0.29, 0.17], 0.025, 0.022, c, 4); s.ball([k * 0.12, y + 0.33, 0.18], [0.065, 0.065, 0.065], 6, 4, () => WHITE); s.ball([k * 0.12, y + 0.335, 0.232], [0.034, 0.038, 0.02], 5, 3, () => INK);
    for (let i = 0; i < 3; i++) { const z = 0.08 - i * 0.12, m: V = [k * 0.46, y + 0.04, z * 1.4]; s.rod([k * 0.28, y - 0.02, z], m, 0.035, 0.03, d, 4); s.rod(m, [k * 0.5, y - 0.2, z * 1.6], 0.03, 0, d, 4); } s.rod([k * 0.26, y + 0.04, 0.14], [k * 0.46, y + 0.18, 0.24], 0.045, 0.045, c, 5); s.ball([k * 0.5, y + 0.28, 0.26], [0.115, 0.13, 0.07], 7, 4, () => c); s.rod([k * 0.44, y + 0.34, 0.26], [k * 0.4, y + 0.52, 0.27], 0.06, 0, c, 5); s.rod([k * 0.55, y + 0.34, 0.26], [k * 0.52, y + 0.53, 0.27], 0.055, 0, d, 5); } return s.tilt(0.05, 0);
};
const knight = () => {
  const s = new Shape(), D = hex(0x8793a8); dome(s, 14, 0.02, (i) => (i & 1 ? STEEL : hex(0xa9b5c8)), 0.56, 4); s.lathe(14, [[0.53, -0.04], [0.585, -0.02], [0.585, 0.05], [0.55, 0.06]], () => GOLD);
  s.surf(8, 3, (u, v) => { const a = (u - 0.5) * 2.1, r = 0.585 + 0.12 * (1 - Math.abs(u - 0.5) * 2) * Math.sin(v * Math.PI); return [Math.sin(a) * r, 0.04 + 0.3 * v, Math.cos(a) * r]; }, (_, j) => (j === 1 ? INK : D)); for (const k of PAIR) s.ball([k * 0.56, 0.2, 0.06], [0.05, 0.07, 0.07], 6, 3, () => GOLD);
  for (let i = 0; i < 6; i++) { const q = -0.25 + i * 0.42, h = 0.64 + 0.13 * Math.sin((i + 1.6) * 0.62); s.ball([0, h * Math.cos(q), -h * Math.sin(q)], [0.085, 0.19 - i * 0.012, 0.19 - i * 0.01], 6, 4, () => (i & 1 ? RED : hex(0xc9301e))); } return s;
};
const samurai = () => {
  const s = new Shape(), K = hex(0x32303f), R = hex(0xb8262f); dome(s, 14, 0.18, (i) => (i & 1 ? K : hex(0x444156)), 0.55, 3); s.ball([0, 0.56, 0], [0.07, 0.05, 0.07], 6, 3, () => GOLD); const p = (u: number, v: number, d: number): V => { const a = 0.95 + u * (TAU - 1.9), r = 0.54 + 0.22 * v + d; return [Math.sin(a) * r, 0.22 - 0.3 * v, Math.cos(a) * r]; }; s.surf(12, 3, (u, v) => p(u, 1 - v, 0), (_, j) => (j === 1 ? GOLD : R)); s.surf(12, 1, (u, v) => p(u, v, -0.02), () => hex(0x7a161e));
  const f = (u: number, v: number): V => { const a = (u - 0.5) * 1.9, r = 0.53 + 0.2 * v * Math.cos(a); return [Math.sin(a) * r, 0.26 - 0.02 * v, Math.cos(a) * r]; }; s.surf(7, 1, (u, v) => f(u, v), () => K); s.surf(7, 1, (u, v) => { const q = f(1 - u, v); return [q[0], q[1] - 0.025, q[2]]; }, () => INK); s.ball([0, 0.4, 0.46], [0.1, 0.1, 0.05], 8, 4, () => RED);
  for (const k of PAIR) s.surf(5, 6, (u, v) => { const a = u * TAU * k, w = 0.065 * (1 - v) ** 0.6 + 0.001, th = v * 1.35; return [k * (0.07 + 0.4 * Math.sin(th) + w * Math.cos(a) * 0.9), 0.42 + 0.62 * v ** 1.15 + w * Math.cos(a) * -0.5, 0.48 - 0.05 * v + w * 0.45 * Math.sin(a)]; }, () => GOLD); return s;
};
const jesterhat = () => {
  const s = new Shape(), c = [RED, hex(0x2fb8a8), VIOLET]; s.lathe(12, [[0.46, 0.2], [0.53, 0.23], [0.52, 0.32], [0.44, 0.36]], (i) => (i & 1 ? GOLD : hex(0xffe28a))); dome(s, 12, 0.3, (i) => c[Math.floor(i / 4)], 0.5, 2);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI / 3 + 0.52, x = Math.cos(a), z = -Math.sin(a); s.surf(7, 6, (u, v) => { const w = 0.2 * (1 - v) + 0.03, th = v * 2.5, g = u * TAU, r = 0.12 + 0.36 * v + 0.12 * Math.sin(th), h = 0.42 + 0.42 * Math.sin(th * 0.92), dr = Math.cos(th * 0.5), dh = -Math.sin(th * 0.5), k = Math.cos(g) * w, q = Math.sin(g) * w; return [x * (r - k * dh) + z * q, h + k * dr, z * (r - k * dh) - x * q]; }, (_, j) => (j & 1 ? c[i] : c[(i + 1) % 3])); s.ball([x * 0.57, 0.68, z * 0.57], [0.075, 0.075, 0.075], 6, 4, () => GOLD); } return s;
};
const octopus = () => {
  const s = new Shape(), c = hex(0xa45ce0), d = hex(0xc88af5), y = 0.62; s.surf(12, 6, (u, v) => { const t = (v - 0.32) * Math.PI * 0.735, r = 0.31 * Math.cos(t); return [r * Math.cos(u * TAU), y + 0.1 + (t > 0 ? 0.36 : 0.2) * Math.sin(t), -r * Math.sin(u * TAU) - (t > 0 ? 0.06 * Math.sin(t) : 0)]; }, () => c); for (const k of PAIR) { s.ball([k * 0.13, y + 0.13, 0.25], [0.085, 0.095, 0.07], 7, 4, () => WHITE); s.ball([k * 0.125, y + 0.13, 0.31], [0.045, 0.055, 0.025], 6, 3, () => INK); }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, x = Math.cos(a), z = Math.sin(a), p: V[] = [[x * 0.2, y - 0.02, z * 0.2], [x * 0.42, y - 0.16, z * 0.42], [x * 0.56, y - 0.36, z * 0.56], [x * 0.7, y - 0.34, z * 0.7]]; s.rod(p[0], p[1], 0.085, 0.07, c, 5); s.rod(p[1], p[2], 0.07, 0.05, i & 1 ? c : d, 5); s.rod(p[2], p[3], 0.05, 0, d, 5); } return s;
};
const snail = () => {
  const s = new Shape(), y = 0.52, b = hex(0xf2cf8a); s.surf(8, 6, (u, v) => { const z = -0.46 + 0.9 * v, w = 0.12 * Math.sin(Math.min(1, v * 1.4 + 0.02) * Math.PI * 0.62) + 0.004, a = -u * TAU, k = v > 0.92 ? 0.3 : 1; return [w * Math.cos(a) * k * 1.15, y + w * 0.8 * Math.sin(a) * k + 0.02 + 0.16 * Math.max(0, v - 0.7), z]; }, () => b); s.ball([0, y + 0.13, 0.4], [0.11, 0.13, 0.11], 7, 5, () => b);
  for (const k of PAIR) { s.rod([k * 0.05, y + 0.22, 0.43], [k * 0.12, y + 0.46, 0.47], 0.02, 0.018, b, 4); s.ball([k * 0.125, y + 0.49, 0.475], [0.05, 0.05, 0.05], 6, 4, () => INK); }
  s.surf(14, 8, (u, v) => { const t = (v - 0.5) * Math.PI, r = 0.31 * Math.cos(t); return [0.17 * Math.sin(t), y + 0.32 - r * Math.sin(u * TAU), -0.08 + r * Math.cos(u * TAU)]; }, (i, j) => ((i + Math.round(Math.abs(j - 3.5) - 0.5) * 4) % 14 < 7 ? hex(0xe0662e) : hex(0xffb35a))); return s;
};
const penguin = () => {
  const s = new Shape(), y = 0.44, K = hex(0x2a3147); const front = (i: number) => i > 5 && i < 9; s.ball([0, y + 0.29, 0], [0.26, 0.31, 0.25], 10, 6, (i, j) => (front(i) && j < 5 ? WHITE : K)); s.ball([0, y + 0.66, 0.01], [0.2, 0.19, 0.19], 10, 6, (i, j) => (front(i) && j > 0 && j < 4 ? WHITE : K)); for (const k of PAIR) { s.ball([k * 0.075, y + 0.7, 0.185], [0.034, 0.042, 0.025], 5, 3, () => INK); s.rod([k * 0.22, y + 0.46, 0], [k * 0.4, y + 0.18, 0.02], 0.08, 0.02, K, 5); s.ball([k * 0.11, y + 0.02, 0.16], [0.09, 0.04, 0.14], 6, 3, () => ORANGE); }
  s.rod([0, y + 0.61, 0.17], [0, y + 0.58, 0.33], 0.055, 0, ORANGE, 5); s.lathe(10, [[0.2, y + 0.45], [0.24, y + 0.48], [0.2, y + 0.54]], () => RED); s.rod([0.12, y + 0.48, 0.2], [0.15, y + 0.28, 0.27], 0.05, 0.06, RED, 5); return s;
};
const rocket = () => {
  const s = new Shape(), y = 0.66; s.lathe(12, [[0.12, y], [0.2, y + 0.12], [0.22, y + 0.34], [0.18, y + 0.54], [0.1, y + 0.7], [0, y + 0.8]], (_, j) => (j === 0 ? GREY : j > 2 ? RED : WHITE)); s.lathe(8, [[0.13, y - 0.06], [0.1, y + 0.02]], () => INK); s.ball([0, y + 0.34, 0.19], [0.1, 0.1, 0.05], 8, 4, () => STEEL); s.ball([0, y + 0.34, 0.215], [0.07, 0.07, 0.045], 8, 4, () => hex(0x5cc8f5));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4, x = Math.cos(a), z = Math.sin(a), p: V[] = [[x * 0.18, y + 0.28, z * 0.18], [x * 0.38, y + 0.02, z * 0.38], [x * 0.38, y - 0.14, z * 0.38], [x * 0.16, y + 0.05, z * 0.16]]; s.quad(p[0], p[1], p[2], p[3], RED); s.quad(p[3], p[2], p[1], p[0], hex(0xc22f1e)); }
  s.surf(8, 4, (u, v) => { const r = 0.11 * Math.sin((0.35 + 0.65 * (1 - v)) * Math.PI) ** 0.8, a = -u * TAU; return [r * Math.cos(a), y - 0.05 - 0.2 * v, -r * Math.sin(a)]; }, (_, j) => (j < 1 ? hex(0xfff0a0) : j < 3 ? YEL : ORANGE)); return s.tilt(0.1, -0.14);
};
const snowman = () => {
  const s = new Shape(), y = 0.42; s.ball([0, y + 0.2, 0], [0.29, 0.25, 0.29], 12, 6, () => SNOW); s.ball([0, y + 0.58, 0], [0.2, 0.19, 0.2], 10, 6, () => SNOW); eyes(s, 0.075, y + 0.63, 0.165, 0.028); s.rod([0, y + 0.57, 0.18], [0.02, y + 0.55, 0.4], 0.04, 0, ORANGE, 5); s.lathe(10, [[0.19, y + 0.39], [0.225, y + 0.42], [0.19, y + 0.47]], () => GREEN); s.rod([0.13, y + 0.42, 0.17], [0.17, y + 0.22, 0.26], 0.045, 0.055, GREEN, 5);
  for (let i = 0; i < 2; i++) s.ball([0, y + 0.29 - i * 0.12, 0.27 + i * 0.015], [0.03, 0.03, 0.025], 5, 3, () => INK); for (const k of PAIR) { s.rod([k * 0.24, y + 0.27, 0], [k * 0.52, y + 0.45, 0.05], 0.022, 0.014, BROWN, 4); s.rod([k * 0.42, y + 0.385, 0.03], [k * 0.44, y + 0.51, 0.06], 0.013, 0.01, BROWN, 4); } s.lathe(10, [[0.12, y + 0.74], [0.24, y + 0.75], [0.24, y + 0.78], [0.15, y + 0.78], [0.15, y + 0.96], [0, y + 0.97]], (_, j) => (j === 3 ? RED : INK)); return s;
};
const campfire = () => {
  const s = new Shape(), y = 0.46; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + 0.3, x = Math.cos(a) * 0.4, z = Math.sin(a) * 0.4; s.rod([-x, y + 0.03, -z], [x, y + 0.1, z], 0.06, 0.06, i & 1 ? BROWN : hex(0x8f5a38), 6); for (const [k, h] of [[1, 0.1], [-1, 0.03]]) s.ball([x * k, y + h, z * k], [0.058, 0.058, 0.058], 6, 2, () => TAN); } for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.ball([0.4 * Math.cos(a), y - 0.03, 0.4 * Math.sin(a)], [0.095, 0.08, 0.095], 5, 3, () => (i & 1 ? GREY : hex(0x737d8f))); }
  const f = (x: number, z: number, r: number, h: number, c: Rgb, w: number) => s.surf(6, 5, (u, v) => { const q = r * Math.sin(Math.PI * (0.22 + 0.78 * v)) ** 0.9 * (1 - 0.25 * v), a = u * TAU; return [x + q * Math.cos(a) + w * Math.sin(v * 3.4) * v, y + 0.08 + h * v, z - q * Math.sin(a)]; }, () => c); f(0, -0.03, 0.22, 0.66, hex(0xff6a1a), 0.09); f(-0.13, 0.04, 0.12, 0.4, hex(0xff8a1f), -0.06); f(0.14, 0.05, 0.12, 0.44, hex(0xff8a1f), 0.07); f(0.01, 0.14, 0.12, 0.34, hex(0xffd84a), 0.03); return s;
};
const castle = () => {
  const s = new Shape(), y = 0.42, c = hex(0xf0cf8c), d = hex(0xd9b26a), D = hex(0x8a6230); s.lathe(12, [[0.5, y - 0.12], [0.44, y], [0, y + 0.02]], () => d); box(s, [-0.27, y, -0.27], [0.27, y + 0.24, 0.27], c); let n = s.pos.length; for (const x of PAIR) for (const z of PAIR) { s.lathe(7, [[0.13, y], [0.115, y + 0.36], [0.14, y + 0.37], [0.14, y + 0.43], [0, y + 0.43]].map(([r, h]) => [r, h] as const), (_, j) => (j === 1 || j === 2 ? d : c)); for (; n < s.pos.length; n += 3) { s.pos[n] += x * 0.28; s.pos[n + 2] += z * 0.28; } }
  s.lathe(8, [[0.16, y + 0.2], [0.14, y + 0.56], [0.17, y + 0.57], [0.17, y + 0.63], [0, y + 0.63]], (_, j) => (j === 1 || j === 2 ? d : c)); s.rod([0, y + 0.6, 0], [0, y + 0.94, 0], 0.014, 0.014, BROWN, 4); const a: V = [0, y + 0.94, 0], b: V = [0.2, y + 0.86, 0.03], e: V = [0, y + 0.78, 0]; s.tri(a, e, b, RED); s.tri(b, e, a, RED); s.quad([-0.07, y, 0.29], [0.07, y, 0.29], [0.06, y + 0.15, 0.29], [-0.06, y + 0.15, 0.29], D); return s;
};
const rainbow = () => {
  const s = new Shape(), c = [hex(0xe8432e), hex(0xff9a2e), hex(0xffd93b), hex(0x3fbf5c), hex(0x2b86e0), hex(0x8a4fd0)], y = 0.5; c.forEach((k, i) => { const R = 0.56 - i * 0.055; s.surf(12, 1, (u, v) => { const a = Math.PI * (1 - u), r = R - 0.055 * (1 - v); return [r * Math.cos(a), y + r * Math.sin(a), 0.06]; }, () => k); s.surf(12, 1, (u, v) => { const a = Math.PI * u, r = R - 0.055 * (1 - v); return [r * Math.cos(a), y + r * Math.sin(a), -0.06]; }, () => k); });
  s.surf(12, 1, (u, v) => { const a = Math.PI * (1 - u); return [0.56 * Math.cos(a), y + 0.56 * Math.sin(a), 0.06 - 0.12 * v]; }, () => c[0]); s.surf(12, 1, (u, v) => { const a = Math.PI * u; return [0.23 * Math.cos(a), y + 0.23 * Math.sin(a), 0.06 - 0.12 * v]; }, () => c[5]); for (const k of PAIR) for (const [x, h, r] of [[0.42, 0, 0.14], [0.55, -0.02, 0.11], [0.29, -0.02, 0.11]]) s.ball([k * x, y + h, 0.02], [r, r * 0.9, r * 1.15], 6, 3, () => WHITE); return s.tilt(0, 0.05);
};
const dragon = () => {
  const s = new Shape(), y = 0.46, g = hex(0x35b38a), d = hex(0x1f8a72), b = hex(0xffe0a0); s.ball([0, y + 0.18, -0.06], [0.23, 0.22, 0.27], 10, 6, () => g); s.ball([0, y + 0.15, 0.03], [0.17, 0.18, 0.21], 8, 4, () => b); s.ball([0, y + 0.5, 0.1], [0.19, 0.17, 0.18], 10, 5, () => g); s.ball([0, y + 0.45, 0.27], [0.12, 0.085, 0.12], 8, 4, () => hex(0x5fd0a6)); eyes(s, 0.1, y + 0.55, 0.235, 0.045);
  const p: V[] = [[0, y + 0.1, -0.28], [0.12, y + 0.02, -0.48], [0.32, y + 0.05, -0.52], [0.42, y + 0.2, -0.44]]; s.rod(p[0], p[1], 0.11, 0.075, g, 5); s.rod(p[1], p[2], 0.075, 0.045, g, 5); s.rod(p[2], p[3], 0.045, 0.02, g, 5); s.ball(p[3], [0.06, 0.08, 0.05], 4, 2, () => ORANGE);
  for (const k of PAIR) { s.rod([k * 0.09, y + 0.62, 0.05], [k * 0.15, y + 0.83, -0.05], 0.045, 0, b, 5); s.ball([k * 0.05, y + 0.49, 0.375], [0.016, 0.014, 0.012], 4, 2, () => DARK); s.ball([k * 0.13, y + 0.03, 0.12], [0.08, 0.05, 0.11], 6, 3, () => d); const o: V = [k * 0.14, y + 0.3, -0.14], t: V[] = [[k * 0.34, y + 0.72, -0.26], [k * 0.66, y + 0.66, -0.34], [k * 0.52, y + 0.42, -0.28], [k * 0.4, y + 0.24, -0.22]]; for (let i = 0; i < 3; i++) { s.tri(o, t[i], t[i + 1], i & 1 ? ORANGE : hex(0xff9a4a)); s.tri(o, t[i + 1], t[i], hex(0xe0702a)); } s.rod(o, t[0], 0.028, 0.018, d, 4); s.rod(t[0], t[1], 0.018, 0, d, 4); }
  for (const [h, z, r] of [[0.68, 0.0, 0.07], [0.52, -0.1, 0.07], [0.42, -0.2, 0.08], [0.31, -0.31, 0.07]]) s.rod([0, y + h - 0.04, z], [0, y + h + 0.08, z - 0.07], r * 0.8, 0, ORANGE, 4); return s;
};

export const MORE_HATS: Record<ExtraHatId, () => Shape> = {
  cap, sweatband, bucket, fez, sprout, cherry, paperhat, beret, hardhat, bowler, bulb, goggles, bearears, boater, icecream, burger, pineapple, cheese, froggy, crab, knight, samurai, jesterhat, octopus, snail, penguin, rocket, snowman, campfire, castle, rainbow, dragon,
};
