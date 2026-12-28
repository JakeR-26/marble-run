/** Shapes, noise and point sets that the marble patterns and finishes are painted with. Everything takes a direction on the unit ball. */
export const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const LAT = new Float32Array(4096); { let s = 12345; for (let i = 0; i < 4096; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; LAT[i] = ((s >>> 8) & 0xffff) / 65535; } }
export const lattice = (x: number, y: number, z: number) => LAT[(Math.imul(x, 73) + Math.imul(y, 1409) + Math.imul(z, 2711)) & 4095];
/** Trilinear value noise, 0..1. */
export function noise(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = lattice(X, Y, Z), b = lattice(X + 1, Y, Z), c = lattice(X, Y + 1, Z), d = lattice(X + 1, Y + 1, Z), e = lattice(X, Y, Z + 1), f = lattice(X + 1, Y, Z + 1), g = lattice(X, Y + 1, Z + 1), h = lattice(X + 1, Y + 1, Z + 1);
  const p = a + (b - a) * u, q = c + (d - c) * u, r = e + (f - e) * u, s = g + (h - g) * u, l = p + (q - p) * v, m = r + (s - r) * v; return l + (m - l) * w;
}
export const fbm = (x: number, y: number, z: number) => noise(x, y, z) * 0.57 + noise(x * 2.1 + 7, y * 2.1 + 3, z * 2.1 + 5) * 0.29 + noise(x * 4.3 + 1, y * 4.3 + 9, z * 4.3 + 2) * 0.14;

/** 32 roughly even directions: 12 icosahedron corners, then its 20 face centres. */
export const DOTS: number[][] = [];
{
  const g = (1 + Math.sqrt(5)) / 2, h = 1 / g, put = (x: number, y: number, z: number) => { const l = Math.hypot(x, y, z); DOTS.push([x / l, y / l, z / l]); }, S = [-1, 1];
  for (const p of S) for (const q of S) { put(0, p, q * g); put(p, q * g, 0); put(q * g, 0, p); }
  for (const p of S) for (const q of S) { for (const r of S) put(p, q, r); put(0, p * h, q * g); put(p * h, q * g, 0); put(q * g, 0, p * h); }
}
export const STARS: number[][] = [];
{ let s = 77; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; for (let i = 0; i < 34; i++) { const y = r() * 2 - 1, a = r() * 6.283, c = Math.sqrt(1 - y * y); STARS.push([Math.cos(a) * c, y, Math.sin(a) * c, 0.022 + 0.05 * r() * r()]); } }

/** n even directions (a sunflower wrapped round the ball), x y z in a row. */
export const fib = (n: number) => { const o = new Float64Array(n * 3); for (let i = 0; i < n; i++) { const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; o.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); } return o; };
/** 92 points spread so evenly that their cells are hexagons (and 12 pentagons): the 32 above and two on every edge of the icosahedron. */
export const CELLS = (() => { const o = DOTS.flat(); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const p = DOTS[i], q = DOTS[j]; if (i !== j && p[0] * q[0] + p[1] * q[1] + p[2] * q[2] > 0.4) { const m = p.map((v, k) => v * 2 + q[k]), l = Math.hypot(m[0], m[1], m[2]); for (const v of m) o.push(v / l); } } return Float64Array.from(o); })();
export const ROSES = fib(46), CRACKS = fib(26), SPRINKLES = fib(120);
export let near = 0, edge = 0;
/** Which point is nearest (near) and how far it is to the border with the next one (edge). */
export function cell(P: Float64Array, x: number, y: number, z: number) {
  let a = -2, b = -2, i = 0, j = 0; for (let k = 0; k < P.length; k += 3) { const c = P[k] * x + P[k + 1] * y + P[k + 2] * z; if (c > a) { b = a; j = i; a = c; i = k; } else if (c > b) { b = c; j = k; } }
  near = i; edge = (a - b) / Math.max(1e-6, Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1], P[i + 2] - P[j + 2]));
}
export const sq = (x: number) => x * x;
/** Signed distance to a heart with its point at 0,0 and about 1.1 tall. */
export const heart = (x: number, y: number) => { x = Math.abs(x); return x + y > 1 ? Math.hypot(x - 0.25, y - 0.75) - 0.3536 : Math.sqrt(Math.min(sq(x) + sq(y - 1), sq(x - 0.5 * Math.max(x + y, 0)) + sq(y - 0.5 * Math.max(x + y, 0)))) * Math.sign(x - y); };
/** Signed distance to a polygon given as x, y, x, y, ... */
export function poly(P: readonly number[], x: number, y: number) {
  let d = 1e9, s = 1; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const ex = P[j] - P[i], ey = P[j + 1] - P[i + 1], wx = x - P[i], wy = y - P[i + 1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey)); d = Math.min(d, sq(wx - ex * t) + sq(wy - ey * t));
    const a = y >= P[i + 1], b = y < P[j + 1], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s;
  } return s * Math.sqrt(d);
}
export const BOLT = [0.12, 0.72, -0.42, -0.08, -0.06, -0.08, -0.2, -0.74, 0.42, 0.12, 0.06, 0.12, 0.34, 0.72], GRIN = [-0.6, -0.08, -0.36, -0.2, -0.24, -0.12, -0.1, -0.24, 0.1, -0.24, 0.24, -0.12, 0.36, -0.2, 0.6, -0.08, 0.42, -0.42, 0.26, -0.52, 0.16, -0.4, 0, -0.56, -0.16, -0.4, -0.26, -0.52, -0.42, -0.42];
export const PARTY = [[232, 53, 44], [255, 203, 46], [53, 180, 92], [31, 122, 224], [255, 255, 255]];

/** Signed distance to a 5-point star of outer radius R (negative inside). */
export function starDist(x: number, y: number, R: number) {
  const an = Math.PI / 5, inner = 0.5 * R, r = Math.hypot(x, y); let t = Math.atan2(x, y); t = Math.abs(((t % (2 * an)) + 3 * an) % (2 * an) - an); // 0 at a point
  const px = r * Math.cos(t), py = r * Math.sin(t), bx = inner * Math.cos(an) - R, by = inner * Math.sin(an), l = Math.hypot(bx, by);
  return (by * (px - R) - bx * py) / -l * -1;
}

/** ---- the newer patterns share a pen and a few ways to lay a flat drawing on the ball ---- */
export type Col = readonly number[];
export class Pen {
  r = 0; g = 0; b = 0; readonly A: Col; readonly B: Col; readonly C: Col; readonly aa: number;
  constructor(A: Col, B: Col, C: Col, aa: number) { this.A = A; this.B = B; this.C = C; this.aa = aa; }
  set(c: Col) { this.r = c[0]; this.g = c[1]; this.b = c[2]; }
  mix(c: Col, t: number) { this.r += (c[0] - this.r) * t; this.g += (c[1] - this.g) * t; this.b += (c[2] - this.b) * t; }
  light(k: number) { if (k > 0) { this.r += (255 - this.r) * k; this.g += (255 - this.g) * k; this.b += (255 - this.b) * k; } else { this.r *= 1 + k; this.g *= 1 + k; this.b *= 1 + k; } }
  /** Coverage of a shape from its signed distance in radians. */
  cov(d: number) { return clamp(0.5 - d / (2 * this.aa)); }
  fill(c: Col, d: number, k = 1) { this.mix(c, this.cov(d) * k); }
}
export const acos = (c: number) => Math.acos(c > 1 ? 1 : c < -1 ? -1 : c);
/** Rough signed distance to an ellipse with radii a and b round the origin. */
export const oval = (u: number, v: number, a: number, b: number) => (Math.hypot(u / a, v / b) - 1) * Math.min(a, b);
/** Distance to the line from a,b to c,d. */
export function seg(u: number, v: number, a: number, b: number, c: number, d: number) { const ex = c - a, ey = d - b, t = clamp(((u - a) * ex + (v - b) * ey) / (ex * ex + ey * ey)); return Math.hypot(u - a - ex * t, v - b - ey * t); }
export const ICO = Float64Array.from(DOTS.slice(0, 12).flat()), SPOTS = Float64Array.from(DOTS.flat());
/** Where we are as seen from the nearest point of P: lu to the east, lv to the north; near says which point. */
export let lu = 0, lv = 0;
export function local(P: Float64Array, x: number, y: number, z: number) {
  let a = -2; for (let k = 0; k < P.length; k += 3) { const c = P[k] * x + P[k + 1] * y + P[k + 2] * z; if (c > a) { a = c; near = k; } }
  const X = P[near], Y = P[near + 1], Z = P[near + 2], l = Math.max(0.05, Math.hypot(X, Z)); lu = (Z * x - X * z) / l; lv = (y - Y * a) / l;
}
/** The ball as six faces of a cube, cu and cv running evenly from -1 to 1 on face cf. One unit is about 0.785 radians. */
export let cu = 0, cv = 0, cf = 0;
export function cube(x: number, y: number, z: number) {
  const X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z), q = 4 / Math.PI;
  if (Z >= X && Z >= Y) { cf = z > 0 ? 0 : 1; cu = Math.atan(x / z) * q; cv = Math.atan(y / Z) * q; } else if (X >= Y) { cf = x > 0 ? 2 : 3; cu = Math.atan(-z / x) * q; cv = Math.atan(y / X) * q; } else { cf = y > 0 ? 4 : 5; cu = Math.atan(x / Y) * q; cv = Math.atan(-z / y) * q; }
}
/** The middle of the square that a direction falls in, with n x n squares to a cube face. */
export const at: [number, number, number] = [0, 0, 0];
export function snap(x: number, y: number, z: number, n: number) {
  cube(x, y, z); const f = (v: number) => Math.tan((((Math.min(n - 1, Math.floor(((v + 1) / 2) * n)) + 0.5) / n) * 2 - 1) * (Math.PI / 4)), u = f(cu), v = f(cv), l = 1 / Math.sqrt(1 + u * u + v * v), s = cf & 1 ? -1 : 1;
  if (cf < 2) { at[0] = u * s * l; at[1] = v * l; at[2] = s * l; } else if (cf < 4) { at[0] = s * l; at[1] = v * l; at[2] = -u * s * l; } else { at[0] = u * l; at[1] = s * l; at[2] = -v * s * l; }
}
