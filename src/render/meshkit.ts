import type { MeshChunk, ModelMesh, SceneTheme, ThemeId, Track, Vec3 } from '../types.ts';
import { TrackIndex } from '../track/query.ts';
import { THEMES, PALETTES } from './themes.ts';
import type { RGB } from './themes.ts';

/** Growing vertex-coloured triangle list. */
export class Geo {
  pos: number[] = []; col: number[] = []; idx: number[] = [];
  get tris() { return this.idx.length / 3; }
  v(x: number, y: number, z: number, r: number, g: number, b: number, a = 255): number {
    const n = this.pos.length / 3; this.pos.push(x, y, z);
    this.col.push(r > 255 ? 255 : r, g > 255 ? 255 : g, b > 255 ? 255 : b, a); return n;
  }
  quad(a: number, b: number, c: number, d: number) { this.idx.push(a, b, c, a, c, d); }
  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
  chunk(translucent = false, far = Infinity): MeshChunk {
    const p = this.pos, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < lo[k]) lo[k] = p[i]; if (p[i] > hi[k]) hi[k] = p[i]; }
    const cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2, cz = (lo[2] + hi[2]) / 2; let rad = 0;
    for (let i = 0; i < p.length; i += 3) rad = Math.max(rad, (p[i] - cx) ** 2 + (p[i + 1] - cy) ** 2 + (p[i + 2] - cz) ** 2);
    return { pos: Float32Array.from(p), col: Uint8Array.from(this.col), idx: Uint32Array.from(this.idx), cx, cy, cz, rad: Math.sqrt(rad), translucent, far };
  }
  model(): ModelMesh {
    let rad = 0; const p = this.pos; for (let i = 0; i < p.length; i += 3) rad = Math.max(rad, Math.hypot(p[i], p[i + 1], p[i + 2]));
    return { pos: Float32Array.from(p), col: Uint8Array.from(this.col), idx: Uint32Array.from(this.idx), rad };
  }
}

export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const dim = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
/** Small deterministic generator (mulberry32). */
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Primitives with baked light, drawn through a movable frame. `glow` draws unlit. */
export class Kit {
  g = new Geo(); o: Vec3 = [0, 0, 0]; X: Vec3 = [1, 0, 0]; Y: Vec3 = [0, 1, 0]; Z: Vec3 = [0, 0, 1];
  glow = false; alpha = 255; /** 0..1: flattens the light, for clouds and walls */ soft = 0; /** brightness of the lowest vertices of a primitive */ foot = 0.82;
  readonly t: SceneTheme; private s: Vec3; private k: Vec3;
  constructor(theme: ThemeId) { this.t = THEMES[theme]; this.s = PALETTES[theme].sunTint; this.k = PALETTES[theme].skyTint; }
  at(x: number, y: number, z: number, yaw = 0): this { const c = Math.cos(yaw), s = Math.sin(yaw); this.o = [x, y, z]; this.X = [c, 0, -s]; this.Y = [0, 1, 0]; this.Z = [s, 0, c]; return this; }
  frame(o: Vec3, X: Vec3, Y: Vec3, Z: Vec3): this { this.o = o; this.X = X; this.Y = Y; this.Z = Z; return this; }
  /** World-space vertex with a world-space normal; m = extra brightness, sh = 0 fully shadowed .. 1 lit. */
  w(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: RGB, m = 1, sh = 1): number {
    if (this.glow) return this.g.v(x, y, z, c[0] * m, c[1] * m, c[2] * m, this.alpha);
    const t = this.t, d = Math.max(0, (nx * t.sun[0] + ny * t.sun[1] + nz * t.sun[2] + 0.4) / 1.4) * (1 - t.ambient) * 1.15 * sh * m, a = t.ambient * (0.9 + 0.12 * ny) * m, f = 1 - this.soft, u = this.soft;
    return this.g.v(x, y, z, c[0] * (u + f * (a * this.k[0] + d * this.s[0])), c[1] * (u + f * (a * this.k[1] + d * this.s[1])), c[2] * (u + f * (a * this.k[2] + d * this.s[2])), this.alpha);
  }
  /** Local-space vertex and normal. */
  l(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: RGB, m = 1): number {
    const { o, X, Y, Z } = this;
    return this.w(o[0] + X[0] * x + Y[0] * y + Z[0] * z, o[1] + X[1] * x + Y[1] * y + Z[1] * z, o[2] + X[2] * x + Y[2] * y + Z[2] * z,
      X[0] * nx + Y[0] * ny + Z[0] * nz, X[1] * nx + Y[1] * ny + Z[1] * nz, X[2] * nx + Y[2] * ny + Z[2] * nz, c, m);
  }
  /** Flat polygon (fan), corners in order, local space. */
  poly(p: Vec3[], c: RGB, m = 1, m2 = m): this {
    const a = p[0], b = p[1], d = p[2]; const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const i0 = this.l(a[0], a[1], a[2], nx, ny, nz, c, m); for (let i = 1; i < p.length; i++) this.l(p[i][0], p[i][1], p[i][2], nx, ny, nz, c, i < p.length / 2 ? m : m2);
    for (let i = 2; i < p.length; i++) this.g.tri(i0, i0 + i - 1, i0 + i); return this;
  }
  /** Axis box in the local frame. skip: string of faces to leave out from 'x X y Y z Z' (capital = +). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: RGB, skip = 'y', top: RGB = c): this {
    const f = this.foot, q = (k: string, a: Vec3, b: Vec3, d: Vec3, e: Vec3, col: RGB, m: number, m2: number) => { if (!skip.includes(k)) this.poly([a, b, d, e], col, m, m2); };
    q('Y', [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], top, 1, 1); q('y', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c, f, f);
    q('Z', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c, f, 1); q('z', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c, f, 1);
    q('X', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c, f, 1); q('x', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c, f, 1);
    return this;
  }
  /** Turned shape around local Y: rings of [radius, y]; smooth around, flat between rings when hard. colours per band. */
  lathe(rings: [number, number][], n: number, cols: RGB | RGB[], cap = true, hard = true, cx = 0, cz = 0, turn = 0): this {
    const C = (i: number) => (typeof cols[0] === 'number' ? (cols as RGB) : (cols as RGB[])[i % cols.length]), last = rings.length - 1, y0 = rings[0][1], yS = Math.max(1e-6, rings[last][1] - y0);
    const nrm = (i: number): [number, number] => { const a = rings[Math.max(0, i)], b = rings[Math.min(last, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; };
    let prev = -1;
    for (let i = 0; i < last; i++) {
      const rows: number[] = [];
      for (let e = 0; e < 2; e++) {
        if (e === 0 && !hard && prev >= 0) { rows.push(prev); continue; }
        const [r, y] = rings[i + e]; let [nr, ny] = nrm(i); if (!hard) { const o = nrm(e ? Math.min(last - 1, i + 1) : Math.max(0, i - 1)); nr = (nr + o[0]) / 2; ny = (ny + o[1]) / 2; }
        const m = this.foot + (1 - this.foot) * Math.min(1, (y - y0) / yS * 1.6); let first = -1;
        for (let k = 0; k < n; k++) { const a = turn + (k / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), id = this.l(cx + r * ca, y, cz + r * sa, nr * ca, ny, nr * sa, C(i), m); if (k === 0) first = id; }
        rows.push(first);
      }
      for (let k = 0; k < n; k++) { const j = (k + 1) % n; if (rings[i][0] < 1e-6) this.g.tri(rows[0], rows[1] + k, rows[1] + j); else if (rings[i + 1][0] < 1e-6) this.g.tri(rows[0] + k, rows[1], rows[0] + j); else this.g.quad(rows[0] + k, rows[1] + k, rows[1] + j, rows[0] + j); }
      prev = typeof cols[0] === 'number' ? rows[1] : -1;
    }
    if (cap && rings[last][0] > 1e-3) { const [r, y] = rings[last]; let i0 = -1; for (let k = 0; k < n; k++) { const a = turn + (k / n) * Math.PI * 2, id = this.l(cx + r * Math.cos(a), y, cz + r * Math.sin(a), 0, 1, 0, C(last)); if (!k) i0 = id; } for (let k = 2; k < n; k++) this.g.tri(i0, i0 + k, i0 + k - 1); }
    return this;
  }
  ball(cx: number, cy: number, cz: number, r: number, n: number, rows: number, c: RGB | RGB[], sy = 1, from = 0): this {
    const rings: [number, number][] = []; for (let i = 0; i <= rows; i++) { const a = -Math.PI / 2 + Math.PI * (from + ((1 - from) * i) / rows); rings.push([i === rows || (i === 0 && !from) ? 0 : Math.cos(a) * r, cy + Math.sin(a) * r * sy]); }
    return this.lathe(rings, n, c, false, false, cx, cz);
  }
}

/** Ray queries against the ribbons, each segment taken as a flat strip. For shadows, supports and hints. */
export class Rays {
  readonly ix: TrackIndex; private t: Track; hitRibbon = -1; hitI = 0;
  constructor(track: Track) { this.t = track; this.ix = new TrackIndex(track); }
  private cell(c: Int32Array, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, t0: number, t1: number, grow: number): number {
    let best = -1;
    for (let k = 0; k < c.length; k++) {
      const g = c[k], r = this.t.ribbons[this.ix.segRibbon[g]], i = this.ix.segI[g], a = 3 * i, U = r.U, den = dx * U[a] + dy * U[a + 1] + dz * U[a + 2];
      if (Math.abs(den) < 1e-4) continue;
      const R = r.R[i], aL = r.aL[i], aR = r.aR[i], up = Math.min(R, R * (1 - Math.cos(Math.max(aL, aR)))) * 0.4;
      const px = r.P[a] + U[a] * up - ox, py = r.P[a + 1] + U[a + 1] * up - oy, pz = r.P[a + 2] + U[a + 2] * up - oz, t = (px * U[a] + py * U[a + 1] + pz * U[a + 2]) / den;
      if (t < t0 || t > t1 || (best >= 0 && t > best)) continue;
      const hx = dx * t - px, hy = dy * t - py, hz = dz * t - pz, f = hx * r.T[a] + hy * r.T[a + 1] + hz * r.T[a + 2], ds = r.S[i + 1] - r.S[i];
      if (f < -0.05 - grow || f > ds + 0.05 + grow) continue;
      const n = hx * r.N[a] + hy * r.N[a + 1] + hz * r.N[a + 2], H = Math.PI / 2;
      if (n < -R * Math.sin(Math.min(aL, H)) - 0.3 - grow || n > R * Math.sin(Math.min(aR, H)) + 0.3 + grow) continue;
      best = t; this.hitRibbon = r.id; this.hitI = i;
    }
    return best;
  }
  /** Distance along a unit ray to the first ribbon between t0 and t1, or -1. */
  cast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, t0: number, t1: number, grow = 0): number {
    const h = Math.hypot(dx, dz); if (dy > 0) t1 = Math.min(t1, (this.t.max[1] + 8 - oy) / dy); if (dy < 0) t1 = Math.min(t1, (this.t.min[1] - 2 - oy) / dy);
    if (t1 <= t0) return -1;
    if (h < 1e-3) return this.cell(this.ix.column(ox, oz), ox, oy, oz, dx, dy, dz, t0, t1, grow);
    const st = 3 / h; let seen: Int32Array | null = null;
    for (let t = t0; t < t1 + st; t += st) { const c = this.ix.column(ox + dx * t, oz + dz * t); if (c === seen) continue; seen = c; const b = c.length ? this.cell(c, ox, oy, oz, dx, dy, dz, t0, t1, grow) : -1; if (b >= 0) return b; }
    return -1;
  }
}
const raysCache = new WeakMap<Track, Rays>();
export const raysFor = (t: Track) => { let r = raysCache.get(t); if (!r) raysCache.set(t, (r = new Rays(t))); return r; };

/** Break a scattered mesh into compact chunks by position (triangles never share vertices across pieces here). */
export function splitChunks(kit: Kit, out: MeshChunk[], cell = 40, far = Infinity, translucent = false) {
  const g = kit.g, by = new Map<string, { g: Geo; m: Map<number, number> }>(); kit.g = new Geo();
  for (let t = 0; t < g.idx.length; t += 3) { const a = g.idx[t] * 3, key = Math.floor(g.pos[a] / cell) + ',' + Math.floor(g.pos[a + 1] / cell) + ',' + Math.floor(g.pos[a + 2] / cell); let b = by.get(key); if (!b) by.set(key, (b = { g: new Geo(), m: new Map() }));
    for (let k = 0; k < 3; k++) { const v = g.idx[t + k]; let id = b.m.get(v); if (id === undefined) { b.m.set(v, (id = b.g.v(g.pos[3 * v], g.pos[3 * v + 1], g.pos[3 * v + 2], g.col[4 * v], g.col[4 * v + 1], g.col[4 * v + 2], g.col[4 * v + 3]))); } b.g.idx.push(id); } }
  for (const b of by.values()) out.push(b.g.chunk(translucent, far));
}

