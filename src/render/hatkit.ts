import type { ModelMesh } from '../types.ts';

/** What the hats are built from. The light is baked into the vertex colours. */
export type V = readonly [number, number, number];
export type Rgb = readonly [number, number, number];
export const hex = (n: number): Rgb => [n >> 16, (n >> 8) & 255, n & 255];
export const TAU = Math.PI * 2;

export class Shape {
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

export const RED = hex(0xe8432e), YEL = hex(0xffcf33), WHITE = hex(0xfff8ea), BLUE = hex(0x2b86e0), GREEN = hex(0x35b36a), GOLD = hex(0xffbe2e), INK = hex(0x2a2a38), ORANGE = hex(0xff7a1c);
export const PINK = hex(0xff7fb6), BROWN = hex(0x7a4a2f), TAN = hex(0xc98d4c), STEEL = hex(0xb9c4d4), BONE = hex(0xfff0cf), DARK = hex(0x1f4f36), VIOLET = hex(0x6a3fc0);
/** Skull cap that hugs the marble down to height y0. */
export const dome = (s: Shape, seg: number, y0: number, col: (i: number, j: number) => Rgb, r = 0.54, rows = 3) => { const a = Math.asin(y0 / r); s.surf(seg, rows, (u, v) => { const t = a + v * (Math.PI / 2 - a), q = r * Math.cos(t); return [q * Math.cos(u * TAU), r * Math.sin(t), -q * Math.sin(u * TAU)]; }, col); };
/** Hat brim, r0 to r1, seen from both sides; lift(angle, v) is its height. */
export const brim = (s: Shape, seg: number, r0: number, r1: number, lift: (a: number, v: number) => number, top: Rgb, under: Rgb) => {
  const at = (u: number, v: number, d: number): V => { const r = r0 + (r1 - r0) * v; return [r * Math.cos(u * TAU), lift(u * TAU, v) - d, -r * Math.sin(u * TAU)]; };
  s.surf(seg, 2, (u, v) => at(u, 1 - v, 0), () => top); s.surf(seg, 1, (u, v) => at(u, v, 0.03), () => under);
};
