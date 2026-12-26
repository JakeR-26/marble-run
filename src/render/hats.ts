import type { HatId, ModelMesh } from '../types.ts';

/**
 * Hats, modelled for a marble of radius 0.5 centred on the origin: +y up, +z the way the wearer faces, +x its left.
 * A hat does not roll with the marble: draw it with the marble's position, a yaw-only rotation (heading of travel) and
 * scale = marble radius / 0.5. The light is baked for that upright pose.
 */
type V = readonly [number, number, number];
type Rgb = readonly [number, number, number];
const hex = (n: number): Rgb => [n >> 16, (n >> 8) & 255, n & 255];
const TAU = Math.PI * 2;

class Shape {
  pos: number[] = []; col: number[] = []; idx: number[] = [];
  private vert(p: V, n: V, c: Rgb) {
    const l = Math.hypot(n[0], n[1], n[2]) || 1, d = (n[0] * 0.35 + n[1] * 0.8 + n[2] * -0.48) / l, k = 0.6 + 0.2 * (n[1] / l) + 0.34 * Math.max(0, d), hi = Math.max(0, d - 0.8) * 110;
    this.pos.push(p[0], p[1], p[2]); for (let i = 0; i < 3; i++) this.col.push(Math.max(0, Math.min(255, Math.round(c[i] * k + hi)))); this.col.push(255);
    return this.pos.length / 3 - 1;
  }
  tri(a: V, b: V, c: V, col: Rgb, na?: V, nb?: V, nc?: V) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(n[0], n[1], n[2]) < 1e-7) return;
    this.idx.push(this.vert(a, na ?? n, col), this.vert(b, nb ?? n, col), this.vert(c, nc ?? n, col));
  }
  quad(a: V, b: V, c: V, d: V, col: Rgb) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  /** Smooth surface over nu x nv cells; f maps 0..1, 0..1 to a point with (du x dv) pointing out. */
  surf(nu: number, nv: number, f: (u: number, v: number) => V, col: (i: number, j: number) => Rgb) {
    const e = 1e-3, nor = (u: number, v: number): V => {
      const w = Math.min(1 - 2 * e, Math.max(2 * e, v)), a = f(u - e, w), b = f(u + e, w), c = f(u, w - e), d = f(u, w + e);
      const p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv, a = f(u0, v0), b = f(u1, v0), c = f(u1, v1), d = f(u0, v1), k = col(i, j);
      const na = nor(u0, v0), nb = nor(u1, v0), nc = nor(u1, v1), nd = nor(u0, v1);
      this.tri(a, c, d, k, na, nc, nd); this.tri(a, b, c, k, na, nb, nc);
    }
  }
  /** Surface of revolution round y; each profile segment is shaded as a flat band so the edges stay crisp. */
  lathe(seg: number, prof: readonly (readonly [number, number])[], col: (i: number, j: number) => Rgb) {
    for (let j = 0; j + 1 < prof.length; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1]; this.surf(seg, 1, (u, v) => { const r = r0 + (r1 - r0) * v; return [r * Math.cos(u * TAU), y0 + (y1 - y0) * v, -r * Math.sin(u * TAU)]; }, (i) => col(i, j)); }
  }
  ball(c: V, r: V, nu: number, nv: number, col: (i: number, j: number) => Rgb) {
    this.surf(nu, nv, (u, v) => { const t = (v - 0.5) * Math.PI, k = Math.cos(t); return [c[0] + r[0] * k * Math.cos(u * TAU), c[1] + r[1] * Math.sin(t), c[2] - r[2] * k * Math.sin(u * TAU)]; }, col);
  }
  /** Round bar from a to b, ra and rb thick; closed only where it tapers to 0. */
  rod(a: V, b: V, ra: number, rb: number, col: Rgb | ((i: number, j: number) => Rgb), n = 5, m = 1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), t = Math.abs(d[1]) < 0.9 * l ? [0, 1, 0] : [1, 0, 0];
    let e = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]]; const q = Math.hypot(e[0], e[1], e[2]); e = e.map((v) => v / q); const f = [(d[1] * e[2] - d[2] * e[1]) / l, (d[2] * e[0] - d[0] * e[2]) / l, (d[0] * e[1] - d[1] * e[0]) / l];
    this.surf(n, m, (u, v) => { const r = ra + (rb - ra) * v, c = Math.cos(u * TAU) * r, s = Math.sin(u * TAU) * r; return [a[0] + d[0] * v + e[0] * c + f[0] * s, a[1] + d[1] * v + e[1] * c + f[1] * s, a[2] + d[2] * v + e[2] * c + f[2] * s]; }, typeof col === 'function' ? col : () => col);
  }
  /** Lean the whole thing round the marble's centre: x = forward/back, z = sideways, radians. */
  tilt(x: number, z: number) {
    const p = this.pos, cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z);
    for (let i = 0; i < p.length; i += 3) { const y = p[i + 1] * cx - p[i + 2] * sx, zz = p[i + 1] * sx + p[i + 2] * cx, xx = p[i]; p[i] = xx * cz - y * sz; p[i + 1] = xx * sz + y * cz; p[i + 2] = zz; } return this;
  }
  mesh(): ModelMesh {
    let rad = 0; for (let i = 0; i < this.pos.length; i += 3) rad = Math.max(rad, Math.hypot(this.pos[i], this.pos[i + 1], this.pos[i + 2]));
    return { pos: Float32Array.from(this.pos), col: Uint8Array.from(this.col), idx: Uint32Array.from(this.idx), rad };
  }
}

const RED = hex(0xe8432e), YEL = hex(0xffcf33), WHITE = hex(0xfff8ea), BLUE = hex(0x2b86e0), GREEN = hex(0x35b36a), GOLD = hex(0xffbe2e), INK = hex(0x2a2a38), ORANGE = hex(0xff7a1c);

const party = () => {
  const s = new Shape(), n = 10; const c = [hex(0xff5fa2), YEL, hex(0x35c4d0)];
  s.lathe(n, [[0.36, 0.33], [0.27, 0.57], [0.18, 0.81], [0.05, 1.12]], (i, j) => c[(i + j * 2) % 5 < 2 ? 1 : (i + j) % 2 ? 0 : 2]);
  s.ball([0, 1.16, 0], [0.13, 0.13, 0.13], 7, 4, (i) => (i & 1 ? WHITE : YEL)); return s.tilt(-0.1, -0.24);
};
const crown = () => {
  const s = new Shape(), n = 10, at = (i: number, r: number, y: number): V => [r * Math.cos((i / n) * TAU), y, -r * Math.sin((i / n) * TAU)];
  for (let i = 0; i < n; i++) {
    const p = (k: number) => (k & 1 ? 0.92 : 0.66), a = at(i, 0.38, 0.32), b = at(i + 1, 0.38, 0.32), c = at(i + 1, 0.44, p(i + 1)), d = at(i, 0.44, p(i));
    s.quad(a, b, c, d, GOLD); const ia = at(i, 0.33, 0.32), ib = at(i + 1, 0.33, 0.32), ic = at(i + 1, 0.4, p(i + 1)), id = at(i, 0.4, p(i));
    s.quad(ib, ia, id, ic, hex(0xe0931c)); s.quad(d, c, ic, id, hex(0xffe07a));
  }
  for (let i = 1; i < n; i += 2) { const o = at(i, 0.47, 0.55), t = at(i, 0.42, 0.66), l = at(i - 0.3, 0.41, 0.55), r = at(i + 0.3, 0.41, 0.55), m = at(i, 0.4, 0.44), c = i % 4 === 1 ? RED : BLUE; s.tri(o, t, l, c); s.tri(o, r, t, c); s.tri(o, l, m, c); s.tri(o, m, r, c); }
  for (let i = 1; i < n; i += 2) { const q = at(i, 0.42, 0.94); s.ball(q, [0.055, 0.055, 0.055], 4, 2, () => WHITE); }
  return s.tilt(0, 0.1);
};
const propeller = () => {
  const s = new Shape(), c = [RED, YEL, BLUE, GREEN];
  s.surf(8, 3, (u, v) => { const t = 0.42 + v * (Math.PI / 2 - 0.42), r = 0.55 * Math.cos(t); return [r * Math.cos(u * TAU), 0.02 + 0.56 * Math.sin(t), -r * Math.sin(u * TAU)]; }, (i) => c[(i >> 1) & 3]);
  // peak at the front
  const pk = (a: number, r: number, y: number): V => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let i = -2; i < 2; i++) { const a = i * 0.38, b = (i + 1) * 0.38, o = (q: number) => 0.8 - q * q * 0.3; s.quad(pk(a, 0.5, 0.25), pk(a, o(a), 0.2), pk(b, o(b), 0.2), pk(b, 0.5, 0.25), BLUE); }
  s.lathe(6, [[0.06, 0.56], [0.05, 0.74]], () => INK); s.ball([0, 0.76, 0], [0.09, 0.07, 0.09], 6, 3, () => RED);
  for (const k of [1, -1]) { // twisted blades
    const p = (x: number, z: number, y: number): V => [k * x, y, k * z];
    s.quad(p(0.06, 0.04, 0.8), p(0.32, 0.15, 0.85), p(0.32, -0.13, 0.72), p(0.06, -0.05, 0.74), YEL); s.quad(p(0.32, 0.15, 0.85), p(0.56, 0.08, 0.83), p(0.56, -0.08, 0.72), p(0.32, -0.13, 0.72), RED);
  }
  return s;
};
const cone = () => {
  const s = new Shape(), y = 0.38, b = 0.43, t = 0.09, p = (x: number, z: number, h: number): V => [x * b, y + h, z * b];
  s.quad(p(-1, 1, t), p(1, 1, t), p(1, -1, t), p(-1, -1, t), ORANGE);
  for (const [x0, z0, x1, z1] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) s.quad(p(x0, z0, 0), p(x1, z1, 0), p(x1, z1, t), p(x0, z0, t), hex(0xd65a10));
  s.lathe(10, [[0.32, y + t], [0.265, 0.68], [0.2, 0.86], [0.15, 0.99], [0.1, 1.12], [0.06, 1.22], [0, 1.22]], (_, j) => (j === 1 || j === 3 ? WHITE : j === 5 ? hex(0x8a3408) : ORANGE)); return s.tilt(0.05, 0.13);
};
const halo = () => {
  const s = new Shape(); s.surf(14, 5, (u, v) => { const a = u * TAU, t = -v * TAU, r = 0.36 + 0.075 * Math.cos(t); return [r * Math.cos(a), 0.84 - 0.075 * Math.sin(t), -r * Math.sin(a)]; }, (_, j) => (j === 1 || j === 2 ? hex(0xfff3a8) : hex(0xffd84a)));
  for (let i = 0; i < s.col.length; i++) if (i % 4 < 3) s.col[i] = Math.min(255, s.col[i] + 40); // it glows
  return s.tilt(0.12, -0.12);
};
const horns = () => {
  const s = new Shape();
  for (const k of [1, -1]) s.surf(7, 5, (u, v) => {
    const a = u * TAU * k, w = 0.16 * (1 - v) ** 0.8 + 0.001, th = v * 1.75, x = 0.3 + 0.36 * Math.sin(th), y = 0.28 + 0.36 * (1 - Math.cos(th)) + 0.2 * v, dx = Math.cos(th), dy = Math.sin(th) + 0.4, l = Math.hypot(dx, dy);
    return [k * (x - (dy / l) * w * Math.cos(a)), y + (dx / l) * w * Math.cos(a), w * Math.sin(a) + 0.05 * v];
  }, (_, j) => (j === 0 ? hex(0xb92d22) : j < 3 ? RED : j === 3 ? hex(0xff9a3d) : hex(0xffe3a0)));
  return s;
};
const tophat = () => {
  const s = new Shape(); s.lathe(12, [[0.3, 0.39], [0.6, 0.42], [0.6, 0.47], [0.33, 0.45], [0.335, 0.6], [0.38, 1.08], [0, 1.08]], (_, j) => (j === 3 ? RED : j === 1 ? hex(0x4a4a60) : INK)); return s.tilt(-0.06, 0.2);
};
const duck = () => {
  const s = new Shape(), y = 0.42, body = hex(0xffd21f), wing = hex(0xffb80f), beak = ORANGE;
  // body: an egg whose tail end is pinched and lifted
  s.surf(8, 4, (u, v) => { const t = (v - 0.5) * Math.PI, k = Math.cos(t), z = -Math.sin(u * TAU) * k, back = Math.max(0, -z); return [0.31 * k * Math.cos(u * TAU) * (1 - 0.45 * back), y + 0.24 + 0.23 * Math.sin(t) + 0.26 * back * back, 0.4 * z - 0.06 * back]; }, () => body);
  s.ball([0, y + 0.62, 0.16], [0.235, 0.225, 0.225], 7, 4, () => body);
  // fat open bill
  const B = (x: number, h: number, z: number): V => [x, y + 0.57 + h, 0.34 + z];
  s.quad(B(-0.13, 0.05, 0), B(-0.12, 0.05, 0.21), B(0.12, 0.05, 0.21), B(0.13, 0.05, 0), beak); s.tri(B(-0.13, 0.05, 0), B(0.13, 0.05, 0), B(0, 0.12, 0), beak); s.tri(B(-0.12, 0.05, 0.21), B(0.12, 0.05, 0.21), B(0, 0.12, 0), hex(0xff9440));
  s.tri(B(-0.13, 0.05, 0), B(-0.12, 0.05, 0.21), B(0, 0.12, 0), beak); s.tri(B(0.13, 0.05, 0), B(0, 0.12, 0), B(0.12, 0.05, 0.21), beak);
  s.quad(B(-0.09, 0, 0), B(0.09, 0, 0), B(0.08, -0.07, 0.15), B(-0.08, -0.07, 0.15), hex(0xd9480f));
  for (const k of [1, -1]) {
    s.ball([k * 0.13, y + 0.7, 0.325], [0.062, 0.078, 0.062], 5, 3, () => INK); // beady eyes with a glint
    const g: V[] = [[k * 0.13 - 0.03, y + 0.74, 0.385], [k * 0.13 + 0.03, y + 0.745, 0.385], [k * 0.13, y + 0.69, 0.395]], up: V = [0, 1, 0]; s.tri(g[0], g[2], g[1], WHITE, up, up, up);
    // stubby wings
    const w = (x: number, h: number, z: number): V => [k * x, y + h, z], a = w(0.33, 0.34, 0.12), b = w(0.4, 0.2, 0.0), c = w(0.33, 0.42, -0.3), d = w(0.27, 0.2, -0.16), e = w(0.27, 0.12, 0.1);
    const t = (p: V, m: V, n: V) => (k > 0 ? s.tri(p, m, n, wing) : s.tri(p, n, m, wing)); t(a, b, c); t(b, d, c); t(a, e, b); t(e, d, b);
  }
  return s;
};

/* ---- the ones to unlock ---- */
const PINK = hex(0xff7fb6), BROWN = hex(0x7a4a2f), TAN = hex(0xc98d4c), STEEL = hex(0xb9c4d4), BONE = hex(0xfff0cf), DARK = hex(0x1f4f36), VIOLET = hex(0x6a3fc0);
/** Skull cap that hugs the marble down to height y0. */
const dome = (s: Shape, seg: number, y0: number, col: (i: number, j: number) => Rgb, r = 0.54, rows = 3) => { const a = Math.asin(y0 / r); s.surf(seg, rows, (u, v) => { const t = a + v * (Math.PI / 2 - a), q = r * Math.cos(t); return [q * Math.cos(u * TAU), r * Math.sin(t), -q * Math.sin(u * TAU)]; }, col); };
/** Hat brim, r0 to r1, seen from both sides; lift(angle, v) is its height. */
const brim = (s: Shape, seg: number, r0: number, r1: number, lift: (a: number, v: number) => number, top: Rgb, under: Rgb) => {
  const at = (u: number, v: number, d: number): V => { const r = r0 + (r1 - r0) * v; return [r * Math.cos(u * TAU), lift(u * TAU, v) - d, -r * Math.sin(u * TAU)]; };
  s.surf(seg, 2, (u, v) => at(u, 1 - v, 0), () => top); s.surf(seg, 1, (u, v) => at(u, v, 0.03), () => under);
};
const bow = () => {
  const s = new Shape(); for (const k of [1, -1]) { s.rod([0, 0.6, 0.1], [k * 0.36, 0.7, 0.1], 0.05, 0.2, (i) => (i & 1 ? hex(0xff4f8f) : PINK), 6); s.ball([k * 0.36, 0.7, 0.1], [0.05, 0.2, 0.2], 6, 4, () => hex(0xffb3d2)); s.rod([k * 0.03, 0.6, 0.12], [k * 0.2, 0.36, 0.42], 0.03, 0.08, PINK, 4); }
  s.ball([0, 0.61, 0.1], [0.1, 0.1, 0.1], 6, 4, () => hex(0xe83a7c)); return s.tilt(0.1, -0.25);
};
const beanie = () => {
  const s = new Shape(), c = [hex(0x2b86e0), hex(0x1f6ac0)]; dome(s, 10, 0.26, (i, j) => (j === 1 ? WHITE : c[i & 1]), 0.55); s.lathe(10, [[0.47, 0.14], [0.55, 0.16], [0.55, 0.3], [0.48, 0.32]], (i) => (i & 1 ? RED : hex(0xcc3524)));
  s.ball([0, 0.64, 0], [0.14, 0.13, 0.14], 7, 4, (i) => (i & 1 ? WHITE : hex(0xe4e8f2))); return s.tilt(-0.12, 0.08);
};
const egg = () => {
  const s = new Shape(); s.surf(14, 2, (u, v) => { const a = u * TAU, r = (0.5 + 0.08 * Math.sin(a * 3) + 0.05 * Math.sin(a * 5 + 1)) * (1 - v), d = r * r; return [r * Math.cos(a), 0.56 - d * 1.05 + 0.02, -r * Math.sin(a)]; }, () => WHITE);
  s.ball([0.03, 0.57, 0.04], [0.19, 0.12, 0.19], 9, 5, () => hex(0xffb81f)); return s.tilt(0.05, -0.15);
};
const flower = () => {
  const s = new Shape(); s.rod([0, 0.45, 0], [0, 0.8, 0], 0.035, 0.03, GREEN); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.cos(a), z = Math.sin(a), w = 0.095, p = (r: number, k: number, y: number): V => [x * r - z * k, y, z * r + x * k], q = [p(0.05, 0, 0.86), p(0.24, w, 0.93), p(0.4, 0, 0.92), p(0.24, -w, 0.93)] as const, col = i & 1 ? WHITE : hex(0xf0eadb); s.quad(q[3], q[2], q[1], q[0], col); s.quad(q[0], q[1], q[2], q[3], hex(0xd9d2c0)); }
  s.ball([0, 0.88, 0], [0.12, 0.08, 0.12], 7, 4, () => YEL); for (const k of [1, -1]) { s.tri([0, 0.5, 0], [k * 0.26, 0.68, 0.06], [k * 0.24, 0.6, -0.08], GREEN); s.tri([0, 0.5, 0], [k * 0.24, 0.6, -0.08], [k * 0.26, 0.68, 0.06], DARK); } return s.tilt(0.5, -0.12);
};
const catears = () => {
  const s = new Shape(); for (const k of [1, -1]) { const t: V = [k * 0.36, 0.86, -0.02], a: V = [k * 0.08, 0.47, 0.06], b: V = [k * 0.44, 0.24, 0.06], c: V = [k * 0.27, 0.36, -0.2], f = (p: V, q: V, r: V, col: Rgb) => (k > 0 ? s.tri(p, q, r, col) : s.tri(p, r, q, col)), m = (p: V, u: number): V => { const g = [k * 0.29, 0.53, 0.06]; return [p[0] + (g[0] - p[0]) * u, p[1] + (g[1] - p[1]) * u, p[2] + (g[2] - p[2]) * u + 0.022]; };
    f(a, b, t, INK); f(b, c, t, hex(0x3a3a4c)); f(c, a, t, hex(0x20202c)); f(m(a, 0.35), m(b, 0.35), m(t, 0.35), PINK); } return s;
};
const bunny = () => {
  const s = new Shape(); for (const k of [1, -1]) { const x = k * 0.17, lean = k * 0.1; s.surf(7, 6, (u, v) => { const t = (v - 0.5) * Math.PI, c = Math.cos(t), y = Math.sin(t); return [x + lean * (y + 1) + 0.115 * c * Math.cos(u * TAU), 0.84 + 0.42 * y, -0.055 * c * Math.sin(u * TAU) - 0.05]; }, () => WHITE); s.surf(6, 4, (u, v) => { const t = (v - 0.5) * Math.PI, c = Math.cos(t), y = Math.sin(t); return [x + lean * (y + 1) + 0.065 * c * Math.cos(u * TAU), 0.84 + 0.33 * y, -0.05 * c * Math.sin(u * TAU) - 0.02]; }, () => PINK); } return s;
};
const chef = () => { const s = new Shape(), n = 12; s.lathe(n, [[0.35, 0.34], [0.35, 0.6]], () => hex(0xe6e9f2)); s.surf(n, 5, (u, v) => { const a = u * TAU, t = (v - 0.5) * Math.PI, r = (0.44 + 0.05 * Math.cos(a * 6)) * Math.cos(t * 0.93) + 0.02; return [r * Math.cos(a), 0.78 + 0.2 * Math.sin(t), -r * Math.sin(a)]; }, () => WHITE); return s.tilt(-0.05, 0.12); };
const boppers = () => { const s = new Shape(); s.surf(10, 4, (u, v) => { const a = u * Math.PI, t = v * TAU, r = 0.52 + 0.03 * Math.cos(t); return [-r * Math.cos(a), r * Math.sin(a), 0.03 * Math.sin(t)]; }, () => INK); for (const k of [1, -1]) { s.rod([k * 0.18, 0.48, 0], [k * 0.34, 1, 0.04], 0.022, 0.018, INK, 4); s.ball([k * 0.35, 1.06, 0.04], [0.12, 0.12, 0.12], 8, 5, (i, j) => ((i + j) & 1 ? hex(0x7be04a) : hex(0xb4f573))); } return s; };
const cowboy = () => {
  const s = new Shape(); brim(s, 14, 0.3, 0.74, (a, v) => 0.4 + 0.26 * v * v * Math.cos(a) ** 2 - 0.05 * v * Math.sin(a) ** 2, TAN, BROWN);
  s.surf(12, 4, (u, v) => { const a = u * TAU, r = v < 0.75 ? 0.33 - 0.09 * v : 0.262 * (1 - v) * 4, y = 0.4 + 0.46 * Math.min(1, v / 0.75) - (v > 0.75 ? 0.1 * (v - 0.75) * 4 : 0) + 0.06 * Math.sin(a) ** 2 * v; return [r * Math.cos(a) * 0.95, y, -r * Math.sin(a) * 1.12]; }, (_, j) => (j === 0 ? hex(0x5a2f1a) : TAN)); return s.tilt(-0.08, 0.06);
};
const gradcap = () => {
  const s = new Shape(), y = 0.68, p = (a: number, h: number): V => [0.62 * Math.cos(a), h, -0.62 * Math.sin(a)]; s.lathe(10, [[0.42, 0.28], [0.37, 0.66]], () => INK); const q = [0, 1, 2, 3].map((i) => (i / 4) * TAU + Math.PI / 4 + 0.35);
  s.quad(p(q[0], y + 0.05), p(q[1], y + 0.05), p(q[2], y + 0.05), p(q[3], y + 0.05), hex(0x3a3a50)); s.quad(p(q[3], y), p(q[2], y), p(q[1], y), p(q[0], y), hex(0x181822)); for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; s.quad(p(a, y), p(b, y), p(b, y + 0.05), p(a, y + 0.05), INK); }
  s.ball([0, y + 0.07, 0], [0.05, 0.035, 0.05], 6, 3, () => YEL); const e = p(q[3], y + 0.07), m: V = [e[0] * 0.93, e[1], e[2] * 0.93]; s.rod([0, y + 0.07, 0], m, 0.015, 0.015, YEL, 4); s.rod([m[0], y + 0.09, m[2]], [m[0] * 1.1, y - 0.3, m[2] * 1.1], 0.02, 0.055, GOLD, 5); return s.tilt(0.06, -0.1);
};
const mushroom = () => {
  const s = new Shape(); s.lathe(9, [[0.24, 0.4], [0.2, 0.62]], () => BONE); s.surf(14, 4, (u, v) => { const t = v * (Math.PI / 2), r = 0.58 * Math.cos(t); return [r * Math.cos(u * TAU), 0.58 + 0.44 * Math.sin(t), -r * Math.sin(u * TAU)]; }, () => RED); s.lathe(14, [[0, 0.62], [0.58, 0.58]].map(([r, y]) => [r, y] as const), () => hex(0xf2dcb8));
  for (const [a, t, r] of [[0.4, 0.55, 0.12], [1.7, 0.4, 0.1], [2.9, 0.6, 0.12], [4.2, 0.45, 0.11], [5.2, 0.7, 0.09], [1, 1.35, 0.11]]) { const c = Math.cos(t), n: V = [c * Math.cos(a), Math.sin(t), -c * Math.sin(a)]; s.ball([n[0] * 0.55, 0.58 + n[1] * 0.42, n[2] * 0.55], [r, r * 0.75, r], 6, 3, () => WHITE); } return s.tilt(0.02, 0.12);
};
const headphones = () => {
  const s = new Shape(); s.surf(12, 5, (u, v) => { const a = u * Math.PI, t = v * TAU, r = 0.62 + 0.045 * Math.cos(t); return [-r * Math.cos(a), r * Math.sin(a), 0.07 * Math.sin(t)]; }, (i) => (i > 3 && i < 8 ? hex(0x4a4a60) : INK));
  for (const k of [1, -1]) { s.ball([k * 0.53, 0, 0], [0.12, 0.24, 0.24], 9, 6, () => INK); s.ball([k * 0.6, 0, 0], [0.09, 0.16, 0.16], 8, 4, () => hex(0x19c7c0)); } return s;
};
const santa = () => {
  const s = new Shape(); s.surf(10, 5, (u, v) => { const a = u * TAU, r = 0.44 * (1 - v) ** 0.9 + 0.03, b = v * v; return [r * Math.cos(a) + 0.42 * b, 0.3 + 0.72 * v - 0.42 * b * v, -r * Math.sin(a) - 0.06 * b]; }, () => RED);
  s.surf(12, 6, (u, v) => { const a = u * TAU, t = -v * TAU, r = 0.45 + 0.085 * Math.cos(t); return [r * Math.cos(a), 0.28 - 0.085 * Math.sin(t), -r * Math.sin(a)]; }, () => WHITE); s.ball([0.44, 0.58, -0.06], [0.11, 0.11, 0.11], 7, 4, () => WHITE); return s.tilt(-0.12, 0.12);
};
const sombrero = () => {
  const s = new Shape(); brim(s, 16, 0.3, 0.9, (_, v) => 0.42 - 0.08 * Math.sin(v * Math.PI) + 0.16 * v ** 3, YEL, hex(0xc98a1a)); s.lathe(12, [[0.32, 0.4], [0.31, 0.52], [0.28, 0.62], [0.2, 0.88], [0, 0.96]], (i, j) => (j === 1 ? (i & 1 ? RED : GREEN) : j === 0 ? RED : YEL));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.ball([0.9 * Math.cos(a), 0.56, -0.9 * Math.sin(a)], [0.055, 0.055, 0.055], 4, 3, () => (i & 1 ? RED : GREEN)); } return s.tilt(-0.1, 0.08);
};
const fin = () => {
  const s = new Shape(), G = hex(0x7c8ca3), n = 6, f = (v: number): [number, number, number] => { const y = 0.42 + 0.62 * v; return [y, 0.34 - 0.62 * v ** 1.6, -0.3 - 0.14 * v + 0.16 * Math.sin(v * Math.PI)]; };
  for (let i = 0; i < n; i++) for (const k of [1, -1]) { const [y0, a0, b0] = f(i / n), [y1, a1, b1] = f((i + 1) / n), w = (q: number) => k * 0.1 * (1 - q) + k * 0.006, m0 = (a0 + b0) / 2, m1 = (a1 + b1) / 2, A: V = [0, y0, a0], B: V = [w(i / n), y0, m0], C: V = [0, y0, b0], D: V = [0, y1, a1], E: V = [w((i + 1) / n), y1, m1], F: V = [0, y1, b1], q = (p: V, r: V, t: V, u: V, c: Rgb) => (k > 0 ? s.quad(p, r, t, u, c) : s.quad(u, t, r, p, c)); q(A, B, E, D, G); q(B, C, F, E, hex(0x66758c)); } return s;
};
const cactus = () => {
  const s = new Shape(), g = (i: number) => (i & 1 ? hex(0x2f9a55) : hex(0x45b96b)); s.lathe(9, [[0.2, 0.42], [0.28, 0.66], [0.31, 0.66], [0.31, 0.74], [0, 0.72]], (_, j) => (j === 3 ? BROWN : hex(0xd2693a))); s.ball([0, 1, 0], [0.17, 0.34, 0.17], 10, 5, g);
  s.rod([0.1, 0.94, 0], [0.31, 0.98, 0], 0.06, 0.07, g(0)); s.ball([0.32, 1.09, 0], [0.08, 0.15, 0.08], 6, 4, g); s.rod([-0.1, 1.04, 0], [-0.28, 1.08, 0], 0.055, 0.06, g(0)); s.ball([-0.29, 1.17, 0], [0.07, 0.12, 0.07], 6, 4, g); s.ball([0, 1.35, 0], [0.09, 0.06, 0.09], 6, 3, (i) => (i & 1 ? PINK : hex(0xff4f8f))); return s.tilt(0, 0.08);
};
const mohawk = () => {
  const s = new Shape(), n = 9, c = [hex(0xff3d8b), hex(0xff6a3d), hex(0xffc61a), hex(0x35c46a), hex(0x2b9ae0), hex(0x7a4fe0)]; for (let i = 0; i < n; i++) { const a = -0.95 + (i / (n - 1)) * 2.3, t = (q: number, r: number, x: number): V => [x, r * Math.cos(a + q), -r * Math.sin(a + q)], h = 0.98 - 0.16 * Math.abs(i / (n - 1) - 0.35) * 2, col = c[Math.floor((i / n) * 6)], P = t(0.12, h, 0);
    const p = [t(-0.17, 0.46, 0), t(0, 0.47, 0.1), t(0.17, 0.46, 0), t(0, 0.47, -0.1)]; for (let k = 0; k < 4; k++) s.tri(p[k], p[(k + 1) % 4], P, col); } return s;
};
const pirate = () => {
  const s = new Shape(), lift = (a: number, v: number) => 0.36 + 0.44 * v * (0.42 + 0.58 * Math.cos((a + Math.PI / 2) * 1.5) ** 2); dome(s, 10, 0.3, () => INK, 0.52, 2); brim(s, 18, 0.38, 0.62, lift, INK, hex(0x3b3b50));
  s.surf(18, 3, (u, v) => { const a = u * TAU, t = -v * TAU, r = 0.62 + 0.025 * Math.cos(t); return [r * Math.cos(a), lift(a, 1) - 0.025 * Math.sin(t), -r * Math.sin(a)]; }, () => GOLD);
  s.ball([0, 0.63, 0.55], [0.115, 0.105, 0.06], 7, 4, () => WHITE); s.ball([0, 0.53, 0.55], [0.065, 0.05, 0.05], 5, 3, () => WHITE); for (const k of [1, -1]) s.ball([k * 0.045, 0.63, 0.605], [0.03, 0.034, 0.016], 5, 3, () => INK); return s;
};
const viking = () => {
  const s = new Shape(); dome(s, 10, 0.18, (i) => (i % 5 === 0 ? GOLD : STEEL), 0.55); s.lathe(10, [[0.52, 0.12], [0.575, 0.13], [0.575, 0.24], [0.53, 0.25]], () => GOLD); s.ball([0, 0.57, 0], [0.07, 0.07, 0.07], 5, 3, () => GOLD);
  for (const k of [1, -1]) s.surf(7, 5, (u, v) => { const a = u * TAU * k, w = 0.12 * (1 - v) ** 0.7 + 0.001, th = v * 1.5, dx = Math.cos(th), dy = Math.sin(th); return [k * (0.46 + 0.4 * Math.sin(th) - dy * w * Math.cos(a)), 0.32 + 0.44 * (1 - Math.cos(th)) + 0.1 * v + dx * w * Math.cos(a), w * Math.sin(a)]; }, (_, j) => (j === 0 ? BROWN : BONE)); return s;
};
const cake = () => {
  const s = new Shape(); s.lathe(12, [[0, 0.44], [0.46, 0.42], [0.46, 0.47], [0.4, 0.47], [0.4, 0.68], [0.27, 0.7], [0.27, 0.86], [0, 0.88]], (i, j) => (j < 3 ? STEEL : j === 3 ? hex(0xc98148) : j === 4 || j === 6 ? WHITE : PINK));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.ball([0.34 * Math.cos(a), 0.71, -0.34 * Math.sin(a)], [0.05, 0.05, 0.05], 5, 3, () => RED); } for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4, x = 0.14 * Math.cos(a), z = -0.14 * Math.sin(a); s.rod([x, 0.86, z], [x, 1.06, z], 0.025, 0.025, [BLUE, YEL, GREEN][i], 4); s.ball([x, 1.12, z], [0.03, 0.06, 0.03], 4, 3, () => hex(0xffb020)); } return s.tilt(0, -0.06);
};
const antlers = () => {
  const s = new Shape(), c = hex(0x9a6236), t = hex(0xd6a873); for (const k of [1, -1]) { const p: V[] = [[k * 0.16, 0.45, 0], [k * 0.34, 0.74, -0.06], [k * 0.52, 0.94, 0], [k * 0.5, 1.2, 0.06]]; s.rod(p[0], p[1], 0.06, 0.05, c); s.rod(p[1], p[2], 0.05, 0.042, c); s.rod(p[2], p[3], 0.042, 0, t); s.rod(p[1], [k * 0.26, 1.04, 0.08], 0.042, 0, t); s.rod(p[2], [k * 0.78, 1.06, 0.02], 0.04, 0, t); s.rod([k * 0.25, 0.6, -0.03], [k * 0.2, 0.74, 0.24], 0.04, 0, t); } return s;
};
const unicorn = () => {
  const s = new Shape(), a: V = [0, 0.44, 0.2], b: V = [0, 1.16, 0.5], w = [hex(0xfff3fb), hex(0xffc9e6), hex(0xd8d0ff)]; s.rod(a, b, 0.12, 0, (i, j) => w[(i + j) % 3], 6, 7);
  for (const k of [1, -1]) { s.rod([k * 0.24, 0.4, 0], [k * 0.35, 0.74, 0], 0.11, 0, WHITE, 5); s.rod([k * 0.245, 0.43, 0.05], [k * 0.34, 0.68, 0.03], 0.07, 0, PINK, 4); }
  const c = [PINK, hex(0xb48cff), hex(0x7fd4ff), hex(0xffe27a)]; for (let i = 0; i < 6; i++) { const q = 0.05 + i * 0.36; s.ball([0.03 * (i & 1 ? 1 : -1), 0.52 * Math.cos(q), -0.52 * Math.sin(q)], [0.13, 0.13, 0.13], 5, 3, () => c[i & 3]); } return s;
};
const wizard = () => {
  const s = new Shape(); brim(s, 14, 0.3, 0.72, (a, v) => 0.4 - 0.05 * v + 0.05 * v * Math.sin(a * 2), VIOLET, hex(0x3e2378)); s.surf(10, 6, (u, v) => { const a = u * TAU, r = 0.35 * (1 - v) + 0.002, b = Math.max(0, v - 0.45); return [r * Math.cos(a) + 0.75 * b * b, 0.4 + 0.98 * v - 0.3 * b * b, -r * Math.sin(a) - 0.5 * b * b]; }, (i, j) => (j === 0 ? GOLD : VIOLET));
  for (const [a, y, r] of [[4.6, 0.72, 0.27], [5.7, 0.9, 0.2], [3.5, 0.86, 0.22], [1.6, 0.75, 0.255], [0.4, 0.7, 0.265], [2.5, 0.66, 0.28]]) { const x = Math.cos(a), z = -Math.sin(a), q = (u: number, v: number): V => [x * (r + 0.02 - v * 0.33) + z * u, y + v, z * (r + 0.02 - v * 0.33) - x * u]; for (let i = 0; i < 2; i++) { const o = i * Math.PI, p = (d: number) => q(Math.sin(o + d) * 0.07, Math.cos(o + d) * 0.07); s.tri(p(0), p(-2.09), p(2.09), YEL); } } return s.tilt(-0.05, 0.05);
};
const ufo = () => {
  const s = new Shape(), y = 0.86; s.lathe(14, [[0, y - 0.12], [0.3, y - 0.1], [0.62, y], [0.6, y + 0.04], [0.28, y + 0.13]], (i, j) => (j === 0 ? hex(0x9dffb0) : j === 1 ? hex(0x7f8ca4) : j === 2 ? hex(0xe8eef8) : STEEL)); s.ball([0, y + 0.13, 0], [0.27, 0.24, 0.27], 10, 5, (_, j) => (j < 2 ? STEEL : hex(0x8fe6ff)));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.ball([0.48 * Math.cos(a), y - 0.035, -0.48 * Math.sin(a)], [0.055, 0.045, 0.055], 5, 3, () => [YEL, RED, hex(0x5cf07a), PINK][i & 3]); } return s.tilt(0.06, -0.14);
};

const MAKE: Record<Exclude<HatId, 'none'>, () => Shape> = {
  party, crown, propeller, cone, halo, horns, tophat, duck,
  bow, beanie, egg, flower, catears, bunny, chef, cowboy, gradcap, boppers, mushroom, headphones, santa, sombrero, cactus, fin, mohawk, pirate, viking, cake, antlers, unicorn, wizard, ufo,
};
let cache: { models: ModelMesh[]; index(hat: HatId): number } | null = null;
/** index('none') is -1. */
export function hatModels(): { models: ModelMesh[]; index(hat: HatId): number } {
  if (cache) return cache;
  const ids = Object.keys(MAKE) as Exclude<HatId, 'none'>[];
  return (cache = { models: ids.map((h) => MAKE[h]().mesh()), index: (hat) => ids.indexOf(hat as Exclude<HatId, 'none'>) });
}
