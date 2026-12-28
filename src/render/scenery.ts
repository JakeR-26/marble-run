import type { MeshChunk, ThemeId, Track, Vec3 } from '../types.ts';
import { Geo, Kit, dim, hash, mix, rng } from './meshkit.ts';
import { splitChunks } from './meshkit.ts';
import type { RGB } from './themes.ts';
import { dimmed } from './liveries.ts';
import * as snow from './worlds/snow.ts';
import * as beach from './worlds/beach.ts';
import * as castle from './worlds/castle.ts';
import * as space from './worlds/space.ts';
import * as jungle from './worlds/jungle.ts';
import { bar, makeLand, paintLand } from './worlds/land.ts';
import type { Land } from './worlds/land.ts';

const TAU = Math.PI * 2, clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x), smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// function declarations, so that the files in worlds/ can use them while the modules load in a circle
export function hex(s: string): RGB { return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; }
export function hexes(s: string): RGB[] { return s.split(' ').map(hex); }
const WHITE: RGB = [255, 253, 246];

/** Worlds that live in a file of their own: ground(track) gives the ground height (or -Infinity for none), build() the scenery. */
const WORLDS = { snow, beach, castle, space, jungle };

/** ---- ground ---- */
interface Volcano { x0: number; z0: number; n: number; m: number; c: number; h: Float32Array; cx: number; cz: number; top: number; sea: number; crater: number }
const volcanoes = new WeakMap<Track, Volcano>();
/** A cone in the middle of the track, pressed down wherever a ribbon needs the room, so the run hugs the mountain. */
function volcano(t: Track): Volcano {
  let v = volcanoes.get(t); if (v) return v;
  const pad = 70, c = Math.max(12, Math.sqrt(((t.max[0] - t.min[0] + 2 * 70) * (t.max[2] - t.min[2] + 2 * 70)) / 2300)), x0 = t.min[0] - pad, z0 = t.min[2] - pad, n = Math.ceil((t.max[0] - t.min[0] + 2 * pad) / c) + 1, m = Math.ceil((t.max[2] - t.min[2] + 2 * pad) / c) + 1, h = new Float32Array(n * m), sea = t.min[1] - 16;
  const cap = new Float32Array(n * m).fill(1e9), core = c * 1.45 + 2, reach = Math.ceil((core + 40) / c), run: number[] = [];
  for (const r of t.ribbons) for (let i = 0; i < r.n; i += 4) {
    if (i % 24 === 0) run.push(r.P[3 * i], r.P[3 * i + 1], r.P[3 * i + 2]);
    const hw = Math.max(r.R[i] * Math.sin(Math.min(1.57, r.aL[i])), r.R[i] * Math.sin(Math.min(1.57, r.aR[i]))), px = r.P[3 * i], py = r.P[3 * i + 1] - 7 - Math.abs(r.N[3 * i + 1]) * hw, pz = r.P[3 * i + 2], gx = Math.round((px - x0) / c), gz = Math.round((pz - z0) / c);
    for (let a = Math.max(0, gx - reach); a <= Math.min(n - 1, gx + reach); a++) for (let b = Math.max(0, gz - reach); b <= Math.min(m - 1, gz + reach); b++) { const d = Math.hypot(x0 + a * c - px, z0 + b * c - pz), y = py + Math.max(0, d - core - hw * 0.6) * 1.1; if (y < cap[a * m + b]) cap[a * m + b] = y; }
  }
  // the summit goes where there is most room above
  let best = -1e9, cx = (t.min[0] + t.max[0]) / 2, cz = (t.min[2] + t.max[2]) / 2; const mx = cx, mz = cz;
  for (let a = 6; a < n - 6; a++) for (let b = 6; b < m - 6; b++) { let q = 1e9; for (const [i, j] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) q = Math.min(q, cap[(a + i) * m + b + j]); const x = x0 + a * c, z = z0 + b * c, s = Math.min(q, t.max[1] + 30) - 0.7 * Math.hypot(x - mx, z - mz); if (s > best) { best = s; cx = x; cz = z; } }
  const top = Math.max(sea + 70, Math.min(t.max[1] + 26, best + 60)), hx = (t.max[0] - t.min[0]) / 2 + pad, hz = (t.max[2] - t.min[2]) / 2 + pad, crater = 20;
  for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) {
    const x = x0 + a * c, z = z0 + b * c, r = Math.hypot(x - cx, z - cz), an = Math.atan2(z - cz, x - cx), e = Math.hypot((x - mx) / hx, (z - mz) / hz) + 0.05 * Math.sin(an * 5) + 0.03 * Math.sin(an * 9 + 1);
    let y = sea + (top - sea) * (0.45 * Math.exp(-Math.max(0, r - crater) / 45) + 0.55 * Math.max(0, 1 - Math.max(0, r - crater) / 330) ** 2.2) + 9 * Math.sin(x * 0.043 + 1) * Math.sin(z * 0.039) + 7; if (r < crater - 4) y = top - 14;
    // shoulders of rock come up to meet the run wherever it leaves the cone
    let k = 0, g = 0, q = 1e9; for (let i = 0; i < run.length; i += 3) { const u = (run[i] - x) ** 2 + (run[i + 2] - z) ** 2, w = 1 / ((u + 400) * (u + 400)); k += w; g += w * run[i + 1]; if (u < q) q = u; } if (r > crater + 14) y = Math.max(y, g / k - 13 + 6 * Math.sin(x * 0.06) * Math.cos(z * 0.05) - Math.max(0, Math.sqrt(q) - 26) * 0.75);
    y = Math.min(y, cap[a * m + b]); h[a * m + b] = sea - 5 + (y - sea + 5) * smooth((1.0 - e) / 0.22);
  }
  v = { x0, z0, n, m, c, h, cx, cz, top, sea, crater }; volcanoes.set(t, v); return v;
}
const candyLands = new WeakMap<Track, Land>();
/** Icing hills that come down with the run and rise around it. */
function candyLand(t: Track): Land { let l = candyLands.get(t); if (!l) candyLands.set(t, (l = makeLand(t, { drop: 8, steep: 0.6, pad: 60, out: 190, y: (mean, x, z, d) => mean - 5 + 6 * Math.sin(x * 0.05) * Math.cos(z * 0.043) + smooth((d - 20) / 170) * (40 + 32 * Math.sin(x * 0.021 + 2) * Math.sin(z * 0.017 + 0.5)) }))); return l; }
export const boxDist = (t: Track, x: number, z: number) => Math.hypot(Math.max(0, t.min[0] - x, x - t.max[0]), Math.max(0, t.min[2] - z, z - t.max[2]));
/** Ground height under a point; -Infinity where the world has no ground. */
export function groundHeight(track: Track, theme: ThemeId): (x: number, z: number) => number {
  const y0 = track.min[1] - 14;
  if (theme === 'sky') return () => -Infinity;
  if (theme in WORLDS) return WORLDS[theme as keyof typeof WORLDS].ground(track);
  if (theme === 'candy') return candyLand(track).at;
  if (theme === 'volcano') { const v = volcano(track); return (x, z) => { const a = clamp((x - v.x0) / v.c, 0, v.n - 1.001), b = clamp((z - v.z0) / v.c, 0, v.m - 1.001), i = a | 0, j = b | 0, f = a - i, g = b - j, k = i * v.m + j; return (v.h[k] * (1 - g) + v.h[k + 1] * g) * (1 - f) + (v.h[k + v.m] * (1 - g) + v.h[k + v.m + 1] * g) * f; }; }
  return () => y0;
}

/** ---- finding room ---- */
export class Space {
  readonly p: number[] = []; readonly used: number[] = []; readonly t: Track; readonly rnd: () => number;
  constructor(t: Track, rnd: () => number) { this.t = t; this.rnd = rnd; for (const r of t.ribbons) for (let i = 0; i < r.n; i += 3) this.p.push(r.P[3 * i], r.P[3 * i + 1], r.P[3 * i + 2], Math.max(Math.min(r.aL[i] * r.R[i], r.R[i] * 1.1), Math.min(r.aR[i] * r.R[i], r.R[i] * 1.1)), r.N[3 * i], r.N[3 * i + 2]); }
  /** Sixteen samples at a time: middle x, z, reach, lowest and highest y, first index. Keeps free() cheap on long courses. */
  private readonly runs: number[] = [];
  private group() { const p = this.p; for (let i = 0; i < p.length; i += 96) { const e = Math.min(p.length, i + 96); let cx = 0, cz = 0, lo = 1e9, hi = -1e9, r = 0; for (let j = i; j < e; j += 6) { cx += p[j]; cz += p[j + 2]; lo = Math.min(lo, p[j + 1]); hi = Math.max(hi, p[j + 1]); } const n = (e - i) / 6; cx /= n; cz /= n; for (let j = i; j < e; j += 6) r = Math.max(r, Math.hypot(p[j] - cx, p[j + 2] - cz) + p[j + 3]); this.runs.push(cx, cz, r, lo, hi, i); } }
  /** Is an upright cylinder clear of every ribbon (and the camera's room around it) and of earlier props? */
  free(x: number, z: number, rad: number, y0: number, y1: number, margin = 7): boolean {
    const p = this.p; if (!this.runs.length) this.group();
    for (let g = 0, b = this.runs; g < b.length; g += 6) {
      const D = rad + margin + b[g + 2], gx = b[g] - x, gz = b[g + 1] - z; if (gx * gx + gz * gz > D * D || b[g + 4] <= y0 - 9 || b[g + 3] >= y1 + 5) continue;
      for (let i = b[g + 5], e = Math.min(p.length, i + 96); i < e; i += 6) { const d = rad + p[i + 3] + margin, dx = p[i] - x, dz = p[i + 2] - z; if (dx * dx + dz * dz < d * d && p[i + 1] > y0 - 9 && p[i + 1] < y1 + 5) return false; }
    }
    const u = this.used; for (let i = 0; i < u.length; i += 5) { const d = rad + u[i + 2] + 1; if ((u[i] - x) ** 2 + (u[i + 1] - z) ** 2 < d * d && y0 < u[i + 4] && y1 > u[i + 3]) return false; }
    return true;
  }
  take(x: number, z: number, rad: number, y0: number, y1: number) { this.used.push(x, z, rad, y0, y1); }
  /** Props beside the run, spread evenly along it. span(y) gives the prop's vertical extent from the height of the ribbon there. */
  along(count: number, rad: number, dist: number, span: (x: number, z: number, y: number) => [number, number], put: (x: number, z: number, y0: number, y1: number, k: number, yaw: number) => void, margin = 7) {
    const m = this.p.length / 6, off = this.rnd();
    for (let k = 0; k < count; k++) for (let a = 0; a < 14; a++) {
      const i = 6 * Math.floor((((k + off + (this.rnd() - 0.5) * 0.9) / count) % 1 + 1) % 1 * (m - 1)), s = this.rnd() < 0.5 ? -1 : 1, d = s * (this.p[i + 3] + rad + margin + 0.5 + this.rnd() * dist * (0.4 + a / 9)), x = this.p[i] + this.p[i + 4] * d, z = this.p[i + 2] + this.p[i + 5] * d, [y0, y1] = span(x, z, this.p[i + 1]);
      if (y1 - y0 < 2 || !this.free(x, z, rad, y0, y1, margin)) continue; this.take(x, z, rad, y0, y1); put(x, z, y0, y1, k, Math.atan2(this.p[i] - x, this.p[i + 2] - z)); break;
    }
  }
  /** Metres of ribbon in the whole course: scale prop counts with it. */
  get metres() { return this.p.length / 2; }
  /** n props on a course of 1500 m, more on longer ones (a little less than in proportion). */
  per(n: number) { return Math.max(1, Math.round((n * Math.min(this.metres, 400 + this.metres * 0.72)) / 1500)); }
  /** Big things straight ahead of the riders, d0..d1 metres off, spread evenly along the run; the first one faces the start. y is about eye level there. */
  ahead(count: number, rad: number, d0: number, d1: number, span: (x: number, z: number, y: number) => [number, number], put: (x: number, z: number, y0: number, y1: number, k: number, yaw: number) => void, margin = 12) {
    const m = this.p.length / 6; let done = 0;
    for (let k = 0; k < count; k++) for (let a = 0; a < 26; a++) {
      const u = k === 0 ? 0.004 + a * 0.002 : (k + 0.1 + a * 0.03) / count, i = 6 * Math.min(m - 1, Math.floor(u * (m - 1))), nx = this.p[i + 4], nz = this.p[i + 5], l = Math.hypot(nx, nz); if (l < 0.6) continue;
      const d = d0 + (d1 - d0) * this.rnd(), w = (this.rnd() - 0.5) * 0.9 * d, x = this.p[i] + (nz * d + nx * w) / l, z = this.p[i + 2] + (-nx * d + nz * w) / l, [y0, y1] = span(x, z, this.p[i + 1] - 0.13 * d);
      if (y1 - y0 < 2 || !this.free(x, z, rad, y0, y1, margin)) continue; this.take(x, z, rad, y0, y1); put(x, z, y0, y1, k, Math.atan2(this.p[i] - x, this.p[i + 2] - z)); done++; break;
    }
    return done;
  }
  /** Props anywhere in the bounds grown by pad. */
  spread(count: number, rad: number, pad: number, span: (x: number, z: number) => [number, number], put: (x: number, z: number, y0: number, y1: number, k: number) => void, margin = 7) {
    const t = this.t; for (let k = 0; k < count; k++) for (let a = 0; a < 12; a++) { const x = t.min[0] - pad + this.rnd() * (t.max[0] - t.min[0] + 2 * pad), z = t.min[2] - pad + this.rnd() * (t.max[2] - t.min[2] + 2 * pad), [y0, y1] = span(x, z); if (y1 < y0 || !this.free(x, z, rad, y0, y1, margin)) continue; this.take(x, z, rad, y0, y1); put(x, z, y0, y1, k); break; }
  }
}

/** ---- shared shapes ---- */
const FONT: Record<string, string> = { A: '757555', B: '656566', C: '744447', D: '655556', E: '746447', L: '444447', N: '577755', R: '656555', U: '555557', S: '743117', T: '722222', O: '755557', P: '757444', Z: '712447', G: '745557' };
const WIDE: Record<string, number[]> = { M: [17, 27, 31, 21, 17, 17], N: [17, 25, 29, 23, 19, 17], W: [17, 17, 21, 31, 27, 17] }; // 5 wide
/** 3x6 pixel letters standing in the local XY plane, readable from -Z when flip is false. */
export function text(k: Kit, s: string, x: number, y: number, z: number, px: number, c: RGB, flip = 1) {
  let w = -1; for (const ch of s) w += (WIDE[ch] ? 5 : 3) + 1; let at = 0;
  for (const ch of s) { const wide = WIDE[ch], n = wide ? 5 : 3, f = FONT[ch]; if (!wide && !f) continue; const X = (u: number) => x + flip * ((w / 2 - at - u) * px);
    for (let r = 0; r < 6; r++) { const bits = wide ? wide[r] : +f[r], on = (b: number) => bits & (1 << (n - 1 - b)), y1 = y + (6 - r) * px; for (let b = 0; b < n; b++) if (on(b)) { let e = b; while (e < n - 1 && on(e + 1)) e++; k.poly([[X(b), y1 - px, z], [X(b), y1, z], [X(e + 1), y1, z], [X(e + 1), y1 - px, z]], c); b = e; } }
    at += n + 1; }
}
export function puff(k: Kit, x: number, y: number, z: number, s: number, rnd: () => number, c: RGB, n = 4) { k.at(x, y, z, rnd() * 6); k.foot = 0.9; k.soft = 0.6; for (let i = 0; i < n; i++) { const a = i - (n - 1) / 2; k.ball(a * s * 0.72, (rnd() - 0.3) * s * 0.25, (rnd() - 0.5) * s * 0.7, s * (0.95 - Math.abs(a) * 0.22 + rnd() * 0.15), 7, 3, c, 0.68); } k.foot = 0.82; k.soft = 0; }
/** Coloured tiles over a rectangle, one flat colour each; keeps fog smooth across big planes. */
export function tiles(k: Kit, x0: number, z0: number, x1: number, z1: number, sx: number, sz: number, y: (x: number, z: number) => number, col: (i: number, j: number, x: number, z: number) => RGB) {
  const nx = Math.max(1, Math.round((x1 - x0) / sx)), nz = Math.max(1, Math.round((z1 - z0) / sz)); k.at(0, 0, 0);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + ((x1 - x0) * i) / nx, b = x0 + ((x1 - x0) * (i + 1)) / nx, c = z0 + ((z1 - z0) * j) / nz, d = z0 + ((z1 - z0) * (j + 1)) / nz; k.poly([[a, y(a, c), c], [a, y(a, d), d], [b, y(b, d), d], [b, y(b, c), c]], col(i, j, (a + b) / 2, (c + d) / 2)); }
}

/** ---- playroom ---- */
const oakC: RGB = [185, 118, 60];
/** Sitting bear, 110 m tall at scale 1, facing +Z of the current frame. */
function teddy(k: Kit, s: number, n: number) {
  const f = hex('b9733a'), g = hex('f0cf9c'), K = hex('2f2320'), red = hex('e9483f'), m = Math.round(n * 0.6), B = (x: number, y: number, z: number, r: number, a: number, b: number, c: RGB, sy = 1) => k.ball(x * s, y * s, z * s, r * s, a, b, c, sy); k.foot = 0.75;
  B(0, 36, 0, 34, n, m, f, 1.1); B(0, 34, 9, 27, n - 2, m, g, 1.1); B(0, 86, 3, 25, n, m, f, 0.92); for (const e of [-1, 1]) { B(e * 19, 106, 2, 9.5, n - 4, m - 2, f); B(e * 19, 106, 5, 6.8, n - 5, m - 3, g); B(e * 24, 12, 30, 14, n - 3, m - 2, f); B(e * 24, 12, 38, 10, n - 4, m - 3, g); B(e * 34, 46, 14, 12, n - 4, m - 2, f, 1.35); B(e * 9.5, 91, 25.5, 3, 5, 3, K); }
  B(0, 80, 24, 10.5, n - 3, m - 2, g, 0.8); B(0, 84, 33.5, 3.6, 6, 3, K, 0.75); for (const e of [-1, 1]) k.poly([[0, 63 * s, 31 * s], [e * 15 * s, 70 * s, 31 * s], [e * 15 * s, 56 * s, 31 * s]], red, 1.1); B(0, 63, 31, 4, 6, 3, hex('b92f2a')); k.foot = 0.82;
}
/** A toy about 25 m tall standing at the frame's origin. */
function toy(k: Kit, i: number, col: RGB[]) {
  const K = hex('3a3f55'); if (i % 5 === 0) teddy(k, 0.25, 8);
  else if (i % 5 === 1) { const y = hex('ffcf2e'); k.ball(0, 7, 0, 9, 11, 6, y, 0.78); k.ball(0, 17.5, 4, 5.6, 9, 6, y); k.lathe([[2.2, 0], [0, 6]], 5, hex('ff8a1f'), false, true, 0, -7); const o = k.o; k.frame([o[0] + k.Z[0] * 9 , o[1] + 16.5, o[2] + k.Z[2] * 9], k.X, k.Z, [0, -1, 0]); k.lathe([[2.6, -1], [2.1, 1.5], [0, 3.4]], 6, hex('ff8a1f'), false); k.frame(o, k.X, [0, 1, 0], k.Y); for (const e of [-1, 1]) k.ball(e * 2.6, 19.2, 8.4, 0.95, 5, 3, K); } // rubber duck
  else if (i % 5 === 2) { k.lathe([[10, 0], [10, 2], [9, 2], [9, 12], [10, 12], [10, 14]], 14, [WHITE, col[1], col[0], col[1], WHITE], true); for (const e of [-1, 1]) { bar(k, [e * 7, 14.6, -4], [e * -2, 17.5, 9], 0.5, oakC, 4); k.ball(e * -2, 17.5, 9, 1.3, 6, 3, WHITE); } } // drum
  else if (i % 5 === 3) { const c = hex('8fa6b8'); k.box(-5, 7, -3.6, 5, 17, 3.6, c, ''); k.box(-3.8, 18, -3, 3.8, 24.5, 3, col[1], ''); k.lathe([[0.4, 24.5], [0.4, 28]], 4, K, true); k.ball(0, 28.6, 0, 1.1, 6, 3, col[0]); for (const e of [-1, 1]) { k.box(e * 2.6 - 1.7, 0, -2.4, e * 2.6 + 1.7, 7, 3.4, K, 'yY'); k.box(e * 6.4 - 1.2, 8, -1.4, e * 6.4 + 1.2, 16.5, 1.4, col[2], ''); k.ball(e * 1.8, 21.8, 3, 1.1, 6, 3, WHITE); } k.box(-3, 10.5, 3.6, 3, 14.5, 4.2, col[3], 'z', col[3]); k.box(-2, 18.8, 3, 2, 19.8, 3.4, K, 'z'); } // robot
  else { for (let q = 0; q < 5; q++) { const r = 11 - q * 1.7; k.lathe([[r * 0.8, q * 4.4], [r, q * 4.4 + 1.4], [r, q * 4.4 + 3], [r * 0.8, q * 4.4 + 4.4]], 12, col[q], false); } k.ball(0, 24.6, 0, 3.4, 8, 5, col[5]); } // stacking rings
}
/** Tin biplane on a string. */
function plane(k: Kit, x: number, y: number, z: number, s: number, yaw: number, c: RGB, d: RGB) {
  k.at(x, y, z, yaw); const b = (...v: number[]) => v.map((q) => q * s) as [number, number, number, number, number, number], K = hex('3a3f55'); k.box(...b(-1.2, -1.2, -6, 1.2, 1.2, 5), c, ''); k.box(...b(-8, -1.1, 0.4, 8, -0.7, 3.4), d, ''); k.box(...b(-8, 2.6, 0.8, 8, 3, 3.8), d, ''); for (const e of [-1, 1]) { k.box(...b(e * 5.6 - 0.15, -0.8, 1.8, e * 5.6 + 0.15, 2.7, 2.2), WHITE, 'yY'); k.ball(e * 1.7 * s, -2.2 * s, 2.4 * s, 0.8 * s, 6, 3, K); }
  k.box(...b(-3, 0.4, -6.6, 3, 0.8, -4.6), d, ''); k.box(...b(-0.2, 0.6, -6.8, 0.2, 3.2, -4.8), d, ''); k.ball(0, 1.6 * s, -0.8 * s, 0.9 * s, 6, 3, hex('f0cf9c')); k.ball(0, 0, 5.3 * s, 0.7 * s, 6, 3, WHITE); k.poly([[-0.4 * s, -3 * s, 5.7 * s], [0.4 * s, -3 * s, 5.7 * s], [0.4 * s, 3 * s, 5.7 * s], [-0.4 * s, 3 * s, 5.7 * s]], hex('8a5229')); bar(k, [0, 3 * s, 1.6 * s], [0, 60, 1.6 * s], 0.07, WHITE, 3);
}
function toybox(t: Track, k: Kit, sp: Space, out: MeshChunk[]) {
  const rnd = sp.rnd, y0 = t.min[1] - 14, X0 = t.min[0] - 85, X1 = t.max[0] + 85, Z0 = t.min[2] - 95, Z1 = t.max[2] + 95, top = t.max[1] + 75, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, H = top - y0;
  const col = hexes('e9483f ffc52e 2f97e3 43b85c ff9d1c 9b5de5 fff1cf'), wood = hexes('d99a5b cf8d4e e0a566 c98548');
  tiles(k, X0, Z0, X1, Z1, 20, 62, () => y0, (i, j) => wood[(i * 7 + j * 5 + ((i * j) % 3)) % 4]);
  { // rug: rings of colour under the run
    const R = Math.min(X1 - X0, Z1 - Z0) * 0.4, rc = hexes('fff1cf 2a9d8f fff1cf f4a261 e76f51'); k.at(cx, y0 + 0.5, cz);
    for (let r = 0; r < 5; r++) { const a = R * (1 - r * 0.2), b = r === 4 ? 0 : R * (0.8 - r * 0.2), f = k.g.pos.length / 3; for (let i = 0; i < 24; i++) { const c = Math.cos((i / 24) * TAU), s = Math.sin((i / 24) * TAU); k.l(c * a, 0, s * a, 0, 1, 0, rc[r]); k.l(c * b, 0, s * b, 0, 1, 0, rc[r]); } for (let i = 0; i < 24; i++) { const j = (i + 1) % 24; k.g.quad(f + 2 * i, f + 2 * j, f + 2 * j + 1, f + 2 * i + 1); } }
  }
  const paper = hexes('f7d9a0 f3cf8f'), skirt = hex('fff6e4');
  // walls as local frames looking into the room: X runs along the wall, Z points inward
  const wall = (x: number, z: number, yaw: number, len: number, hole?: [number, number, number, number]) => { k.soft = 0.65; k.at(x, y0, z, yaw); const n = Math.round(len / 28), m = Math.max(3, Math.round(H / 55)); k.box(-len / 2, 0, 0, len / 2, 14, 2.5, skirt, 'yzxX');
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = -len / 2 + (len * i) / n, b = a + len / n, c = (H * j) / m, d = c + H / m; if (hole && a >= hole[0] - 1 && b <= hole[2] + 1 && c >= hole[1] - 1 && d <= hole[3] + 1) continue; k.poly([[a, c, 0], [b, c, 0], [b, d, 0], [a, d, 0]], paper[i & 1], 1, 1); } k.soft = 0; };
  const LZ = Z1 - Z0, LX = X1 - X0;
  wall(X0, cz, Math.PI / 2, LZ); wall(cx, Z1, Math.PI, LX); wall(cx, Z0, 0, LX);
  { // window wall
    const n = Math.round(LZ / 28), m = Math.max(3, Math.round(H / 55)), w0 = Math.floor(n * 0.28), w1 = Math.ceil(n * 0.72), a = -LZ / 2 + (LZ * w0) / n, b = -LZ / 2 + (LZ * w1) / n, c = H / m, d = (H * (m - 1)) / m;
    wall(X1, cz, -Math.PI / 2, LZ, [a, c, b, d]); k.glow = true; const nx = 6, ny = 5; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) k.poly([[a + ((b - a) * i) / nx, c + ((d - c) * j) / ny, -6], [a + ((b - a) * (i + 1)) / nx, c + ((d - c) * j) / ny, -6], [a + ((b - a) * (i + 1)) / nx, c + ((d - c) * (j + 1)) / ny, -6], [a + ((b - a) * i) / nx, c + ((d - c) * (j + 1)) / ny, -6]], j ? mix([206, 240, 255], [118, 200, 250], (j - 1) / (ny - 2)) : [136, 208, 110]); k.glow = false;
    for (let i = 0; i <= 3; i++) { const x = a + ((b - a) * i) / 3; k.box(x - 3, c, -5, x + 3, d, 1, WHITE, 'yY'); } for (const y of [c, (c + d) / 2, d]) k.box(a - 6, y - 3, -5, b + 6, y + 3, y === c ? 9 : 2, WHITE, '');
    for (const s of [0, 1]) for (let i = 0; i < 5; i++) { const x = s ? b + 2 + i * 8 : a - 42 + i * 8; k.lathe([[4.4, c - 22], [4.4, d + 14]], 6, i & 1 ? hex('e9483f') : hex('f2685c'), false, true, x, 5); } k.box(a - 54, d + 12, 2, b + 54, d + 17, 7, hex('b9763c'), '');
  }
  { // bookcase over the whole wall opposite the window
    k.at(X0, y0, cz, Math.PI / 2); const L = LZ * 0.94, S = 52, n = Math.max(2, Math.floor(H / S)), oak = hex('b9763c');
    for (let j = 0; j <= n; j++) for (let i = 0; i < 6; i++) k.box(-L / 2 + (L * i) / 6, j * S, 0, -L / 2 + (L * (i + 1)) / 6, j * S + 4, 34, oak, 'zxX'); for (let i = 0; i <= 3; i++) for (let j = 0; j < n; j++) k.box(-L / 2 + (L * i) / 3 - 2, j * S + 4, 0, -L / 2 + (L * i) / 3 + 2, (j + 1) * S, 34.5, oak, 'yYz');
    for (let j = 0; j < n; j++) for (let b = 0; b < 3; b++) { let x = -L / 2 + (L * b) / 3 + 4; const end = x + L / 3 - 8; while (x < end - 14) {
      if (rnd() < 0.12) { const r = 9 + rnd() * 4; if (x + 2 * r > end) break; k.ball(x + r, j * S + 4 + r, 18, r, 8, 4, [col[(rnd() * 6) | 0], WHITE]); x += 2 * r + 3; continue; }
      const w = 9 + rnd() * 9, h = 28 + rnd() * 15, c = col[(rnd() * 7) | 0], y = j * S + 4; k.box(x, y, 6, x + w, y + h, 27 + rnd() * 5, c, 'yz', WHITE); if (rnd() < 0.6) { const q = 32.3; k.poly([[x + 1, y + h * 0.66, q], [x + w - 1, y + h * 0.66, q], [x + w - 1, y + h * 0.82, q], [x + 1, y + h * 0.82, q]], c === col[1] ? col[0] : col[1], 1.1); } x += w + (rnd() < 0.2 ? 5 : 0.4); } }
  }
  // pictures on the end walls
  for (const s of [0, 1]) { k.at(cx, y0, s ? Z1 : Z0, s ? Math.PI : 0); for (let i = 0; i < 2; i++) { const x = (i - 0.5) * LX * 0.44, y = H * (0.42 + 0.2 * ((i + s) & 1)), w = 30, h = 24; k.box(x - w - 4, y - h - 4, 0, x + w + 4, y + h + 4, 3, col[(i * 2 + s) % 4], 'z'); k.poly([[x - w, y - h, 3.4], [x + w, y - h, 3.4], [x + w, y + h, 3.4], [x - w, y + h, 3.4]], i ^ s ? hex('bfe6ff') : WHITE);
    if (i ^ s) { k.poly([[x - w, y - h, 3.8], [x + w, y - h, 3.8], [x + w, y - h + 14, 3.8], [x, y - h + 21, 3.8], [x - w, y - h + 12, 3.8]], col[3]); const v: Vec3[] = []; for (let q = 0; q < 10; q++) v.push([x + 14 + Math.cos((q / 10) * TAU) * 7, y + 10 + Math.sin((q / 10) * TAU) * 7, 3.8]); k.poly(v, col[1], 1.2); k.box(x - 16, y - 12, 3.2, x - 2, y + 2, 4, col[0], 'z'); k.poly([[x - 19, y + 2, 4.2], [x + 1, y + 2, 4.2], [x - 9, y + 11, 4.2]], hex('8a5229')); }
    else for (let q = 0; q < 3; q++) { const v: Vec3[] = []; for (let u = 0; u < 9; u++) v.push([x + (q - 1) * 17 + Math.cos((u / 9) * TAU) * 7, y + (q % 2) * 8 - 3 + Math.sin((u / 9) * TAU) * 7, 3.8]); k.poly(v, col[q * 2], 1.1); } } }
  splitChunks(k, out, 90);
  // teddy, the landmark, in a corner of the room
  { let bx = X1 - 48, bz = Z0 + 52; for (const [x, z] of [[X1 - 48, Z0 + 52], [X1 - 48, Z1 - 52], [X0 + 85, Z1 - 52], [X0 + 85, Z0 + 52]]) if (sp.free(x, z, 42, y0, y0 + 110, 4)) { bx = x; bz = z; break; }
    k.at(bx, y0, bz, Math.atan2(cx - bx, cz - bz)); sp.take(bx, bz, 42, y0, y0 + 110); teddy(k, 1, 12); out.push(k.g.chunk()); k.g = new Geo(); }
  // tall stools with a favourite toy on top, right where the riders look; long legs, because the run starts near the ceiling
  sp.ahead(sp.per(3) + 1, 15, 55, 120, (_x, _z, y) => [y0, Math.max(y0 + 40, y + 24)], (x, z, a, b, i, yaw) => { const h = b - a - 32, n = Math.min(4, Math.max(1, Math.round(h / 70))); k.at(x, a, z, yaw); k.foot = 0.7;
    for (const u of [-1, 1]) for (const w of [-1, 1]) bar(k, [u * (11 + h * 0.012), 0, w * (11 + h * 0.012)], [u * 8, h, w * 8], 1.5, col[(i + 2) % 6], 4); for (let q = 1; q <= n; q++) { const v = h - q * 34; if (v > 6) for (const w of [-1, 1]) { bar(k, [-9.6, v, w * 9.4], [9.6, v, w * 9.4], 0.8, WHITE, 3); bar(k, [w * 9.4, v - 5, -9.6], [w * 9.4, v - 5, 9.6], 0.8, WHITE, 3); } } k.lathe([[12.5, h - 3], [14, h - 1.4], [14, h], [13, h + 0.6]], 14, [oakC, col[i % 6], oakC], true); k.foot = 0.82;
    k.at(x, a + h + 0.6, z, yaw); toy(k, i, col); splitChunks(k, out, 90); }, 6);
  // things that hang and float at the height of the run
  sp.along(sp.per(5), 9, 26, (_x, _z, y) => { const d = rnd() * 14; return [y - 3 + d, y + 8 + d]; }, (x, z, a, b, i) => { plane(k, x, (a + b) / 2, z, 1.25, rnd() * 6, col[(i * 2) % 6], col[(i * 2 + 1) % 6]); out.push(k.g.chunk(false, 260)); k.g = new Geo(); }, 5);
  sp.along(sp.per(6), 6, 20, (_x, _z, y) => { const d = rnd() * 12 - 4; return [y - 10 + d, y + 9 + d]; }, (x, z, a, _b, i) => { k.at(x, a, z, rnd() * 6); for (let q = 0; q < 3; q++) { const u = [0, -3.4, 3.2][q], v = 14 + [2.6, 0, 0.6][q], w = [0, 1.4, -1.2][q]; k.ball(u, v, w, 2.9, 8, 4, col[(i + q * 2) % 6], 1.18); bar(k, [0, 0, 0], [u, v - 3.3, w], 0.09, WHITE, 3); } k.box(-1, -1.6, -1, 1, 0.2, 1, col[(i + 1) % 6], ''); out.push(k.g.chunk(false, 240)); k.g = new Geo(); }, 3.5);
  // towers of alphabet blocks beside the run, as high as the run is there
  const L = 'ABCDEGLMNOPRSTUZ'; sp.along(sp.per(10), 10, 26, (_x, _z, y) => [y0, Math.min(top - 20, y + 2 + rnd() * 9)], (x, z, a, b, i, yaw) => { const S = 13; let y = a, n = 0; while (y < b - 2) { if (b - y > 150) { const s = S / 2 + 0.4, e = Math.floor((b - y - 130) / S) * S; k.at(x, y, z, yaw); k.box(-s, 0, -s, s, e, s, col[(i + 3) % 6], 'y'); y += e; continue; } const s = S / 2, c = col[(n * 3 + i) % 6]; k.at(x + (rnd() - 0.5) * 2, y, z + (rnd() - 0.5) * 2, yaw + (rnd() - 0.5) * 0.9); k.box(-s, 0, -s, s, S - 0.1, s, c, 'y'); if (b - y < 58) { const ch = L[(rnd() * L.length) | 0], w = mix(c, WHITE, 0.9); k.soft = 0.7; text(k, ch, 0, 2.6, s + 0.12, 1.3, w, -1); if (b - y < 30) text(k, ch, 0, 2.6, -s - 0.12, 1.3, w, 1); k.soft = 0; } y += S; n++; } out.push(k.g.chunk(false, 270)); k.g = new Geo(); }, 5);
  // crayons standing in the room, reaching up to the run
  sp.along(sp.per(9), 4, 30, (_x, _z, y) => [y0, Math.min(top - 20, y + 10)], (x, z, a, b, i) => { const c = col[(i * 5 + 2) % 6], h = b - a, d = dim(c, 0.72); k.at(x, a, z); k.lathe([[3.6, 0], [3.6, h - 26], [3.7, h - 26], [3.7, h - 23], [3.6, h - 23], [3.6, h - 12], [3.3, h - 12], [1.2, h - 1], [0, h]], 8, [c, d, d, d, c, d, c, c]); out.push(k.g.chunk()); k.g = new Geo(); }, 5);
  // litter on the floor
  sp.spread(9, 15, 50, () => [y0, y0 + 26], (x, z, a, _b, i) => { k.at(x, a + 1, z, rnd() * 6); if (i % 3 === 0) k.ball(0, 13, 0, 13, 12, 7, [col[0], WHITE, col[2], WHITE, col[1], WHITE, col[3]]); else if (i % 3 === 1) for (let b = 0; b < 4; b++) { k.at(x + rnd() * 3, a + 1 + b * 5, z, rnd() * 0.6 + i); k.box(-14, 0, -10, 14, 4.8, 10, col[(b + i) % 6], 'y'); } else { k.box(-12, 3, -7, 12, 12, 7, col[(i + 1) % 6]); k.box(-10, 12, -6, 2, 19, 6, col[1]); k.lathe([[2.2, 12], [2.2, 19], [3.2, 21]], 7, col[0], true, true, 7, 0); for (const u of [-8, 0, 8]) for (const s of [-7.4, 7.4]) { k.poly(Array.from({ length: 8 }, (_, q): Vec3 => [u + Math.cos((q / 8) * TAU * -Math.sign(s)) * 3.6, 3.6 + Math.sin((q / 8) * TAU * -Math.sign(s)) * 3.6, s]), hex('3a3f55')); } } out.push(k.g.chunk(false, 320)); k.g = new Geo(); }, 3);
}

/** ---- candy land ---- */
function lolly(k: Kit, x: number, z: number, a: number, b: number, r: number, yaw: number, c: RGB, d: RGB) {
  k.at(x, a, z, yaw); const h = b - a - r; k.lathe([[r * 0.09 + 0.3, 0], [r * 0.09 + 0.3, h - r * 0.8]], 6, WHITE, false);
  const n = 12, bands = 3, f = (z: number) => { for (let j = 0; j < bands; j++) { const v0 = k.g.pos.length / 3, r0 = (r * j) / bands, r1 = (r * (j + 1)) / bands, B = (q: number) => z * (1 - (q / r) ** 2 * 0.55); for (let i = 0; i <= n; i++) for (const q of [r0, r1]) { const t = (i / n) * TAU; k.l(Math.cos(t) * q, h + Math.sin(t) * q, B(q), Math.cos(t) * 0.5 * (q / r), Math.sin(t) * 0.5 * (q / r), Math.sign(z) * 0.85, j & 1 ? d : c, 1.05); } for (let i = 0; i < n; i++) j ? k.g.quad(v0 + 2 * i, v0 + 2 * i + 1, v0 + 2 * i + 3, v0 + 2 * i + 2) : k.g.tri(v0 + 2 * i, v0 + 2 * i + 1, v0 + 2 * i + 3); } }; f(r * 0.24); f(-r * 0.24);
  const v0 = k.g.pos.length / 3; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const t = (i / n) * TAU; k.l(Math.cos(t) * r, h + Math.sin(t) * r, s * r * 0.108, Math.cos(t), Math.sin(t), 0, c); } for (let i = 0; i < n; i++) k.g.quad(v0 + 2 * i, v0 + 2 * i + 1, v0 + 2 * i + 3, v0 + 2 * i + 2);
}
function candy(t: Track, k: Kit, sp: Space, out: MeshChunk[]) {
  const rnd = sp.rnd, G = groundHeight(t, 'candy'), c = hexes('ff6f9f 56cfb0 ffd447 a585e8 ff9d5c 6fc8f0'), icing = hexes('c4f3dc b4ecd0 d4f8e4 bdf0d8'), pink = hexes('ffc9dc ffbdd4');
  paintLand(candyLand(t), k, out, (_y, sl, x, z, i) => (Math.sin(x * 0.03 + 1.3 * Math.sin(z * 0.02)) > 0.45 || sl > 0.8 ? pink[i & 1] : icing[i & 3]));
  // the cake, straight ahead of the start, and another every kilometre and a half
  const cake = (bx: number, bz: number, y: number) => { const S = 26, cr = hex('fff6ea'), lay = hexes('ff9fc4 8a4a2f ffe29a'); k.at(bx, y, bz);
    for (let i = 0; i < 3; i++) { const r = 56 - i * 15, b = i * S * 1.15, f = lay[i]; k.lathe([[r, b], [r, b + S * 0.72], [r + 1.5, b + S * 0.72], [r + 1.5, b + S * 1.02], [r - 4, b + S * 1.15]], 18, [f, cr, cr, cr], true); const nd = 11 - 2 * i; for (let q = 0; q < nd; q++) { const a = (q / nd) * TAU; k.ball(Math.cos(a) * (r + 0.8), b + S * 0.72, Math.sin(a) * (r + 0.8), 5.6, 5, 2, cr, 1.5); } for (let q = 0; q < 9 - i; q++) { const a = (q / (9 - i)) * TAU + 0.2; k.ball(Math.cos(a) * (r - 7), b + S * 1.15 + 3, Math.sin(a) * (r - 7), 4.4, 6, 3, i & 1 ? c[2] : hex('e8304a')); } }
    const T = S * 3.45; for (let q = 0; q < 5; q++) { const a = (q / 5) * TAU, x = Math.cos(a) * 13, z = Math.sin(a) * 13; k.lathe([[2, T], [2, T + 9], [2, T + 18], [2, T + 27]], 6, [c[q], WHITE, c[q]], true, true, x, z); k.glow = true; k.lathe([[0, T + 28], [1.9, T + 31], [0, T + 37]], 6, [hex('ffb52e'), hex('ffe27a')], false, true, x, z); k.glow = false; } splitChunks(k, out, 80); };
  let cakes = sp.ahead(Math.min(4, sp.per(1.1)), 58, 95, 190, (x, z) => { const g = Math.min(G(x, z), G(x + 45, z), G(x - 45, z), G(x, z + 45), G(x, z - 45)); return [g - 10, g + 118]; }, (x, z, a) => cake(x, z, a), 6);
  if (!cakes) for (const [x, u] of [[t.max[0] + 80, 0.35], [t.min[0] - 80, 0.6]]) { const z = t.min[2] + u * (t.max[2] - t.min[2]), y = G(x, z) - 14; if (cakes || !sp.free(x, z, 58, y, y + 125, 8)) continue; cakes++; sp.take(x, z, 58, y, y + 125); cake(x, z, y); }
  // lollipops, the tallest right beside the run
  sp.along(sp.per(16), 9, 26, (x, z, y) => { const g = G(x, z) - 1; return [g, Math.max(g + 30, y + 6 + rnd() * 18)]; }, (x, z, a, b, i, yaw) => { lolly(k, x, z, a, b, 8.5, yaw + (rnd() - 0.5) * 0.8, c[i % 6], i % 3 ? WHITE : c[(i + 2) % 6]); out.push(k.g.chunk()); k.g = new Geo(); }, 5);
  sp.ahead(sp.per(4), 14, 45, 95, (x, z, y) => { const g = G(x, z) - 1; return [g, Math.max(g + 42, y + 20 + rnd() * 8)]; }, (x, z, a, b, i, yaw) => { lolly(k, x, z, a, b, 13, yaw, c[(i * 2) % 6], i & 1 ? WHITE : c[(i * 2 + 3) % 6]); out.push(k.g.chunk()); k.g = new Geo(); }, 5);
  // candy canes
  sp.along(sp.per(10), 8, 30, (x, z, y) => { const g = G(x, z) - 1; return [g, Math.max(g + 26, y - 8)]; }, (x, z, a, b, i, yaw) => { k.at(x, a, z, yaw + Math.PI / 2); const h = b - a, r = 1.9, n = Math.min(16, Math.max(5, Math.round(h / 9))), red = i & 1 ? c[1] : hex('ee3a4c'), rings: [number, number][] = [], cs: RGB[] = []; for (let q = 0; q <= n; q++) { rings.push([r, ((h - 7) * q) / n]); cs.push(q & 1 ? WHITE : red); } k.lathe(rings, 6, cs, false, true, -6, 0);
    const v0 = k.g.pos.length / 3, m = 6; for (let q = 0; q < m; q++) for (const e of [0, 1]) for (let u = 0; u < 6; u++) { const th = Math.PI * (1 - ((q + e) / m) * 1.12), an = (u / 6) * TAU, d = 6 + r * Math.cos(an); k.l(Math.cos(th) * d, h - 7 + Math.sin(th) * d, r * Math.sin(an), Math.cos(th) * Math.cos(an), Math.sin(th) * Math.cos(an), Math.sin(an), (q + n) & 1 ? WHITE : red); } for (let q = 0; q < m; q++) for (let u = 0; u < 6; u++) { const a0 = v0 + q * 12 + u, b0 = v0 + q * 12 + ((u + 1) % 6); k.g.quad(a0, b0, b0 + 6, a0 + 6); } out.push(k.g.chunk()); k.g = new Geo(); }, 5);
  // cupcakes, gumdrops, wafers
  sp.spread(sp.per(13), 15, 60, (x, z) => { const g = G(x, z) - 3; return [g, g + 40]; }, (x, z, a, _b, i) => { k.at(x, a, z, rnd() * 6); const s = 0.75 + rnd() * 0.6; if (i % 2) { k.lathe([[8 * s, 0], [12 * s, 15 * s]], 12, hexes('8b5cf0 ff6f9f 56cfb0')[i % 3], false); k.lathe([[14 * s, 14 * s], [14 * s, 20 * s], [10 * s, 21 * s], [10 * s, 26 * s], [5.5 * s, 28 * s], [5 * s, 32 * s], [0, 37 * s]], 10, i % 4 === 1 ? hexes('fff6ea fff6ea') : hexes('ffb3cd ffb3cd')); k.ball(0, 37 * s, 0, 3.6 * s, 7, 4, hex('e8304a')); } else for (let q = 0; q < 3; q++) k.lathe([[2.4, 0], [2.4, 34 + q * 6]], 6, [hex('e2ab68')], true, true, q * 5 - 5, (q % 2) * 4); out.push(k.g.chunk(false, 210)); k.g = new Geo(); }, 4);
  sp.spread(sp.per(34), 11, 90, (x, z) => { const g = G(x, z) - 2; return [g, g + 18]; }, (x, z, a, _b, i) => { k.at(x, a, z); const r = 7 + rnd() * 9; k.foot = 0.7; k.lathe([[r, 0], [r * 0.93, r * 0.6], [r * 0.62, r * 1.2], [0, r * 1.45]], 8, c[i % 6], false, false); k.foot = 0.82; }, 3); splitChunks(k, out, 60, 190);
  // candyfloss clouds at every height
  sp.along(sp.per(12), 15, 60, (_x, _z, y0) => { const y = y0 + 6 + rnd() * 26; return [y - 9, y + 9]; }, (x, z, a, _b, i) => { puff(k, x, a + 9, z, 9 + rnd() * 4, rnd, i % 3 ? hex('fff4fa') : hex('ffc6de')); out.push(k.g.chunk()); k.g = new Geo(); }, 9);
}

/** ---- volcano island ---- */
function palm(k: Kit, x: number, y: number, z: number, h: number, rnd: () => number) {
  const yaw = rnd() * TAU, L = h * 0.22; k.at(x, y, z, yaw); const br = hexes('b9804a a06b39'), g = hexes('3fae49 57c75a'); let px = 0, py = 0;
  for (let i = 0; i < 3; i++) { const u = (i + 1) / 3, qx = L * u * u, qy = h * u, r0 = 0.9 - i * 0.18, r1 = 0.75 - i * 0.18, f = k.g.pos.length / 3; for (let a = 0; a < 5; a++) { const c = Math.cos((a / 5) * TAU), s = Math.sin((a / 5) * TAU); k.l(px + c * r0, py, s * r0, c, 0, s, br[i & 1]); k.l(qx + c * r1, qy, s * r1, c, 0, s, br[i & 1]); } for (let a = 0; a < 5; a++) { const b = (a + 1) % 5; k.g.quad(f + 2 * a, f + 2 * b, f + 2 * b + 1, f + 2 * a + 1); } px = qx; py = qy; }
  for (let a = 0; a < 7; a++) { const t = (a / 7) * TAU + 0.3, c = Math.cos(t), s = Math.sin(t), l = h * 0.42 + rnd() * 1.5, w = l * 0.19, m: Vec3 = [px + c * l * 0.55, py + l * 0.2, s * l * 0.55], e: Vec3 = [px + c * l, py - l * 0.22, s * l]; k.poly([[px, py, 0], [m[0] - s * w, m[1] - 0.5, m[2] + c * w], e, m], g[a & 1]); k.poly([[px, py, 0], m, e, [m[0] + s * w, m[1] - 0.5, m[2] - c * w]], g[a & 1], 0.85); }
}
function volcanoWorld(t: Track, k: Kit, sp: Space, out: MeshChunk[]) {
  const v = volcano(t), G = groundHeight(t, 'volcano'), rnd = sp.rnd, sand = hex('f6dc9c'), grass = hexes('6dbf4b 5fb044 7ccb55'), rock = hexes('8d6e63 7d5f56 9a7a6c'), dark = hexes('5b4646 4e3c3e'), LV = hex('ff5a14'), LY = hex('ffd23e');
  { // terrain, one flat colour per triangle
    k.at(0, 0, 0); for (let a = 0; a + 1 < v.n; a++) for (let b = 0; b + 1 < v.m; b++) { const i = a * v.m + b, h = [v.h[i], v.h[i + 1], v.h[i + v.m + 1], v.h[i + v.m]], x = v.x0 + a * v.c, z = v.z0 + b * v.c, c = v.c; if (Math.max(...h) < v.sea - 1) continue; const q: Vec3[] = [[x, h[0], z], [x, h[1], z + c], [x + c, h[2], z + c], [x + c, h[3], z]];
      const r = Math.hypot(x + c / 2 - v.cx, z + c / 2 - v.cz);
      for (const T of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const y = (T[0][1] + T[1][1] + T[2][1]) / 3, sl = Math.max(T[0][1], T[1][1], T[2][1]) - Math.min(T[0][1], T[1][1], T[2][1]), u = (y - v.sea) / (v.top - v.sea), s = (a * 3 + b * 5) % 3; k.poly(T, y < v.sea + 5 ? sand : u > 0.72 || r < 34 ? dark[s & 1] : sl > 10 ? rock[s] : grass[s]); } }
    splitChunks(k, out, 80); }
  { // sea, lighter by the beach
    const R = 430, mx = (t.min[0] + t.max[0]) / 2, mz = (t.min[2] + t.max[2]) / 2, hx = (t.max[0] - t.min[0]) / 2 + R, hz = (t.max[2] - t.min[2]) / 2 + R, S = hexes('2fb7c9 29a9c2 38c2cd'), sh = hex('8be4d2'); tiles(k, mx - hx, mz - hz, mx + hx, mz + hz, 72, 72, () => v.sea, (i, j, x, z) => { const d = boxDist(t, x, z); return mix(sh, S[(i * 5 + j * 3) % 3], smooth((d - 20) / 140)); }); splitChunks(k, out, 140); }
  { // crater lake, rivers of lava down two sides, smoke
    k.at(v.cx, v.top - 7, v.cz); k.glow = true; k.poly(Array.from({ length: 12 }, (_, i): Vec3 => [Math.cos((-i / 12) * TAU) * (v.crater + 1), 0, Math.sin((-i / 12) * TAU) * (v.crater + 1)]), LV); k.at(v.cx, v.top - 6.6, v.cz); k.poly(Array.from({ length: 9 }, (_, i): Vec3 => [Math.cos((-i / 9) * TAU) * 11, 0, Math.sin((-i / 9) * TAU) * 11]), LY); k.glow = false;
    k.at(v.cx, v.top - 12, v.cz); k.lathe([[v.crater + 13, 0], [v.crater + 5, 15], [v.crater - 1, 15], [v.crater, 5]], 11, [dark[0], dark[1], hex('a8402a')], false);
    k.at(0, 0, 0); k.glow = true; for (const a0 of [0.6, 2.7, 4.7]) { const f = k.g.pos.length / 3; let n = 0; for (let r = v.crater + 2; r < 420; r += 4) { const a = a0 + 0.28 * Math.sin(r * 0.045), x = v.cx + Math.cos(a) * r, z = v.cz + Math.sin(a) * r, nx = -Math.sin(a), nz = Math.cos(a), w = 3.2 + r * 0.02, y = r < v.crater + 14 ? Math.max(G(x, z), v.top + 3 - (r - v.crater - 2) * 1.05) : G(x, z); for (const [q, c] of [[-1, LV], [0, LY], [1, LV]] as [number, RGB][]) k.w(x + nx * q * w, Math.max(y, G(x + nx * q * w, z + nz * q * w)) + (q ? 0.9 : 1.6), z + nz * q * w, 0, 1, 0, c); n++; if (y < v.sea - 1) break; } for (let i = 0; i + 1 < n; i++) for (const j of [0, 1]) { const b = f + i * 3 + j; k.g.quad(b, b + 1, b + 4, b + 3); } } k.glow = false; splitChunks(k, out, 90);
    for (let i = 0; i < 5; i++) puff(k, v.cx + i * i * 3, v.top + 22 + i * 19, v.cz + i * 5, 9 + i * 4, rnd, mix(hex('d9c3b8'), WHITE, i / 5), 3); out.push(k.g.chunk()); k.g = new Geo(); }
  { // the neighbour, straight ahead of the start: says "volcano" from the first second
    const H = t.max[1] - v.sea - 6, n = 11; let x = t.max[0] + 60, z = t.max[2] + 105; const wide = (u: number) => { const T = [[0, 150], [0.07, 128], [0.24, 92], [0.46, 62], [0.72, 40], [1.05, 25]]; let r = 150; for (let i = 0; i + 1 < T.length; i++) if (u >= T[i][0]) r = T[i][1] + (T[i + 1][1] - T[i][1]) * Math.min(1, (u - T[i][0]) / (T[i + 1][0] - T[i][0])); return r; };
    for (let q = 0; q < 14; q++) { let hit = false; for (let i = 0; i < sp.p.length && !hit; i += 6) hit = Math.hypot(sp.p[i] - x, sp.p[i + 2] - z) < wide((sp.p[i + 1] - 4 - v.sea) / H) + sp.p[i + 3] + 9; if (!hit) break; x += 9; z += 14; }
 k.at(x, v.sea - 2, z, 0.3); k.lathe([[150, 0], [128, H * 0.07], [92, H * 0.24], [62, H * 0.46], [40, H * 0.72], [25, H], [19, H - 8]], n, [sand, grass[0], grass[1], rock[0], dark[0], hex('a8402a')], false); k.glow = true; k.poly(Array.from({ length: 9 }, (_, i): Vec3 => [Math.cos((-i / 9) * TAU) * 21, H - 6, Math.sin((-i / 9) * TAU) * 21]), LY);
    for (const [a, w, end] of [[-1.75, 2.6, 5], [-1.0, 1.6, 3], [-2.65, 2, 4]]) { const R = [25, 40, 62, 92, 128], Y = [1, 0.72, 0.46, 0.24, 0.07]; for (let i = 0; i + 1 < end; i++) { const P = (j: number, s: number): Vec3 => { const u = a + (j & 1 ? 0.12 : 0), r = R[j] + 1.2, q = s * w * (1 + j * 0.35); return [Math.cos(u) * r - Math.sin(u) * q, H * Y[j] + 1.5, Math.sin(u) * r + Math.cos(u) * q]; }; k.poly([P(i, -1), P(i, 1), P(i + 1, 1), P(i + 1, -1)], i & 1 ? hex('ff7a1e') : LV); } }
    k.glow = false; for (let i = 0; i < 4; i++) puff(k, x + i * i * 4 + 4, v.sea + H + 16 + i * 17, z - i * 3, 11 + i * 4, rnd, mix(hex('c9b3aa'), WHITE, i / 4), 3); out.push(k.g.chunk(false, 370)); k.g = new Geo(); }
  const land = (x: number, z: number, h: number): [number, number] => { const g = G(x, z); return g > v.sea + 1 ? [g - 0.8, g + h] : [0, -1]; };
  // palms by the run and on the beach
  let pc = 0; const plant = (x: number, z: number, a: number, b: number) => { palm(k, x, a, z, b - a - 2, rnd); if (++pc % 3 === 0) { out.push(...split(k, 40, 200)); } };
  sp.along(sp.per(32), 5, 22, (x, z) => land(x, z, 12 + rnd() * 7), plant, 4); sp.spread(sp.per(26), 5, 55, (x, z) => { const l = land(x, z, 13 + rnd() * 6); return l[0] > v.sea + 34 ? [0, -1] : l; }, plant, 5); out.push(...split(k, 40, 200));
  sp.spread(sp.per(16), 8, 40, (x, z) => land(x, z, 9), (x, z, a) => { k.at(x, a, z, rnd() * 6); const s = 4 + rnd() * 5; k.lathe([[s, -2], [s * 1.05, s * 0.5], [s * 0.7, s * 1.05], [0, s * 1.2]], 6, rock[(rnd() * 3) | 0], false); }, 3); splitChunks(k, out, 60, 260);
  // rock stacks as tall as the run, a palm on each; a few straight ahead
  const stack = (x: number, z: number, a: number, b: number, i: number) => { const h = b - a, m = 6 + rnd() * 2.5, w = [1, 0.86, 1.02, 0.8, 1.12, 1]; k.at(x, a, z, rnd() * 6); k.foot = 0.7; const s0 = Math.max(0, h - 75), rings: [number, number][] = [[m * 1.35, 0]]; for (let q = 0; q < 6; q++) rings.push([m * w[(q + i) % 6], s0 + ((h - s0 - 4) * (q + 1)) / 7]); rings.push([m * 1.25, h - 3.2], [m * 1.28, h - 1.4], [m * 1.05, h]); k.lathe(rings, 7, [rock[0], rock[1], rock[2], rock[1], rock[0], rock[2], rock[0], grass[1], grass[0], grass[2]], true); k.foot = 0.82; palm(k, x + 1, b - 0.5, z, 12 + rnd() * 4, rnd); if (i & 1) palm(k, x - 3, b - 0.5, z + 2, 9, rnd); if (h > 110) splitChunks(k, out, 80); else { out.push(k.g.chunk()); k.g = new Geo(); } };
  sp.ahead(sp.per(4) + 1, 11, 60, 130, (x, z, y) => { const g = Math.max(v.sea, G(x, z)) - 3; return [g, Math.max(g + 26, y + 8 + rnd() * 16)]; }, stack, 6);
  sp.along(sp.per(13), 11, 34, (x, z, y) => { const g = G(x, z) - 3; return y - g < 24 ? [0, -1] : [g, y - 4 + rnd() * 16]; }, stack, 6);
  sp.along(sp.per(5), 12, 60, (_x, _z, y) => { const d = 8 + rnd() * 30; return [y - 7 + d, y + 7 + d]; }, (x, z, a) => { puff(k, x, a + 7, z, 9 + rnd() * 4, rnd, hex('fff3e2'), 3); out.push(k.g.chunk()); k.g = new Geo(); }, 9);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, x = (t.min[0] + t.max[0]) / 2 + Math.cos(a) * ((t.max[0] - t.min[0]) / 2 + 90), z = (t.min[2] + t.max[2]) / 2 + Math.sin(a) * ((t.max[2] - t.min[2]) / 2 + 90), y = t.min[1] + 40 + ((i * 5) % 9) / 9 * (t.max[1] - t.min[1]); puff(k, x, y, z, 12, rnd, hex('fff3e2'), 4); out.push(k.g.chunk()); k.g = new Geo(); }
  // stone heads and huts
  sp.along(sp.per(5), 9, 30, (x, z) => land(x, z, 32), (x, z, a, _b, i, yaw) => { const st = hexes('a59a8c 948a7d'), d = hex('3d3533'); k.at(x, a - 3, z, yaw); k.foot = 0.65; k.box(-7, 0, -5, 7, 30, 5, st[i & 1], 'y'); k.box(-8.6, 21, 0, 8.6, 25, 7.5, st[0], 'z'); k.box(-1.9, 11, 5, 1.9, 21, 9.5, st[0], 'z'); for (const s of [-1, 1]) { k.box(s * 4.6 - 1.9, 16.5, 4.6, s * 4.6 + 1.9, 20.5, 5.3, d, 'z'); k.box(s * 8 - 1.2, 10, -2, s * 8 + 1.2, 21, 2.5, st[1], 'y'); } k.box(-4.2, 5, 4.6, 4.2, 8, 5.6, d, 'z'); k.lathe([[8, 30], [8, 35], [6.5, 36]], 8, hexes('d8492e ffb02e'), true); k.foot = 0.82; out.push(k.g.chunk()); k.g = new Geo(); }, 5);
  sp.spread(sp.per(7), 10, 45, (x, z) => { const l = land(x, z, 18); return l[0] > v.sea + 45 ? [0, -1] : l; }, (x, z, a, _b, i) => { k.at(x, a, z, rnd() * 6); for (const u of [-5, 5]) for (const w of [-5, 5]) k.lathe([[0.5, -3], [0.5, 4]], 4, hex('8a5229'), false, true, u, w); k.box(-6.5, 3.5, -6.5, 6.5, 10, 6.5, hexes('e2ab68 f3d9a2')[i & 1], ''); k.poly([[-1.8, 3.6, 6.6], [1.8, 3.6, 6.6], [1.8, 8.5, 6.6], [-1.8, 8.5, 6.6]], hex('5a3a22')); k.lathe([[10.5, 9.5], [0, 18.5]], 7, hexes('d9b45c e89a3c')[i & 1], false); out.push(k.g.chunk(false, 260)); k.g = new Geo(); }, 4);
  // pirate ship and small islets out at sea
  { const x = t.max[0] + 130, z = (t.min[2] + t.max[2]) / 2 + 40, h = hex('8a5229'), s = hex('fff6e4'); k.at(x, v.sea - 2, z, 0.5); k.foot = 0.7; for (const d of [-1, 1]) { k.poly(d > 0 ? [[7, 0, -22], [10, 14, -28], [10, 11, 14], [6, 0, 14]] : [[-6, 0, 14], [-10, 11, 14], [-10, 14, -28], [-7, 0, -22]], h); k.poly(d > 0 ? [[6, 0, 14], [10, 11, 14], [0, 15, 36]] : [[0, 15, 36], [-10, 11, 14], [-6, 0, 14]], h, 1.1); } k.poly([[-7, 0, -22], [-10, 14, -28], [10, 14, -28], [7, 0, -22]], h); k.poly([[-10, 10, -27], [-10, 10, 14], [0, 13, 34], [10, 10, 14], [10, 10, -27]], hex('cf9450')); for (const [m, H] of [[-13, 48], [9, 56]]) { k.lathe([[0.9, 8], [0.7, H]], 5, h, true, true, 0, m); for (const [y, w, e] of [[16, 13, 15], [34, 9, 12]]) k.poly([[-w, y, m + 1], [w, y, m + 1], [w * 0.85, y + e, m + 1], [0, y + e * 0.5, m + 6], [-w * 0.85, y + e, m + 1]], s); } k.poly([[0, 56, 9], [0, 62, 9], [-1, 59, -1]], hex('e9483f')); k.foot = 0.82; out.push(k.g.chunk()); k.g = new Geo(); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5, x = (t.min[0] + t.max[0]) / 2 + Math.cos(a) * ((t.max[0] - t.min[0]) / 2 + 170 + rnd() * 50), z = (t.min[2] + t.max[2]) / 2 + Math.sin(a) * ((t.max[2] - t.min[2]) / 2 + 170 + rnd() * 50), r = 16 + rnd() * 14; k.at(x, v.sea - 2, z); k.lathe([[r, 0], [r * 0.8, 4], [r * 0.72, 4], [r * 0.35, r * 1.1], [0, r * 1.35]], 8, [sand, grass[1], grass[0], rock[0]], false); palm(k, x + r * 0.6, v.sea + 2, z, 13, rnd); out.push(k.g.chunk()); k.g = new Geo(); }
}
const split = (k: Kit, cell: number, far: number) => { const o: MeshChunk[] = []; splitChunks(k, o, cell, far); return o; };

/** ---- sky islands ---- */
export function island(k: Kit, x: number, y: number, z: number, r: number, rnd: () => number) { k.at(x, y, z, rnd() * 6); k.foot = 0.62; const g = hexes('6fce54 5dbf49'); k.lathe([[0, -r * 1.25], [r * 0.34, -r * 0.85], [r * 0.62, -r * 0.42], [r * 0.95, -r * 0.14]], 9, hexes('9b7a68 ac8873 b8937c'), false); k.foot = 0.9; k.lathe([[r * 0.95, -r * 0.14], [r, -r * 0.04], [r * 0.9, 0]], 9, [g[1], g[0]], true); k.foot = 0.82; }
export function tree(k: Kit, x: number, z: number, h: number, c: RGB) { k.lathe([[h * 0.07, 0], [h * 0.07, h * 0.4]], 5, hex('9a6a3f'), false, true, x, z); k.ball(x, h * 0.66, z, h * 0.34, 7, 4, c, 1.05); }
function sky(t: Track, k: Kit, sp: Space, out: MeshChunk[]) {
  const rnd = sp.rnd, W = hex('ffffff'), greens = hexes('46b04a 7ccf4e ff9ab8'), cols = hexes('f2504f ffb91f 2f86ea 43b85c a35fe0 ff8a3c'), end = () => { out.push(k.g.chunk()); k.g = new Geo(); };
  const LM = Math.max(t.max[0] - t.min[0], t.max[2] - t.min[2]);
  sp.ahead(sp.per(1), 40, 120, 170, (_x, _z, y) => [y - 25, y + 50], (x, z, a, b, _i, yaw) => { const R = 36, c = hexes('f2504f ff9d3c ffd84a 58c861 3f9cf0 9a68e8'), n = 14; k.at(x, a + 15, z, yaw); k.glow = true; for (let q = 0; q < 6; q++) { const f = k.g.pos.length / 3; for (let i = 0; i <= n; i++) for (const r of [R - q * 2.4, R - q * 2.4 - 2.4]) { const u = (i / n) * Math.PI; k.l(Math.cos(u) * r, Math.sin(u) * r, 0, 0, 0, 1, mix(c[q], W, 0.12)); } for (let i = 0; i < n; i++) k.g.quad(f + 2 * i, f + 2 * i + 1, f + 2 * i + 3, f + 2 * i + 2); } k.glow = false; const o = [...k.o], X = [...k.X]; for (const e of [-1, 1]) puff(k, o[0] + X[0] * e * 29, o[1] - 1, o[2] + X[2] * e * 29, 10, rnd, W, 3); end(); void b; }, 8);
  { // rainbow behind the run, ending in clouds
    const R = clamp(LM * 0.5, 110, 190), cx = t.min[0] - 70, cy = (t.min[1] + t.max[1]) / 2 - R * 0.45, cz = (t.min[2] + t.max[2]) / 2, c = hexes('f2504f ff9d3c ffd84a 58c861 3f9cf0 9a68e8'); k.at(cx, cy, cz, Math.PI / 2); k.glow = true; const n = 22; for (let b = 0; b < 6; b++) { const f = k.g.pos.length / 3; for (let i = 0; i <= n; i++) for (const q of [R - b * 5, R - b * 5 - 5]) { const a = (i / n) * Math.PI; k.l(Math.cos(a) * q, Math.sin(a) * q, 0, 0, 0, 1, mix(c[b], W, 0.12)); } for (let i = 0; i < n; i++) k.g.quad(f + 2 * i, f + 2 * i + 1, f + 2 * i + 3, f + 2 * i + 2); } k.glow = false; splitChunks(k, out, 90); for (const s of [-1, 1]) { puff(k, cx, cy - 4, cz + s * (R - 15), 24, rnd, W, 4); end(); } }
  // islands by the run; some with a windmill, some with trees and a house
  const isle = (x: number, z: number, _a: number, b: number, i: number, yaw: number) => { const y = b - 18 - (i % 3) * 5, r = 15; island(k, x, y, z, r, rnd); k.at(x, y, z, yaw);
    if (i % 3 === 0) { k.lathe([[5, 0], [3.4, 15], [4.2, 15], [0, 21]], 8, [W, W, cols[(i / 3) % 6]], false); k.poly([[-1.4, 0, 5.1], [1.4, 0, 5.1], [1.3, 4.5, 4.7], [-1.3, 4.5, 4.7]], hex('9a6a3f')); for (let q = 0; q < 4; q++) { const a = (q / 4) * TAU + 0.4, c = Math.cos(a), s = Math.sin(a), P = (u: number, v: number): Vec3 => [c * u - s * v, 15 + s * u + c * v, 5.6]; k.poly([P(1, -0.3), P(12, -0.3), P(12, 2.7), P(2, 2.7)], q & 1 ? cols[0] : W, 1.1); } k.ball(0, 15, 5.4, 1.2, 6, 3, cols[1]); tree(k, 9, -4, 9, greens[0]); }
    else if (i % 3 === 1) { k.box(-4, 0, -3.5, 4, 6, 3.5, hex('fff1d6')); k.poly([[-5, 5.6, 4.4], [5, 5.6, 4.4], [5, 10, 0], [-5, 10, 0]], cols[0]); k.poly([[5, 5.6, -4.4], [-5, 5.6, -4.4], [-5, 10, 0], [5, 10, 0]], cols[0]); k.poly([[-1, 0, 3.6], [1, 0, 3.6], [1, 3.6, 3.6], [-1, 3.6, 3.6]], hex('2f86ea')); tree(k, -9, 3, 11, greens[1]); tree(k, 8, -5, 9, greens[2]); }
    else { tree(k, 0, 0, 14, greens[1]); tree(k, -7, 4, 9, greens[0]); tree(k, 6, 5, 10, greens[2]); tree(k, 3, -8, 11, greens[0]); } end(); };
  sp.ahead(sp.per(3), 17, 60, 120, (_x, _z, y) => [y - 26, y + 26], isle, 6); sp.along(sp.per(13), 17, 34, (_x, _z, y) => [y - 30 - rnd() * 6, y + 14], isle, 6);
  // hot-air balloons
  sp.along(sp.per(14), 13, 36, (_x, _z, y) => { const d = rnd() * 26 - 8; return [y - 17 + d, y + 22 + d]; }, (x, z, a, b, i) => { const c = cols[i % 6], n = 10, r = 12, cy = b - r; k.at(x, 0, z, rnd() * 6); const prof: [number, number][] = [[2.6, cy - r * 1.3], [8.2, cy - r * 0.72], [11.8, cy - r * 0.1], [10.4, cy + r * 0.52], [5.6, cy + r * 0.88], [0, cy + r]];
    const f = k.g.pos.length / 3; for (let q = 0; q < n; q++) for (let e = 0; e < 6; e++) for (const u of [0, 1]) { const an = ((q + u) / n) * TAU, p0 = prof[Math.max(0, e - 1)], p1 = prof[Math.min(5, e + 1)], dy = p1[1] - p0[1], dr = p1[0] - p0[0], l = Math.hypot(dy, dr); k.l(Math.cos(an) * prof[e][0], prof[e][1], Math.sin(an) * prof[e][0], (Math.cos(an) * dy) / l, -dr / l, (Math.sin(an) * dy) / l, q & 1 ? W : c); } for (let q = 0; q < n; q++) for (let e = 0; e < 5; e++) { const v = f + q * 12 + e * 2; k.g.quad(v, v + 2, v + 3, v + 1); }
    k.box(-2, a, -2, 2, a + 3.6, 2, hex('b9803f'), ''); for (const u of [-1.8, 1.8]) for (const w of [-1.8, 1.8]) k.poly([[u - 0.12, a + 3.6, w], [u + 0.12, a + 3.6, w], [u * 1.25, cy - r * 1.3, w * 1.25]], hex('6b4a2a')); end(); }, 11);
  // big islands with a waterfall and castle, ahead of the riders
  const castle = (x: number, z: number, _a: number, b: number, _i: number, yaw: number) => { const y = b - 78; island(k, x, y, z, 55, rnd); k.at(x, y, z, yaw); const st = hex('fff3dc'); k.box(-17, 0, -12, 17, 20, 12, st); for (const u of [-17, 17]) for (const w of [-12, 12]) k.lathe([[5.5, 0], [5.5, 32], [7, 32], [7, 35], [0, 50]], 8, [st, st, st, cols[2]], false, true, u, w); k.lathe([[8, 18], [8, 48], [10, 48], [10, 52], [0, 74]], 9, [st, st, st, cols[0]], false); k.poly([[-4, 0, 12.2], [4, 0, 12.2], [4, 9, 12.2], [0, 12, 12.2], [-4, 9, 12.2]], hex('9a6a3f')); for (const u of [-10, 10]) k.poly([[u - 1.6, 11, 12.2], [u + 1.6, 11, 12.2], [u + 1.6, 16, 12.2], [u - 1.6, 16, 12.2]], hex('2f86ea')); k.glow = true; k.poly([[24, 0.5, 20], [33, 0.5, 20], [33, 0.5, 51], [24, 0.5, 51]], hex('7fd6ff')); k.poly([[24, -70, 53], [33, -70, 53], [33, 0.5, 51], [24, 0.5, 51]], hex('b9ecff')); k.glow = false; for (let i = 0; i < 6; i++) tree(k, -38 + i * 4 * (i & 1 ? 1 : 2.5), 24 + ((i * 7) % 17), 14, greens[i % 3]); splitChunks(k, out, 90); };
  sp.ahead(Math.min(4, sp.per(1.4)), 56, 110, 200, (_x, _z, y) => [y - 92, y + 66], castle, 8);
  // clouds: loose ones around the run, a thick floor below
  sp.along(sp.per(26), 13, 46, (_x, _z, y) => { const d = rnd() * 44 - 24; return [y - 7 + d, y + 7 + d]; }, (x, z, a) => { puff(k, x, a + 7, z, 8 + rnd() * 5, rnd, W); end(); }, 8);
  const y = t.min[1] - 34, P = 200, s = Math.max(52, Math.sqrt(((t.max[0] - t.min[0] + 400) * (t.max[2] - t.min[2] + 400)) / 130)); for (let x = t.min[0] - P, i = 0; x < t.max[0] + P; x += s, i++) for (let z = t.min[2] - P + (i & 1) * s * 0.5; z < t.max[2] + P; z += s) { k.soft = 0.55; k.at(x + rnd() * 16, y + rnd() * 9 - 8, z + rnd() * 16, rnd() * 6); k.ball(0, 0, 0, s * 0.78 + rnd() * 10, 7, 3, mix(hex('eef8ff'), W, rnd()), 0.42, 0.45); } k.soft = 0; splitChunks(k, out, 110);
}

/** ---- night toy-city ---- */
function blimp(k: Kit, x: number, y: number, z: number, s: number, yaw: number, c: RGB, l: RGB, m: RGB) {
  k.at(x, y, z, yaw); const X = k.X, Z = k.Z, c2 = mix(c, [255, 255, 255], 0.3); k.frame([x, y, z], X, Z, [0, -1, 0]); k.lathe([[0, -17 * s], [4.4 * s, -13 * s], [6.6 * s, -5 * s], [6.6 * s, 4 * s], [4.2 * s, 12 * s], [0, 16 * s]], 10, [c2, c2, c, c2, c2], false); k.at(x, y, z, yaw); k.box(-1.6 * s, -9 * s, -4 * s, 1.6 * s, -6.2 * s, 3.4 * s, c2, '');
  k.glow = true; for (const e of [-1, 1]) { const q = e * 6.75 * s; k.poly([[q, 1.6 * s, -5 * s], [q, 1.6 * s, 4 * s], [q, -1.6 * s, 4 * s], [q, -1.6 * s, -5 * s]], l); for (const u of [-3, 0.4]) k.poly([[q * 1.02, 0.9 * s, u * s], [q * 1.02, 0.9 * s, (u + 2) * s], [q * 1.02, -0.9 * s, (u + 2) * s], [q * 1.02, -0.9 * s, u * s]], m); k.poly([[e * 1.65 * s, -8.3 * s, -3 * s], [e * 1.65 * s, -8.3 * s, 3 * s], [e * 1.65 * s, -7 * s, 3 * s], [e * 1.65 * s, -7 * s, -3 * s]], hex('ffe9a0')); }
  k.glow = false; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.poly([[u * 3.4 * s, v * 3.4 * s, -12 * s], [u * 8.5 * s, v * 8.5 * s, -14 * s], [u * 8.5 * s, v * 8.5 * s, -18 * s], [u * 1.4 * s, v * 1.4 * s, -16 * s]], l);
}
/** Fat glowing outline: star, heart, ring, bolt or note, about r in size, readable from both sides. */
function lightShape(k: Kit, i: number, r: number, c: RGB, d: RGB) {
  const P: [number, number][] = []; const kind = i % 4;
  if (kind === 0) for (let q = 0; q < 10; q++) { const a = (q / 10) * TAU + Math.PI / 2, u = q & 1 ? 0.5 : 1; P.push([Math.cos(a) * u, Math.sin(a) * u]); }
  else if (kind === 1) for (let q = 0; q < 14; q++) { const a = (q / 14) * TAU; P.push([(16 * Math.sin(a) ** 3) / 17, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2) / 17]); }
  else if (kind === 2) for (let q = 0; q < 12; q++) P.push([Math.cos((q / 12) * TAU) * 0.95, Math.sin((q / 12) * TAU) * 0.95]);
  else P.push([0.15, 1], [-0.7, -0.1], [-0.1, -0.05], [-0.3, -1], [0.7, 0.25], [0.1, 0.2], [0.55, 1]);
  k.glow = true; for (const [f, w, col, z] of [[1, 0.16, c, 0.5], [0.66, 0.12, d, 0.5]] as [number, number, RGB, number][]) for (let q = 0; q < P.length; q++) { const a = P[q], b = P[(q + 1) % P.length], n = 1 - w / f; k.poly([[a[0] * r * f, a[1] * r * f, z], [b[0] * r * f, b[1] * r * f, z], [b[0] * r * f * n, b[1] * r * f * n, z], [a[0] * r * f * n, a[1] * r * f * n, z]], col); } k.glow = false;
}
function neon(t: Track, k: Kit, sp: Space, out: MeshChunk[]) {
  const rnd = sp.rnd, y0 = t.min[1] - 14, P = 210, lights = hexes('ffd76a 19c8ee ff4a86 7cf0b4 ffb02e fff0c4'), body = hexes('35448f 45397f 2b5a92 57407f 2f4f7c 3c3a86'), end = (far = Infinity) => { out.push(k.g.chunk(false, far)); k.g = new Geo(); };
  tiles(k, t.min[0] - P, t.min[2] - P, t.max[0] + P, t.max[2] + P, 40, 40, () => y0, (i, j) => hexes('232c62 1f2757 28326c')[(i * 3 + j * 5) % 3]); k.glow = true;
  for (let x = t.min[0] - P + 40; x < t.max[0] + P - 20; x += 80) for (let z = t.min[2] - P; z < t.max[2] + P; z += 40) k.poly([[x - 0.8, y0 + 0.5, z + 5], [x - 0.8, y0 + 0.5, z + 35], [x + 0.8, y0 + 0.5, z + 35], [x + 0.8, y0 + 0.5, z + 5]], hex('5f78d8')); k.glow = false; splitChunks(k, out, 120);
  // stars and the moon, just inside the fog so they show
  const tower = (x: number, z: number, a: number, b: number, w: number, d: number, yaw: number, i: number, fine: boolean) => {
    const h = b - a, c = body[i % 6], l = lights[(i * 5 + 1) % 6]; k.at(x, a, z, yaw); k.foot = 0.6; const step = h > 60 ? h * 0.72 : h; k.box(-w, 0, -d, w, step, d, c, 'y'); if (step < h) k.box(-w * 0.68, step, -d * 0.68, w * 0.68, h, d * 0.68, mix(c, [255, 255, 255], 0.08), 'y'); k.foot = 0.82; k.glow = true;
    const R = step < h ? 0.68 : 1; { const e = 0.35, y = h + 0.1, A = w * R + e, B = d * R + e; for (const [p, q, r, s] of [[-A, -B, A, -B], [A, -B, A, B], [A, B, -A, B], [-A, B, -A, -B]]) k.poly([[p, y - 1.3, q], [r, y - 1.3, s], [r, y, s], [p, y, q]], l); }
    const lo = Math.max(5, step - 78), n = Math.min(9, Math.floor((step - lo) / 8)); // lit storeys near the top, where players look
    for (let r = 0; r < n; r++) { const y = step - 7 - r * 8; for (let s = 0; s < 4; s++) { const W = s & 1 ? d : w, D = (s & 1 ? w : d) + 0.15, m = fine ? 3 : 1, yy: Vec3[][] = []; for (let q = 0; q < m; q++) { if (rnd() < 0.3) continue; const g = (2 * W) / m, u0 = -W + g * q + g * (fine ? 0.2 : 0.12), u1 = -W + g * (q + 1) - g * (fine ? 0.2 : 0.12), M = (u: number, v: number): Vec3 => (s === 0 ? [u, v, D] : s === 1 ? [D, v, -u] : s === 2 ? [-u, v, -D] : [-D, v, u]); yy.push([M(u0, y), M(u1, y), M(u1, y + 3.6), M(u0, y + 3.6)]); } for (const v of yy) k.poly(v, rnd() < 0.2 ? lights[(rnd() * 6) | 0] : mix(lights[0], c, 0.12 + rnd() * 0.25)); } }
    // long tubes of light down the corners and hoops below, so that tall towers show at every height
    if (step > 60) { for (const [q, r] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) for (let y = step - 84, n = 0; y > 0 && n < 8; y -= 62, n++) { const X = q * (w + 0.2), Z = r * (d + 0.2), e = 0.9; if (n % 2 === (q > 0 ? 0 : 1)) k.poly([[X, Math.max(0, y - 40), Z], [X, y, Z], [X - q * e, y, Z + r * 0.05], [X - q * e, Math.max(0, y - 40), Z + r * 0.05]], l); }
      for (let y = step - 100; y > 10; y -= 74) for (const [p, q, r, s] of [[-w, -d, w, -d], [w, -d, w, d], [w, d, -w, d], [-w, d, -w, -d]]) k.poly([[p * 1.02, y - 1.6, q * 1.02], [r * 1.02, y - 1.6, s * 1.02], [r * 1.02, y, s * 1.02], [p * 1.02, y, q * 1.02]], lights[(i * 3 + 2) % 6]); }
    k.glow = false;
  };
  sp.along(sp.per(22), 13, 30, (_x, _z, y) => [y0, Math.max(y0 + 24, y + 14 - rnd() * 30)], (x, z, a, b, i, yaw) => { tower(x, z, a, b, 7 + rnd() * 2.5, 7 + rnd() * 2, yaw + (rnd() - 0.5) * 0.3, i, true); if (i % 4 === 0) { k.lathe([[0.4, b - a], [0.3, b - a + 14]], 4, hex('8896d8'), true); k.glow = true; k.ball(0, b - a + 14.5, 0, 1.1, 6, 4, hex('ff4a5e')); k.glow = false; } if (b - a > 120) splitChunks(k, out, 100); else end(); }, 5);
  sp.spread(sp.per(38), 14, 120, (x, z) => [y0, y0 + 30 + rnd() * Math.max(70, (t.max[1] - t.min[1]) * 0.8) + boxDist(t, x, z) * 0.4], (x, z, a, b, i) => { tower(x, z, a, b, 8 + rnd() * 5, 8 + rnd() * 4, ((rnd() * 4) | 0) * (Math.PI / 2), i + 3, false); end(); }, 6);
  { // ferris wheel
    const R = clamp((t.max[1] - t.min[1]) * 0.36, 38, 62), x = t.max[0] + 48, z = t.min[2] + (t.max[2] - t.min[2]) * 0.4, cy = y0 + R + 14, n = 16; if (sp.free(x, z, 20, y0, cy + R, 4)) sp.take(x, z, 20, y0, cy + R); k.at(x, cy, z, Math.PI / 2 + 0.35);
    for (const s of [-1, 1]) { for (const u of [-1, 1]) k.poly([[u * R * 0.5 - 1.4, -cy + y0, s * 6], [u * R * 0.5 + 1.4, -cy + y0, s * 6], [1.2, 1, s * 4], [-1.2, 1, s * 4]], hex('5668c0')); } k.glow = true;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, c = Math.cos(a), s = Math.sin(a), C = Math.cos(b), S = Math.sin(b); for (const zz of [-3, 3]) { k.poly([[c * R, s * R, zz], [C * R, S * R, zz], [C * (R - 2), S * (R - 2), zz], [c * (R - 2), s * (R - 2), zz]], i & 1 ? lights[1] : lights[2]); if (zz > 0) k.poly([[-s * 0.4, c * 0.4, 0], [c * R - s * 0.4, s * R + c * 0.4, 0], [c * R + s * 0.4, s * R - c * 0.4, 0]], hex('8fa2ff')); } if (!(i & 1)) k.box(c * R - 3, s * R - 6.5, -3, c * R + 3, s * R - 1.5, 3, lights[(i / 2) % 6], ''); } k.glow = false; splitChunks(k, out, 100); }
  { // the sign
    const sx = t.min[0] - 40, z = (t.min[2] + t.max[2]) / 2, y = t.min[1] + (t.max[1] - t.min[1]) * 0.62; k.at(sx, y, z, Math.PI / 2); k.box(-50, -4, -2, 50, 42, 0, hex('2a2a66'), ''); for (const u of [-36, 36]) k.box(u - 2, y0 - y, -3, u + 2, 0, -0.5, hex('3a478f'), 'yY'); k.glow = true; for (const [a, b, c, d] of [[-50, -4, 50, -2.4], [-50, 40.4, 50, 42], [-50, -4, -48.4, 42], [48.4, -4, 50, 42]]) k.poly([[a, b, 0.4], [c, b, 0.4], [c, d, 0.4], [a, d, 0.4]], lights[1]); text(k, 'MARBLE', 0, 20, 0.5, 2.9, hex('ffd76a'), -1); text(k, 'RUN', 0, 1, 0.5, 2.7, hex('ff4a86'), -1); k.glow = false; splitChunks(k, out, 80); }
  // blimps, big light shapes on stalks and little taxis, all at the height of the run
  sp.ahead(sp.per(2) + 1, 20, 70, 140, (_x, _z, y) => { const d = 14 + rnd() * 20; return [y - 10 + d, y + 9 + d]; }, (x, z, a, b, i, yaw) => { blimp(k, x, (a + b) / 2, z, 1, yaw + (i & 1 ? 1.2 : -1.2), body[(i * 2 + 1) % 6], lights[(i + 1) % 6], lights[(i + 2) % 6]); end(); }, 8);
  sp.along(sp.per(3), 20, 40, (_x, _z, y) => { const d = 4 + rnd() * 20; return [y - 10 + d, y + 9 + d]; }, (x, z, a, b, i, yaw) => { blimp(k, x, (a + b) / 2, z, 0.8, yaw + 1.5, body[(i * 2) % 6], lights[(i * 2 + 2) % 6], lights[(i * 2 + 4) % 6]); end(); }, 8);
  sp.along(sp.per(12), 7, 20, (_x, _z, y) => { const d = rnd() * 9 - 2; return [y - 8 + d, y + 8 + d]; }, (x, z, a, b, i, yaw) => { const y = (a + b) / 2, d = Math.max(-46, y0 - y); k.at(x, y, z, yaw); if (sp.free(x, z, 2, y + d, y - 6, 3)) k.box(-0.7, d, -0.7, 0.7, -5, 0.7, hex('3a478f'), 'yY'); lightShape(k, i, 6, lights[i % 6], lights[(i + 3) % 6]); end(260); }, 4);
  sp.along(sp.per(13), 4, 16, (_x, _z, y) => { const d = rnd() * 10 - 3; return [y - 2 + d, y + 3 + d]; }, (x, z, a, _b, i, yaw) => { const c = lights[(i * 2 + 1) % 6]; k.at(x, a + 2, z, yaw + Math.PI / 2 + (rnd() - 0.5)); k.box(-1.5, 0, -3.2, 1.5, 1.3, 3.2, mix(c, [60, 60, 120], 0.25), ''); k.box(-1.2, 1.3, -1.8, 1.2, 2.3, 1.3, hex('a8f6ff'), 'y', c); k.glow = true; k.poly([[-1.3, -0.1, -3], [1.3, -0.1, -3], [1.3, -0.1, 3], [-1.3, -0.1, 3]], hex('a8f6ff')); for (const e of [-1, 1]) { k.box(e - 0.35, 0.4, 3.2, e + 0.35, 0.9, 3.35, hex('fff6d8'), 'z'); k.box(e - 0.35, 0.4, -3.35, e + 0.35, 0.9, -3.2, hex('ff4a5e'), 'Z'); } k.glow = false; end(170); }, 2.5);
  // moon
  if (!sp.ahead(sp.per(0.8), 24, 170, 215, (_x, _z, y) => [y + 22, y + 72], (x, z, a, b, _i, yaw) => { k.at(x, (a + b) / 2, z, yaw); k.glow = true; k.ball(0, 0, 0, 21, 14, 8, hex('fff3cf')); k.ball(-7, 6, 17, 6, 7, 4, hex('f1dcae'), 0.9); k.ball(9, -5, 17.5, 4.5, 7, 4, hex('f1dcae')); k.glow = false; end(); }, 6)) { k.at((t.min[0] + t.max[0]) / 2 - 40, t.max[1] + 28, t.max[2] + 75); k.glow = true; k.ball(0, 0, 0, 21, 14, 8, hex('fff3cf')); k.glow = false; end(); }
}

export function buildScenery(track: Track, themeId: ThemeId): MeshChunk[] {
  const out: MeshChunk[] = [], k = new Kit(themeId), sp = new Space(track, rng(hash(track.id) ^ 77));
  ({ toybox, candy, volcano: volcanoWorld, sky, neon, snow: snow.build, beach: beach.build, castle: castle.build, space: space.build, jungle: jungle.build })[themeId](track, k, sp, out);
  if (k.g.tris) splitChunks(k, out);
  return dimmed(track, out);
}
