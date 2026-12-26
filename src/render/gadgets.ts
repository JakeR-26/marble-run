import type { MeshChunk, ModelDraw, ModelMesh, Obstacle, Pad, Ribbon, ThemeId, Track, Vec3 } from '../types.ts';
import { MAX_PLAYERS, START } from '../types.ts';
import { Kit, dim, hash, mix, rng } from './meshkit.ts';
import { PALETTES } from './themes.ts';
import type { Palette, RGB } from './themes.ts';
import { flipperAngle, pistonUp, trapOpen } from '../sim/motion.ts';

/** Everything that stands or lies on a ribbon: the fixed parts are baked into the track mesh, the moving parts are instanced models. */
export const LIP = 0.3;
const HZ: RGB = [255, 205, 40], INK: RGB = [38, 38, 48], WHITE: RGB = [255, 253, 246], RED: RGB = [236, 52, 48], STEEL: RGB = [176, 186, 200], IRON: RGB = [62, 66, 82];

/** Interpolated cross-section at a fractional sample index. */
export class Cut {
  P = [0, 0, 0]; T = [0, 0, 0]; N = [0, 0, 0]; U = [0, 0, 0]; R = 1; aL = 0; aR = 0; rL = 0; rR = 0; s = 0; e = 0;
  set(r: Ribbon, e: number): this {
    const m = r.n - 1; e = e < 0 ? 0 : e > m ? m : e; const i = Math.min(m - 1, Math.floor(e)), t = e - i, a = 3 * i, b = a + 3;
    for (let k = 0; k < 3; k++) { this.P[k] = r.P[a + k] + (r.P[b + k] - r.P[a + k]) * t; this.T[k] = r.T[a + k] + (r.T[b + k] - r.T[a + k]) * t; this.N[k] = r.N[a + k] + (r.N[b + k] - r.N[a + k]) * t; this.U[k] = r.U[a + k] + (r.U[b + k] - r.U[a + k]) * t; }
    this.R = r.R[i] + (r.R[i + 1] - r.R[i]) * t; this.aL = r.aL[i] + (r.aL[i + 1] - r.aL[i]) * t; this.aR = r.aR[i] + (r.aR[i + 1] - r.aR[i]) * t;
    this.rL = r.railL[i] + (r.railL[i + 1] - r.railL[i]) * t; this.rR = r.railR[i] + (r.railR[i + 1] - r.railR[i]) * t; this.s = r.S[i] + (r.S[i + 1] - r.S[i]) * t; this.e = e; return this;
  }
  /** Surface point at angle ph, `inset` toward the axis, `out` metres along the tangent of increasing ph; n = normal toward the axis. */
  at(ph: number, inset: number, out: number, p: number[], n: number[]) {
    const c = Math.cos(ph), s = Math.sin(ph), d = this.R - inset, up = this.R - d * c + out * s, rt = d * s + out * c;
    for (let k = 0; k < 3; k++) { p[k] = this.P[k] + this.U[k] * up + this.N[k] * rt; n[k] = this.U[k] * c - this.N[k] * s; }
  }
}
/** A Kit that remembers normals, so that every face can be wound to be seen from its lit side: the software renderer dims faces seen from behind. */
export class FaceKit extends Kit {
  private nor: number[] = [];
  w(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: RGB, m = 1, sh = 1): number { const i = super.w(x, y, z, nx, ny, nz, c, m, sh), a = this.nor; a[3 * i] = nx; a[3 * i + 1] = ny; a[3 * i + 2] = nz; return i; }
  /** sign -1: for models drawn through mirrored matrices (X right, Y up, Z forward is a left-handed frame). */
  face(sign = 1): this {
    const { pos, idx } = this.g, a = this.nor; for (let t = 0; t < idx.length; t += 3) { const i = 3 * idx[t], j = 3 * idx[t + 1], k = 3 * idx[t + 2], ux = pos[j] - pos[i], uy = pos[j + 1] - pos[i + 1], uz = pos[j + 2] - pos[i + 2], vx = pos[k] - pos[i], vy = pos[k + 1] - pos[i + 1], vz = pos[k + 2] - pos[i + 2];
      if (sign * ((uy * vz - uz * vy) * (a[i] + a[j] + a[k]) + (uz * vx - ux * vz) * (a[i + 1] + a[j + 1] + a[k + 1]) + (ux * vy - uy * vx) * (a[i + 2] + a[j + 2] + a[k + 2])) < 0) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; } } return this;
  }
}
const cut = new Cut(), p = [0, 0, 0], n = [0, 0, 0];
/** Sample index (fractional) at arc length s. */
export const at = (r: Ribbon, s: number) => { let lo = 0, hi = r.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.S[m] <= s) lo = m; else hi = m; } return lo + (s - r.S[lo]) / (r.S[hi] - r.S[lo] || 1); };
const clampX = (r: Ribbon, s: number, x: number) => { const e = Math.max(0, Math.min(r.n - 1, Math.round(at(r, s)))); return Math.max(-r.aL[e] * r.R[e], Math.min(r.aR[e] * r.R[e], x)); };

/** Flat paint on the surface: corners are [metres forward of sample e, metres right of the bottom]. */
export function decal(kit: Kit, r: Ribbon, e: number, pts: [number, number][], c: RGB, inset = 0.05, m = 1) {
  const f = kit.g.pos.length / 3; for (const [fw, x] of pts) { cut.set(r, e + fw); cut.at(x / cut.R, inset, 0, p, n); kit.w(p[0], p[1], p[2], n[0], n[1], n[2], c, m); }
  for (let i = 2; i < pts.length; i++) kit.g.tri(f, f + i - 1, f + i);
}
/** Upright frame at a sample: X = right, Y = up, Z = forward; returns distances from the bottom to both edges and the lowest edge height. */
export function upright(kit: Kit, r: Ribbon, e: number): { L: number; R: number; y: number } {
  cut.set(r, e); const l = Math.hypot(cut.T[0], cut.T[2]) || 1, fx = cut.T[0] / l, fz = cut.T[2] / l, X: Vec3 = [-fz, 0, fx]; kit.frame([cut.P[0], cut.P[1], cut.P[2]], X, [0, 1, 0], [fx, 0, fz]);
  const d: number[] = []; let y = 1e9; for (const s of [-1, 1]) { cut.at(s < 0 ? -cut.aL : cut.aR, 0, LIP * s, p, n); d.push(Math.abs((p[0] - cut.P[0]) * X[0] + (p[2] - cut.P[2]) * X[2])); y = Math.min(y, p[1] - cut.P[1]); }
  return { L: d[0], R: d[1], y };
}
type Tint = RGB | ((i: number, j: number) => RGB);
/** Painted rectangle s0..s1 by x0..x1 that follows the surface. Colours may change per cell: i along, j across. */
function area(kit: Kit, r: Ribbon, s0: number, s1: number, x0: number, x1: number, c: Tint, inset = 0.07, ds = 2, dx = 1.5) {
  const e0 = Math.max(0, Math.min(r.n - 1, Math.round(at(r, s0)))), ni = Math.max(1, Math.round((s1 - s0) / ds)), nj = Math.max(1, Math.ceil((x1 - x0) / Math.min(dx, r.R[e0] * 0.16) - 0.01));
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const f = kit.g.pos.length / 3, col = typeof c === 'function' ? c(i, j) : c; for (let q = 0; q < 4; q++) put(kit, r, s0 + ((s1 - s0) * (i + (q === 1 || q === 2 ? 1 : 0))) / ni, x0 + ((x1 - x0) * (j + (q > 1 ? 1 : 0))) / nj, inset, col); kit.g.quad(f, f + 1, f + 2, f + 3); }
}
function put(kit: Kit, r: Ribbon, s: number, x: number, inset: number, c: RGB, m = 1) { cut.set(r, at(r, s)); cut.at(x / cut.R, inset, 0, p, n); return kit.w(p[0], p[1], p[2], n[0], n[1], n[2], c, m); }
/** Local frame lying on the surface at (s, x): X right, Y up, Z forward. */
function lay(kit: Kit, r: Ribbon, s: number, x: number, lift = 0) {
  cut.set(r, at(r, s)); const ph = x / cut.R, c = Math.cos(ph), q = Math.sin(ph); cut.at(ph, lift, 0, p, n);
  kit.frame([p[0], p[1], p[2]], [cut.N[0] * c + cut.U[0] * q, cut.N[1] * c + cut.U[1] * q, cut.N[2] * c + cut.U[2] * q], [n[0], n[1], n[2]], [cut.T[0], cut.T[1], cut.T[2]]);
}
/** Ring or disc painted on the surface round (s, x). */
function disc(kit: Kit, r: Ribbon, s: number, x: number, radii: number[], seg: number, c: (ring: number, k: number) => RGB, inset = 0.08) {
  for (let q = 0; q + 1 < radii.length; q++) for (let k = 0; k < seg; k++) {
    const a = (k / seg) * 6.28319, b = ((k + 1) / seg) * 6.28319, f = kit.g.pos.length / 3, col = c(q, k); for (const [rr, an] of [[radii[q], a], [radii[q + 1], a], [radii[q + 1], b], [radii[q], b]]) put(kit, r, s + Math.cos(an) * rr, x + Math.sin(an) * rr, inset, col); kit.g.quad(f, f + 1, f + 2, f + 3);
  }
}
/** Hoop standing across the way in the current upright frame: half width W, height H above y, from angle a0 to a1 (0 = right foot, PI = left foot). */
function arch(kit: Kit, W: number, H: number, y: number, z0: number, z1: number, th: number, a0: number, a1: number, seg: number, c: Tint) {
  for (let i = 0; i < seg; i++) {
    const a = a0 + ((a1 - a0) * i) / seg, b = a0 + ((a1 - a0) * (i + 1)) / seg, q = (t: number, o: number, z: number): Vec3 => [Math.cos(t) * (W + o), y + Math.sin(t) * (H + o), z], col = typeof c === 'function' ? c(i, 0) : c;
    kit.poly([q(a, th, z0), q(a, th, z1), q(b, th, z1), q(b, th, z0)], col); kit.poly([q(a, 0, z0), q(b, 0, z0), q(b, 0, z1), q(a, 0, z1)], col, 0.82);
    kit.poly([q(a, 0, z0), q(a, th, z0), q(b, th, z0), q(b, 0, z0)], col); kit.poly([q(a, 0, z1), q(b, 0, z1), q(b, th, z1), q(a, th, z1)], col);
  }
}
/** The ribbon an obstacle stands on: sample, arc length and arc offset. */
const where = (track: Track, o: Obstacle) => {
  let b = 1e9, r = track.ribbons[0], e = 0, s = 0, x = 0;
  for (const q of track.ribbons) for (let i = 0; i < q.n; i++) {
    const a = 3 * i, px = o.pos[0] - q.P[a], py = o.pos[1] - q.P[a + 1], pz = o.pos[2] - q.P[a + 2]; if (px * px + py * py + pz * pz > 900) continue; const f = px * q.T[a] + py * q.T[a + 1] + pz * q.T[a + 2]; if (Math.abs(f) > 1.2) continue;
    const lx = px * q.N[a] + py * q.N[a + 1] + pz * q.N[a + 2], ly = px * q.U[a] + py * q.U[a + 1] + pz * q.U[a + 2] - q.R[i], ph = Math.atan2(lx, -ly), d = Math.abs(q.R[i] - Math.hypot(lx, ly)) + Math.max(0, ph - q.aR[i], -ph - q.aL[i]) * q.R[i] + Math.abs(f) * 0.1; if (d < b) { b = d; r = q; e = i; s = q.S[i] + f; x = ph * q.R[i]; }
  }
  return { r, e, s, x };
};
const PIVOT = 6; // hammer pivot above its ball
const cannonHoop = (d: { L: number; R: number; y: number }) => { const W = (d.L + d.R) / 2 + 0.35; return { W, H: Math.max(3.6, Math.min(5.2, W * 0.8)), x: (d.R - d.L) / 2, y: d.y }; };

/** ---- fixed parts ---- */
export function gadgetMesh(track: Track, kit: Kit, pal: Palette) {
  for (const o of track.obstacles) {
    const on = () => { kit.frame([...o.pos], [...o.right], [...o.up], [...o.fwd]); };
    if (o.kind === 'hammer') {
      const { r, e } = where(track, o), d = upright(kit, r, e), H = o.pos[1] - kit.o[1] + o.h + PIVOT; for (const x of [-d.L - 0.4, d.R + 0.4]) kit.lathe([[0.28, d.y - 0.8], [0.28, H + 0.5]], 6, pal.arm, true, true, x, 0); kit.box(-d.L - 0.6, H - 0.1, -0.3, d.R + 0.6, H + 0.5, 0.3, pal.armTip, '');
    } else if (o.kind === 'piston') { // striped collar round the hole
      on(); const N = 12; for (let k = 0; k < N; k++) { const a = (k / N) * 6.28319, b = ((k + 1) / N) * 6.28319, q = (t: number, rr: number, y: number): Vec3 => [Math.cos(t) * rr, y, Math.sin(t) * rr], c = k & 1 ? HZ : INK, r0 = o.r + 0.05, r1 = o.r + 0.4; kit.poly([q(a, r0, 0.13), q(b, r0, 0.13), q(b, r1, 0.06), q(a, r1, 0.06)], c); }
      kit.poly(Array.from({ length: 12 }, (_, k): Vec3 => [Math.cos((k / 12) * 6.28319) * r0(o), 0.05, Math.sin((k / 12) * 6.28319) * r0(o)]), dim(INK, 0.7));
    } else if (o.kind === 'slider') { // slot with a rail on each side and a buffer at each end
      const { r, s: c, x } = where(track, o), L = o.len + 0.4, x0 = clampX(r, c, x - L), x1 = clampX(r, c, x + L); area(kit, r, c - 0.3, c + 0.3, x0, x1, dim(INK, 0.6), 0.07, 2, 1);
      for (const z of [-0.42, 0.42]) area(kit, r, c + z - 0.12, c + z + 0.12, x0, x1, (_, k) => (k & 1 ? HZ : INK), 0.12, 2, 0.8); for (const q of [x0 + 0.1, x1 - 0.1]) { lay(kit, r, c, q); kit.box(-0.18, -0.1, -0.6, 0.18, 0.4, 0.6, HZ); }
    } else if (o.kind === 'windmill') { // two posts and an axle behind the blades
      const { r, e } = where(track, o), d = upright(kit, r, e), hub: Vec3 = [o.pos[0] + o.up[0] * o.h, o.pos[1] + o.up[1] * o.h, o.pos[2] + o.up[2] * o.h], H = hub[1] - kit.o[1], z = 0.75;
      for (const x of [-d.L - 0.45, d.R + 0.45]) { kit.lathe([[0.42, d.y - 0.9], [0.42, 0.9], [0.3, 0.9], [0.3, H + 0.5]], 7, [pal.arm, pal.arm, pal.armTip], true, true, x, z); kit.ball(x, H + 0.75, z, 0.42, 7, 4, pal.arm); }
      kit.box(-d.L - 0.45, H - 0.2, z - 0.2, d.R + 0.45, H + 0.2, z + 0.2, pal.arm, ''); on(); kit.box(-0.3, o.h - 0.3, 0.1, 0.3, o.h + 0.3, 0.9, pal.armTip, '');
    } else if (o.kind === 'flipper') { on(); kit.lathe([[0.85, -0.05], [0.8, 0.1], [0.5, 0.16]], 10, [IRON, HZ]); }
  }
  for (const a of track.pads) patch(track, kit, pal, a);
}
const r0 = (o: Obstacle) => o.r + 0.05;

function patch(track: Track, kit: Kit, pal: Palette, a: Pad) {
  const r = track.ribbons[a.ribbon], len = a.s1 - a.s0, mid = (a.s0 + a.s1) / 2, x0 = clampX(r, mid, a.x0), x1 = clampX(r, mid, a.x1), w = x1 - x0, xm = (x0 + x1) / 2; if (w < 0.2) return;
  if (!a.kind || a.kind === 'boost') { // glowing chevrons
    const nb = Math.max(2, Math.round(len / 1.1)), nx = 2 * Math.max(1, Math.ceil(w / 2 / 1.5)); kit.glow = true;
    for (let b = 0; b < nb; b++) for (let k = 0; k < nx; k++) { const xa = x0 + (w * k) / nx, xb = x0 + (w * (k + 1)) / nx, v = (x: number, t: number) => { const u = Math.abs((2 * (x - x0)) / w - 1); return a.s0 + Math.min(len, Math.max(0, (t / nb) * len + (1 - u) * 1.2 * (t === 0 ? 0 : 1))); };
      const f = kit.g.pos.length / 3; for (const [x, t] of [[xa, b], [xa, b + 1], [xb, b + 1], [xb, b]]) put(kit, r, v(x, t), x, 0.09, pal.pad[b & 1]); kit.g.quad(f, f + 1, f + 2, f + 3); }
    kit.glow = false; return;
  }
  if (a.kind === 'mud') {
    const rnd = rng(hash(track.id) + Math.round(a.s0 * 7 + a.x0)), rows = Math.max(3, Math.round(len / 1.2)), L: number[] = [], R: number[] = [], A: RGB = [104, 62, 34], B: RGB = [140, 88, 50], W = Math.min(0.9, w * 0.2);
    for (let i = 0; i <= rows; i++) { const end = Math.min(i, rows - i) < 1 ? w * 0.22 : 0; L.push(x0 + end + rnd() * W); R.push(x1 - end - rnd() * W); }
    for (const [grow, c, h] of [[0, B, 0.06], [0.28, A, 0.09]] as [number, RGB, number][]) for (let i = 0; i < rows; i++) for (let j = 0, nj = Math.max(1, Math.ceil(w / 1.8)); j < nj; j++) { const f = kit.g.pos.length / 3; for (let q = 0; q < 4; q++) { const y = i + (q === 1 || q === 2 ? 1 : 0), t = (j + (q > 1 ? 1 : 0)) / nj; put(kit, r, a.s0 + Math.max(grow, Math.min(len - grow, (len * y) / rows)), L[y] + grow + (R[y] - L[y] - 2 * grow) * t, h, c); } kit.g.quad(f, f + 1, f + 2, f + 3); }
    for (let k = 0; k < Math.min(8, (len * w) / 9); k++) { const s = a.s0 + len * (0.15 + rnd() * 0.7), x = x0 + w * (0.2 + rnd() * 0.6), rr = 0.3 + rnd() * 0.4; disc(kit, r, s, x, [0, rr], 7, () => dim(A, 0.72), 0.11); }
    for (let k = 0; k < 4; k++) { const s = a.s0 + (k < 2 ? -0.5 : len + 0.5) + rnd() - 0.5, x = x0 + w * (0.15 + rnd() * 0.7); if (s > 0.5 && s < r.S[r.n - 1] - 0.5) disc(kit, r, s, x, [0, 0.2 + rnd() * 0.2], 6, () => B, 0.07); }
    return;
  }
  if (a.kind === 'wind') { // pale lane with sideways arrows, and fans along the side it blows from
    const dir = Math.sign(a.accel) || 1, c: RGB = [214, 240, 252]; area(kit, r, a.s0, a.s0 + 0.35, x0, x1, c); area(kit, r, a.s1 - 0.35, a.s1, x0, x1, c);
    for (let s = a.s0 + 2; s < a.s1 - 1; s += 4) for (let x = x0 + 1.4; x < x1 - 1; x += 3.2) for (const k of [-1, 1]) { const f = kit.g.pos.length / 3; for (const [f0, g] of [[0, 0.55], [0, 0.1], [0.9 * k, -0.65], [0.9 * k, -0.2]]) put(kit, r, s + f0, x + g * dir, 0.07, c); kit.g.quad(f, f + 1, f + 2, f + 3); }
    fans(a, r, x0, x1, (s, side) => { const d = upright(kit, r, at(r, s)), x = side * ((side < 0 ? d.L : d.R) + 1.5), y = d.y + 1.7; kit.lathe([[0.3, d.y - 1.2], [0.18, y - 1]], 6, IRON, false, true, x, 0); kit.box(Math.min(x, x - side * 1.5), d.y - 0.75, -0.2, Math.max(x, x - side * 1.5), d.y - 0.4, 0.2, IRON, '');
      const o = [...kit.o] as Vec3, X = kit.X; kit.frame([o[0] + X[0] * x, o[1] + y, o[2] + X[2] * x], [0, 1, 0], [-side * X[0], 0, -side * X[2]], kit.Z).lathe([[0.8, -0.5], [1.25, -0.3], [1.25, 0.35], [1.12, 0.35], [1.12, -0.25]], 10, [pal.post[0], pal.post[0], WHITE, IRON], false); });
    return;
  }
  if (a.kind === 'bounce') { // blue padded frame, dark sprung mat, target
    const b = Math.min(0.5, w * 0.16), c: RGB = [38, 118, 232], c2: RGB = [120, 196, 255]; area(kit, r, a.s0, a.s1, x0, x1, INK, 0.07);
    for (const [s0, s1, q0, q1] of [[a.s0, a.s0 + b, x0, x1], [a.s1 - b, a.s1, x0, x1], [a.s0 + b, a.s1 - b, x0, x0 + b], [a.s0 + b, a.s1 - b, x1 - b, x1]]) area(kit, r, s0, s1, q0, q1, (i, j) => ((i + j) & 1 ? c2 : c), 0.17, 1.2, 1.2);
    const g = b + 0.14; for (const [s0, s1, q0, q1] of [[a.s0 + g, a.s0 + g + 0.1, x0 + g, x1 - g], [a.s1 - g - 0.1, a.s1 - g, x0 + g, x1 - g]]) area(kit, r, s0, s1, q0, q1, WHITE, 0.1); disc(kit, r, mid, xm, [0, Math.min(w, len) * 0.09], 10, () => WHITE, 0.1); return;
  }
  if (a.kind === 'belt') { area(kit, r, a.s0, a.s1, x0, x1, IRON, 0.07); for (const [q0, q1] of [[x0, x0 + 0.22], [x1 - 0.22, x1]]) area(kit, r, a.s0, a.s1, q0, q1, STEEL, 0.13); for (const s of [a.s0, a.s1 - 0.45]) { area(kit, r, s, s + 0.45, x0, x1, STEEL, 0.12); area(kit, r, s + 0.16, s + 0.29, x0, x1, dim(STEEL, 0.6), 0.135); } return; }
  if (a.kind === 'spin') { const R = Math.min(len, a.x1 - a.x0) / 2, c = a.accel >= 0 ? SPIN[0] : SPIN[1]; disc(kit, r, mid, (a.x0 + a.x1) / 2, [0, R * 0.4, R * 0.75, R - 0.3, R], 22, (q, k) => (q === 3 ? (k & 1 ? STEEL : INK) : c), 0.08); return; }
  if (a.kind === 'trap') { // hazard border round a real hole (see holes()) with a dark shaft under it
    const b = 0.42, st: Tint = (i, j) => ((i + j) & 1 ? HZ : INK); for (const [s0, s1, q0, q1] of [[a.s0 - b, a.s0, x0 - b, x1 + b], [a.s1, a.s1 + b, x0 - b, x1 + b], [a.s0, a.s1, x0 - b, x0], [a.s0, a.s1, x1, x1 + b]]) area(kit, r, Math.max(0.02, s0), s1, clampX(r, mid, q0), clampX(r, mid, q1), st, 0.06, 0.7, 0.7);
    kit.glow = true; const D = 1.5, ns = Math.max(1, Math.round(len / 2)), nx = Math.max(1, Math.ceil(w / 1.5)), up: RGB = [96, 74, 60], lo: RGB = [14, 12, 18];
    const wall = (m: number, f: (t: number) => [number, number]) => { for (let k = 0; k < m; k++) { const q = kit.g.pos.length / 3; for (const [t, h, c] of [[k, 0.02, up], [k + 1, 0.02, up], [k + 1, -D, lo], [k, -D, lo]] as [number, number, RGB][]) { const [s, x] = f(t / m); put(kit, r, s, x, h, c); } kit.g.quad(q, q + 1, q + 2, q + 3); } };
    wall(ns, (t) => [a.s0 + len * t, x0]); wall(ns, (t) => [a.s0 + len * t, x1]); wall(nx, (t) => [a.s0, x0 + w * t]); wall(nx, (t) => [a.s1, x0 + w * t]); area(kit, r, a.s0, a.s1, x0, x1, lo, -D); kit.glow = false; return;
  }
  // cannon: a sawn-open barrel, hoops round it, countdown lamps on the muzzle
  area(kit, r, a.s0, a.s1, x0, x1, (i) => (i & 1 ? IRON : dim(IRON, 0.8)), 0.13, 1); kit.glow = true;
  for (let k = 0, m = Math.max(2, Math.floor(len / 2)); k < m; k++) for (const g of [-1, 1]) { const f = kit.g.pos.length / 3, s = a.s0 + (len * (k + 0.35)) / m, hw = Math.min(1.5, w * 0.3); for (const [f0, x] of [[0.8, 0], [0.25, 0], [-0.55, hw * g], [0, hw * g]]) put(kit, r, s + f0, xm + x, 0.17, k === m - 1 ? RED : HZ); kit.g.quad(f, f + 1, f + 2, f + 3); } kit.glow = false;
  const nr = Math.max(2, Math.round(len / 2.2)); kit.soft = 0.4;
  for (let k = 0; k <= nr; k++) { // each stave runs from one hoop to just before the next
    const s = a.s0 + (len * k) / nr, last = k === nr, d = upright(kit, r, at(r, s)), g = cannonHoop(d); kit.o = [kit.o[0] + kit.X[0] * g.x, kit.o[1], kit.o[2] + kit.X[2] * g.x];
    if (!last) for (const [q0, q1] of [[-0.12, 1.02], [Math.PI + 0.12, Math.PI - 1.02]]) arch(kit, g.W, g.H, g.y, 0, len / nr, 0.25, q0, q1, 4, IRON);
    if (last) arch(kit, g.W - 0.1, g.H - 0.1, g.y, -0.6, 0.5, 0.75, -0.12, Math.PI + 0.12, 14, (i) => (i & 1 ? RED : dim(RED, 0.86))); else if (k === 0 || (nr > 2 && k === nr >> 1)) arch(kit, g.W + 0.05, g.H + 0.05, g.y, -0.3, 0.3, 0.42, -0.12, Math.PI + 0.12, 12, HZ);
  }
  kit.soft = 0;
}
const SPIN: [RGB, RGB] = [[246, 104, 160], [96, 120, 240]];
/** Where the fans of a wind patch stand: calls back with arc length and side (-1 left, 1 right). */
function fans(a: Pad, r: Ribbon, x0: number, x1: number, f: (s: number, side: number) => void) { const m = Math.max(1, Math.min(4, Math.round((a.s1 - a.s0) / 7))), side = a.accel > 0 ? -1 : 1; for (let k = 0; k < m; k++) f(a.s0 + ((a.s1 - a.s0) * (k + 0.5)) / m, side); }

/** Cut the trapdoors of ribbon r out of its freshly built chunks. */
export function holes(track: Track, r: Ribbon, out: MeshChunk[], from: number) {
  for (const a of track.pads) if (a.kind === 'trap' && a.ribbon === r.id) {
    const mid = (a.s0 + a.s1) / 2, x0 = clampX(r, mid, a.x0), x1 = clampX(r, mid, a.x1), e0 = Math.max(0, Math.floor(at(r, a.s0)) - 10), e1 = Math.min(r.n - 2, Math.ceil(at(r, a.s1)) + 10), m = Math.round(at(r, mid)); if (x1 - x0 < 0.3) continue;
    for (let q = from; q < out.length; q++) { const c = out[q], reach = c.rad + (a.s1 - a.s0) / 2 + x1 - x0 + 2; if ((c.cx - r.P[3 * m]) ** 2 + (c.cy - r.P[3 * m + 1]) ** 2 + (c.cz - r.P[3 * m + 2]) ** 2 < reach * reach) out[q] = pierce(c, r, e0, e1, a.s0, a.s1, x0, x1); }
  }
}
function pierce(c: MeshChunk, r: Ribbon, e0: number, e1: number, s0: number, s1: number, x0: number, x1: number): MeshChunk {
  const N = c.pos.length / 3, F = new Float32Array(N).fill(NaN), X = new Float32Array(N), H = new Float32Array(N);
  for (let v = 0; v < N; v++) for (let e = e0; e <= e1; e++) {
    const a = 3 * e, b = a + 3, x = c.pos[3 * v], y = c.pos[3 * v + 1], z = c.pos[3 * v + 2], d0 = (x - r.P[a]) * r.T[a] + (y - r.P[a + 1]) * r.T[a + 1] + (z - r.P[a + 2]) * r.T[a + 2]; if (d0 < -1e-3 || d0 > 3) continue;
    const d1 = (x - r.P[b]) * r.T[b] + (y - r.P[b + 1]) * r.T[b + 1] + (z - r.P[b + 2]) * r.T[b + 2]; if (d1 > 1e-3) continue; const u = Math.max(0, d0) / (Math.max(0, d0) - Math.min(0, d1) || 1); cut.set(r, e + u);
    const px = x - cut.P[0], py = y - cut.P[1], pz = z - cut.P[2], lx = px * cut.N[0] + py * cut.N[1] + pz * cut.N[2], ly = px * cut.U[0] + py * cut.U[1] + pz * cut.U[2] - cut.R, d = Math.hypot(lx, ly); if (cut.R - d < -2 || cut.R - d > 3) continue;
    F[v] = cut.s; X[v] = Math.atan2(lx, -ly) * cut.R; H[v] = cut.R - d; break;
  }
  const pos = Array.from(c.pos), col = Array.from(c.col), idx: number[] = []; let hit = false;
  type V = [number, number, number]; // vertex id, s, x
  const split = (poly: V[], k: 1 | 2, lim: number, sg: number): [V[], V[]] => { // part beyond the limit, and the rest
    const A: V[] = [], B: V[] = []; for (let i = 0; i < poly.length; i++) { const u = poly[i], w = poly[(i + 1) % poly.length], du = (u[k] - lim) * sg, dw = (w[k] - lim) * sg; if (du >= 0) A.push(u); if (du <= 0) B.push(u); if (du * dw < 0) { const t = du / (du - dw), id = pos.length / 3; for (let q = 0; q < 3; q++) pos.push(pos[3 * u[0] + q] + (pos[3 * w[0] + q] - pos[3 * u[0] + q]) * t); for (let q = 0; q < 4; q++) col.push(col[4 * u[0] + q] + (col[4 * w[0] + q] - col[4 * u[0] + q]) * t); const m: V = [id, u[1] + (w[1] - u[1]) * t, u[2] + (w[2] - u[2]) * t]; A.push(m); B.push(m); } } return [A, B]; };
  for (let t = 0; t < c.idx.length; t += 3) {
    const v = [c.idx[t], c.idx[t + 1], c.idx[t + 2]], f = v.map((i) => F[i]), x = v.map((i) => X[i]);
    if (f.some(Number.isNaN) || Math.max(...f) <= s0 || Math.min(...f) >= s1 || Math.max(...x) <= x0 || Math.min(...x) >= x1 || Math.max(...v.map((i) => H[i])) > 0.35) { idx.push(...v); continue; }
    hit = true; let rest: V[] = v.map((i): V => [i, F[i], X[i]]); for (const [k, lim, sg] of [[1, s0, -1], [1, s1, 1], [2, x0, -1], [2, x1, 1]] as [1 | 2, number, number][]) { const [keep, r2] = split(rest, k, lim, sg); for (let i = 2; i < keep.length; i++) idx.push(keep[0][0], keep[i - 1][0], keep[i][0]); rest = r2; if (rest.length < 3) break; }
  }
  return hit ? { ...c, pos: Float32Array.from(pos), col: Uint8Array.from(col), idx: Uint32Array.from(idx) } : c;
}

/** ---- the start: lanes, numbers and the sill the flaps hang on ---- */
const FONT = ['010110010010111', '111001111100111', '111001011001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111', '111101101101111']; // 1..9, 0
/** Lamp positions of the start arch, left by the mesh builder for draw(). */
export const START_LAMPS = new WeakMap<Track, Float32Array>();
export function startFloor(track: Track, kit: Kit, pal: Palette) {
  const r = track.ribbons[0], g = START.gate, n0 = MAX_PLAYERS, w = START.lane, L = (-n0 * w) / 2; if (r.S[r.n - 1] < g + 3) return;
  for (let c = 0; c < n0; c++) area(kit, r, 0.15, g, L + c * w, L + (c + 1) * w, c & 1 ? pal.post[1] : mix(pal.post[1], WHITE, 0.45), 0.045, 2, 2); // the holding bay
  for (let c = 0; c <= n0; c++) area(kit, r, 0.15, g + 5, L + c * w - 0.06, L + c * w + 0.06, WHITE, 0.075, 1.6);
  for (let c = 0; c < n0; c++) { const t = String(c + 1), px = c < 9 ? 0.18 : 0.135, pz = 0.27, wide = t.length * 4 - 1; for (let d = 0; d < t.length; d++) { const f = FONT[(+t[d] + 9) % 10]; for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { if (f[y * 3 + x] !== '1') continue; let e = x; while (e < 2 && f[y * 3 + e + 1] === '1') e++; const X = L + (c + 0.5) * w + (d * 4 + x - wide / 2) * px, s = 2.35 - y * pz; area(kit, r, s - pz, s, X, X + (e - x + 1) * px, INK, 0.085); x = e; } } }
  area(kit, r, g - 0.1, g + 0.12, L, -L, INK, 0.1, 1); for (const x of [L - 0.12, -L + 0.12]) { lay(kit, r, g, x); kit.box(-0.14, -0.1, -0.3, 0.14, 1.25, 0.3, RED, 'y', WHITE); }
}
/** How far the start flaps stand up: 1 = upright, 0 = flat on the floor. They slap down and rattle once. */
const flapUp = (t: number | undefined) => { if (t === undefined || t > 0.42) return 0; if (t <= 0) return 1; const k = t / 0.16; return k < 1 ? 1 - k * k : 0.12 * Math.sin(((t - 0.16) / 0.26) * Math.PI); };

/** ---- moving parts: unit models stretched by each one's matrix ---- */
const M = { peg: 0, bumper: 1, bar: 2, hub: 3, ball: 4, rod: 5, piston: 6, slider: 7, mill: 8, flipper: 9, slat: 10, slatBack: 11, wedge: 12, door: 13, streak: 14, fan: 15, bubble: 16, ring: 17, off: 18, red: 19, amber: 20, green: 21, flapA: 22, flapB: 23 };
const CAP = 270; // at most this many instances a frame
interface Spot { r: Ribbon; a: Pad; x0: number; x1: number; c: Vec3; far: number; seed: number; fan: Float32Array; lamps: Float32Array }

export function obstacleModels(themeId: ThemeId): { models: ModelMesh[]; draw(track: Track, timeSec: number, out: ModelDraw[], startCount: number, eye: Vec3, modelBase?: number, raceTime?: number): number } {
  const pal = PALETTES[themeId], models: ModelMesh[] = [], make = (f: (k: Kit) => void, sign = -1) => { const k = new FaceKit(themeId); k.foot = 0.72; f(k); models.push(k.face(sign).g.model()); }, TAU = Math.PI * 2;
  if (themeId === 'snow') make((k) => { k.lathe([[0.8, -0.05], [0.7, 0.75]], 6, [122, 82, 52], false); const g: RGB[] = [[46, 125, 84], [60, 146, 98], [240, 248, 255]]; k.lathe([[2.5, 0.5], [1.1, 1.25], [1.9, 1.15], [0.8, 1.85], [1.3, 1.75], [0, 2.7]], 7, [g[0], g[0], g[1], g[1], g[2], g[2]]); }); // on the slopes a post is a pine
  else make((k) => k.lathe([[1, -0.08], [1, 0.62], [1, 0.84], [0.66, 0.97], [0, 1]], 8, [pal.peg, pal.pegCap, pal.pegCap, pal.pegCap])); // r=1 h=1
  make((k) => k.lathe([[1.0, -0.08], [1.0, 0.28], [0.9, 0.34], [0.9, 0.6], [1.0, 0.66], [1.0, 0.86], [0.72, 1], [0, 1.02]], 10, [pal.bumper, pal.bumper, pal.bumperCap, pal.bumper, pal.bumper, pal.bumperCap, pal.bumper]));
  /** Round bar along X in coloured lengths, half thickness 1 in Y and Z. */
  const bar = (k: Kit, parts: [number, number, RGB][], end: RGB) => {
    for (const [a, b, c] of parts) { const n8 = 6, f = k.g.pos.length / 3; for (const x of [a, b]) for (let i = 0; i <= n8; i++) { const t = (i / n8) * TAU, y = Math.sin(t), z = Math.cos(t); k.l(x, y, z, 0, y, z, c, 0.8 + 0.16 * y); } for (let i = 0; i < n8; i++) k.g.quad(f + i, f + i + n8 + 1, f + i + n8 + 2, f + i + 1); }
    for (const x of [parts[0][0], parts[parts.length - 1][1]]) { const v: Vec3[] = []; for (let i = 0; i < 6; i++) v.push([x, Math.sin((i / 6) * TAU), Math.cos((i / 6) * TAU)]); if (x > 0) v.reverse(); k.poly(v, end); }
  };
  make((k) => bar(k, [[-1, -0.72, pal.armTip], [-0.72, 0.72, pal.arm], [0.72, 1, pal.armTip]], dim(pal.armTip, 0.9)));
  make((k) => k.lathe([[0.75, -0.05], [0.7, 0.3], [0.4, 0.4], [0.4, 0.95], [0.62, 1], [0.5, 1.3], [0, 1.42]], 8, [pal.armTip, pal.armTip, pal.arm, pal.armTip, pal.armTip, pal.arm])); // hub, scaled by h in Y
  make((k) => k.ball(0, 0, 0, 1, 10, 6, [pal.ball, pal.ball, pal.ballBand, pal.ballBand, pal.ball, pal.ball]));
  make((k) => k.lathe([[1, 0], [1, 1]], 5, pal.armTip, false));
  make((k) => k.lathe([[0.86, 0], [0.86, 0.5], [0.86, 0.72], [1, 0.74], [1, 0.93], [0.82, 1], [0, 1.01]], 10, [STEEL, WHITE, STEEL, RED, mix(RED, WHITE, 0.2), mix(RED, WHITE, 0.35)])); // piston: steel shaft, red cap
  make((k) => { k.lathe([[1, 0.1], [1, 0.3], [0.82, 0.34], [0.82, 0.72], [1, 0.76], [0.94, 0.94], [0.5, 1], [0, 1]], 10, [HZ, INK, HZ, INK, HZ, HZ, INK]); for (const s of [-1, 1]) k.poly([[0.34 * s, 1.03, -0.28], [0.34 * s, 1.03, 0.28], [0.72 * s, 1.03, 0]], WHITE); }); // slider, arrows on top
  make((k) => { for (let q = 0; q < 4; q++) { // windmill: four sails and a hub, radius 1 in X and Y, metres in Z
    const c = Math.cos((q * Math.PI) / 2), s = Math.sin((q * Math.PI) / 2), P = (a: number, b: number, z: number): Vec3 => [a * c - b * s, a * s + b * c, z], col = q & 1 ? WHITE : pal.ball, sail = (a: number, b: number, w0: number, w1: number, cc: RGB) => { for (const z of [-0.12, 0.12]) k.poly(z < 0 ? [P(a, -w0, z), P(a, w0, z), P(b, w1, z), P(b, -w1, z)] : [P(a, -w0, z), P(b, -w1, z), P(b, w1, z), P(a, w0, z)], cc); for (const e of [-1, 1]) k.poly([P(a, w0 * e, -0.12), P(b, w1 * e, -0.12), P(b, w1 * e, 0.12), P(a, w0 * e, 0.12)], dim(cc, 0.8)); };
    sail(0.05, 0.24, 0.035, 0.035, pal.arm); sail(0.24, 0.78, 0.08, 0.11, col); sail(0.78, 1.03, 0.11, 0.12, q & 1 ? pal.ball : HZ); k.poly([P(1.03, -0.12, -0.12), P(1.03, 0.12, -0.12), P(1.03, 0.12, 0.12), P(1.03, -0.12, 0.12)], dim(col, 0.8)); }
    const h: Vec3[] = []; for (let i = 0; i < 8; i++) h.push([Math.cos((i / 8) * TAU) * 0.13, Math.sin((i / 8) * TAU) * 0.13, -0.3]); for (let i = 0; i < 8; i++) { const a = h[i], b = h[(i + 1) % 8]; k.poly([a, b, [b[0], b[1], 0.2], [a[0], a[1], 0.2]], HZ); } k.poly(h, pal.armTip); });
  make((k) => { // flipper: hinge at 0, tip at 1; Y and Z in bar radii
    const side = (y: number, g: number): Vec3[] => { const v: Vec3[] = []; for (let i = 0; i <= 5; i++) { const t = Math.PI / 2 + (i / 5) * Math.PI; v.push([Math.cos(t) * 0.12 * g, y, Math.sin(t) * 1.75 * g]); } for (let i = 0; i <= 4; i++) { const t = -Math.PI / 2 + (i / 4) * Math.PI; v.push([0.95 + Math.cos(t) * 0.09 * g, y, Math.sin(t) * 1.05 * g]); } return v; };
    const lo = side(-1, 1), hi = side(0.7, 1), top = side(1, 0.86); for (let i = 0; i < lo.length; i++) { const j = (i + 1) % lo.length; k.poly([lo[i], hi[i], hi[j], lo[j]], RED); k.poly([hi[i], top[i], top[j], hi[j]], WHITE); } k.poly(top, WHITE); k.poly([[0.1, 1.04, -0.5], [0.1, 1.04, 0.5], [0.75, 1.04, 0]], RED); k.lathe([[0, 1], [0, 1]], 3, INK, false);
  });
  const slat = (c: RGB) => make((k) => { k.glow = true; for (const e of [-1, 1]) k.poly([[0, 0, 0.55], [0, 0, 0.05], [e * 0.5, 0, -0.5], [e * 0.5, 0, 0]], e < 0 ? c : dim(c, 0.92)); k.glow = false; }); // chevron lying flat, points to +Z
  slat([124, 224, 90]); slat([255, 96, 74]);
  make((k) => { k.soft = 0.6; k.poly([[-0.16, 0, 0], [-0.62, 0, 0.55], [-0.5, 0, 1], [0.5, 0, 1], [0.38, 0, 0.55], [0.16, 0, 0]], WHITE); }); // turntable: one petal of the swirl, outwards along Z
  make((k) => { // trapdoor leaf: hinge along Z at X = 0, one unit wide, Z -0.5..0.5
    const S = 7; for (let i = 0; i < S; i++) { const a = -0.5 + i / S, b = -0.5 + (i + 1) / S, f = (z: number, d: number) => Math.max(-0.5, Math.min(0.5, z + d)), c = i & 1 ? INK : HZ, d = 1 / S / 1; k.poly([[0, 0, a], [0, 0, b], [0.5, 0, f(b, d)], [0.5, 0, f(a, d)]], c); k.poly([[0.5, 0, f(a, d)], [0.5, 0, f(b, d)], [0.985, 0, f(b, 2 * d)], [0.985, 0, f(a, 2 * d)]], c); }
    k.poly([[0, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, -0.5 + 1 / S]], HZ); k.poly([[0.5, 0, -0.5], [0.985, 0, -0.5], [0.985, 0, -0.5 + 2 / S], [0.5, 0, -0.5 + 1 / S]], HZ); k.poly([[0, -0.12, -0.5], [0.985, -0.12, -0.5], [0.985, -0.12, 0.5], [0, -0.12, 0.5]], IRON); k.poly([[0.985, 0, -0.5], [0.985, -0.12, -0.5], [0.985, -0.12, 0.5], [0.985, 0, 0.5]], INK);
  });
  make((k) => { k.glow = true; k.poly([[-0.5, 0, 0], [0.2, 0, 0.5], [0.5, 0, 0], [0.2, 0, -0.5]], [255, 255, 255]); k.poly([[-0.5, 0, 0], [0.2, 0.5, 0], [0.5, 0, 0], [0.2, -0.5, 0]], [236, 246, 255]); k.glow = false; }); // gust, along X
  make((k) => { for (let i = 0; i < 4; i++) { const t = (i / 4) * TAU, P = (a: number, r: number, y: number): Vec3 => [Math.cos(t + a) * r, y, Math.sin(t + a) * r]; k.poly([P(0, 0.15, -0.1), P(-0.18, 1.05, -0.14), P(0.55, 1.05, 0.14), P(0.9, 0.2, 0.1)], i & 1 ? WHITE : pal.ball); } k.ball(0, 0.05, 0, 0.26, 7, 4, HZ); }); // fan, axis Y
  make((k) => k.ball(0, 0, 0, 1, 7, 4, [[128, 80, 46], [128, 80, 46], [150, 98, 60], [176, 124, 82]]));
  make((k) => { k.glow = true; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = ((i + 1) / 12) * TAU; k.poly([[Math.cos(a), 0, Math.sin(a)], [Math.cos(b), 0, Math.sin(b)], [Math.cos(b) * 0.8, 0, Math.sin(b) * 0.8], [Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8]], [150, 225, 255]); } k.glow = false; });
  for (const c of [[58, 58, 70], [255, 62, 52], [255, 196, 48], [84, 236, 110]] as RGB[]) make((k) => { k.glow = c[1] > 58 && c[0] !== 58; k.ball(0, 0, 0, 1, 8, 4, c); k.glow = false; }, 1);
  for (const c of [pal.post[0], mix(pal.post[0], WHITE, 0.25)]) make((k) => { k.soft = 0.55; k.box(-0.56, 0, -0.05, 0.56, 1.02, 0.05, c, '', WHITE); for (const z of [-0.06, 0.06]) k.poly([[-0.4, 0.62, z], [0.4, 0.62, z], [0.4, 0.82, z], [-0.4, 0.82, z]], WHITE); for (const x of [-0.4, 0.4]) k.box(x - 0.1, -0.04, -0.09, x + 0.1, 0.16, 0.09, INK, 'y'); }); // start flap: hinge at 0, one metre tall

  let known: Track | null = null, spots: Spot[] = [], limit = 0, cnt = 0, base = 0, O: ModelDraw[] = [];
  /** Next free instance; a spare one, never shown, once the budget is spent. */
  const spare: ModelDraw = { model: 0, m: new Float32Array(16), tint: 1 };
  const slot = (model: number, tint = 1) => { let d = spare; if (cnt < limit) { d = O[cnt]; if (!d) d = O[cnt] = { model, m: new Float32Array(16), tint: 1 }; cnt++; } d.model = base + model; d.tint = tint; const m = d.m; m[3] = m[7] = m[11] = 0; m[15] = 1; return m; };
  const X = [0, 0, 0], Y = [0, 0, 0], Z = [0, 0, 0], Q = [0, 0, 0];
  /** Frame lying on the surface at (s, x) into X, Y, Z, Q. */
  const floor = (r: Ribbon, s: number, x: number, lift: number) => { cut.set(r, at(r, s)); const ph = x / cut.R, c = Math.cos(ph), q = Math.sin(ph); cut.at(ph, lift, 0, Q, Y); for (let k = 0; k < 3; k++) { X[k] = cut.N[k] * c + cut.U[k] * q; Z[k] = cut.T[k]; } };
  /** Matrix from X, Y, Z, Q turned by `an` about Y (0 = as is, + turns Z towards X). */
  const turned = (m: Float32Array, an: number, sx: number, sy: number, sz: number) => { const c = Math.cos(an), s = Math.sin(an); for (let k = 0; k < 3; k++) { m[k] = (X[k] * c - Z[k] * s) * sx; m[4 + k] = Y[k] * sy; m[8 + k] = (Z[k] * c + X[k] * s) * sz; m[12 + k] = Q[k]; } };
  const blob = (model: number, px: number, py: number, pz: number, r: number) => { const m = slot(model); m.fill(0); m[0] = m[5] = m[10] = r; m[12] = px; m[13] = py; m[14] = pz; m[15] = 1; };
  const frac = (x: number) => x - Math.floor(x);

  const survey = (track: Track) => {
    known = track; spots = []; const kit = new Kit(themeId);
    for (const a of track.pads) {
      if (!a.kind || a.kind === 'boost') continue; const r = track.ribbons[a.ribbon], mid = (a.s0 + a.s1) / 2, x0 = clampX(r, mid, a.x0), x1 = clampX(r, mid, a.x1); if (x1 - x0 < 0.2) continue;
      const fan: number[] = [], lamps: number[] = []; if (a.kind === 'wind') fans(a, r, x0, x1, (s, side) => { const d = upright(kit, r, at(r, s)), x = side * ((side < 0 ? d.L : d.R) + 1.5); fan.push(kit.o[0] + kit.X[0] * x, kit.o[1] + d.y + 1.7, kit.o[2] + kit.X[2] * x, -side * kit.X[0], 0, -side * kit.X[2]); });
      if (a.kind === 'cannon') { const g = cannonHoop(upright(kit, r, at(r, a.s1))); for (let k = 0; k < 5; k++) { const t = Math.PI * (0.7 - k * 0.1), u = g.x + Math.cos(t) * (g.W - 0.32); lamps.push(kit.o[0] + kit.X[0] * u - kit.Z[0] * 0.3, kit.o[1] + g.y + Math.sin(t) * (g.H - 0.32), kit.o[2] + kit.X[2] * u - kit.Z[2] * 0.3); } }
      floor(r, mid, (x0 + x1) / 2, 0); spots.push({ r, a, x0, x1, c: [Q[0], Q[1], Q[2]], far: (a.kind === 'trap' || a.kind === 'cannon' || a.kind === 'spin' ? 110 : 70) + (a.s1 - a.s0) / 2, seed: hash(track.id + a.s0.toFixed(1) + a.ribbon) % 997, fan: Float32Array.from(fan), lamps: Float32Array.from(lamps) });
    }
  };

  const obstacle = (o: Obstacle, time: number) => {
    const P = o.pos, U = o.up, R = o.right, W = o.fwd, an = o.phase + o.speed * time;
    if (o.kind === 'peg' || o.kind === 'bumper' || o.kind === 'slider') { const off = o.kind === 'slider' ? o.len * Math.sin(an) : 0, m = slot(o.kind === 'peg' ? M.peg : o.kind === 'slider' ? M.slider : M.bumper); for (let a = 0; a < 3; a++) { m[a] = R[a] * o.r; m[4 + a] = U[a] * o.h; m[8 + a] = W[a] * o.r; m[12 + a] = P[a] + R[a] * off; } return; }
    if (o.kind === 'piston') { const h = 0.16 + (o.h - 0.14) * pistonUp(an) - o.h, m = slot(M.piston); for (let a = 0; a < 3; a++) { m[a] = R[a] * o.r; m[4 + a] = U[a] * o.h; m[8 + a] = W[a] * o.r; m[12 + a] = P[a] + U[a] * h; } return; } // comes up out of the floor in one piece
    const c = Math.cos(an), s = Math.sin(an);
    if (o.kind === 'windmill') { const m = slot(M.mill); for (let a = 0; a < 3; a++) { m[a] = (R[a] * c + U[a] * s) * o.len; m[4 + a] = (U[a] * c - R[a] * s) * o.len; m[8 + a] = W[a]; m[12 + a] = P[a] + U[a] * o.h; } return; }
    if (o.kind === 'flipper') { const f = flipperAngle(o.phase, o.speed, time), k = Math.cos(f), q = Math.sin(f), m = slot(M.flipper); for (let a = 0; a < 3; a++) { m[a] = (R[a] * k + W[a] * q) * o.len; m[4 + a] = U[a] * o.r; m[8 + a] = (W[a] * k - R[a] * q) * o.r; m[12 + a] = P[a] + U[a] * o.h; } return; }
    if (o.kind === 'spinner') {
      const m = slot(M.bar), h = slot(M.hub); for (let a = 0; a < 3; a++) { const ax = R[a] * c + W[a] * s, az = W[a] * c - R[a] * s; m[a] = ax * (o.len + o.r * 0.6); m[4 + a] = U[a] * o.r; m[8 + a] = az * o.r; m[12 + a] = P[a] + U[a] * o.h; h[a] = ax; h[4 + a] = U[a] * o.h; h[8 + a] = az; h[12 + a] = P[a]; } return;
    }
    const t = o.len * s, l = Math.hypot(t, PIVOT), m = slot(M.ball), d = slot(M.rod); // hammer: the ball's axis follows the rod
    for (let a = 0; a < 3; a++) { const y = (U[a] * PIVOT - R[a] * t) / l, x = (R[a] * PIVOT + U[a] * t) / l, c0 = P[a] + U[a] * o.h + R[a] * t; m[a] = x * o.r; m[4 + a] = y * o.r; m[8 + a] = W[a] * o.r; m[12 + a] = c0; d[a] = x * 0.13; d[4 + a] = y * l; d[8 + a] = W[a] * 0.13; d[12 + a] = c0; }
  };

  const patchMoves = (q: Spot, time: number) => {
    const { r, a, x0, x1, seed } = q, len = a.s1 - a.s0, w = x1 - x0, xm = (x0 + x1) / 2, h = (i: number) => frac(Math.sin((seed + i * 17.31) * 12.9898) * 43758.5453);
    if (a.kind === 'belt') {
      const cols = Math.max(1, Math.round((w - 0.5) / 2.4)), cw = (w - 0.5) / cols, gap = Math.max(2, len / 9), back = a.maxSpeed < 0, off = frac((a.maxSpeed * time) / gap) * gap;
      for (let s = off; s < len; s += gap) { const k = Math.min(1, (s - 0.4) / 0.7, (len - 0.4 - s) / 0.7); if (k <= 0.05) continue; for (let c = 0; c < cols; c++) { floor(r, a.s0 + s, x0 + 0.25 + cw * (c + 0.5), 0.1 + (cw * cw) / 8 / r.R[Math.round(at(r, a.s0))]); turned(slot(back ? M.slatBack : M.slat), back ? Math.PI : 0, cw * 0.82, 1, 1.25 * k); } }
    } else if (a.kind === 'spin') {
      const R = Math.min(len, a.x1 - a.x0) / 2 - 0.35, xc = (a.x0 + a.x1) / 2, sc = (a.s0 + a.s1) / 2, dir = Math.sign(a.accel) || 1, an = frac((a.accel * time) / TAU) * TAU;
      for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 5; k++) { const t = an + (k / 5) * TAU - ring * 0.42 * dir, r0 = ring ? R * 0.5 : 0.25, rl = R * (ring ? 0.46 : 0.4), rm = r0 + rl * 0.5; floor(r, sc + Math.cos(t) * r0, xc + Math.sin(t) * r0, 0.13 + (rl * rl) / 8 / r.R[Math.round(at(r, sc))]); turned(slot(M.wedge), t, rm * 0.72, 1, rl); }
    } else if (a.kind === 'trap') {
      const f = frac(time / (a.period || 1) + (a.phase || 0)), P = a.period || 1, open = trapOpen(a, time) ? Math.min(1, ((f - 0.6) * P) / 0.13) : 0, shut = f > 0.6 ? Math.min(1, ((1 - f) * P) / 0.16) : 1, ang = 1.45 * Math.min(open, shut), warn = f <= 0.6 && (0.6 - f) * P < 0.6, pulse = warn && frac(time * 7) < 0.5, m = Math.max(1, Math.ceil(len / 5 - 0.01));
      for (let k = 0; k < m; k++) for (const side of [-1, 1]) {
        const s = a.s0 + (len * (k + 0.5)) / m; floor(r, s, xm, 0.09); const cx = Q[0], cy = Q[1], cz = Q[2]; floor(r, s, side < 0 ? x0 : x1, 0.09); let dx = cx - Q[0], dy = cy - Q[1], dz = cz - Q[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
        const g = ang + (pulse ? 0.05 : 0), c = Math.cos(g), sn = Math.sin(g), v = slot(M.door, pulse ? 1.35 : 1), D0 = dx, D1 = dy, D2 = dz; v[0] = (D0 * c - Y[0] * sn) * l; v[1] = (D1 * c - Y[1] * sn) * l; v[2] = (D2 * c - Y[2] * sn) * l; v[4] = Y[0] * c + D0 * sn; v[5] = Y[1] * c + D1 * sn; v[6] = Y[2] * c + D2 * sn; for (let j = 0; j < 3; j++) { v[8 + j] = (-side * Z[j] * len) / m; v[12 + j] = Q[j]; }
      }
    } else if (a.kind === 'cannon') {
      const run = Math.floor(time * 6) % 5; for (let k = 0; k < 5; k++) blob(k === run ? M.amber : M.green, q.lamps[3 * k], q.lamps[3 * k + 1], q.lamps[3 * k + 2], 0.4); // running lights: always ready to fire
    } else if (a.kind === 'wind') {
      const v = 7 + Math.abs(a.accel) * 1.3, dir = Math.sign(a.accel) || 1, m = Math.min(12, Math.max(4, Math.round((len * w) / 14))), span = w + 3;
      for (let k = 0; k < m; k++) { const run = time * (v / span) * (0.8 + 0.4 * h(k)) + h(k + 40), u = frac(run), lap = Math.floor(run), x = (u - 0.5) * span * dir + xm, s = a.s0 + len * frac(h(k + 80) + lap * 0.381), long = (1.6 + h(k + 20) * 1.6) * Math.min(1, u * 5, (1 - u) * 5); if (long < 0.1) continue; floor(r, s, Math.max(x0, Math.min(x1, x)), 0.35 + h(k + 60) * 1.7); const over = x - Math.max(x0, Math.min(x1, x)); for (let j = 0; j < 3; j++) Q[j] += X[j] * over; turned(slot(M.streak), dir < 0 ? Math.PI : 0, long, 0.09, 0.09); }
      const F = q.fan; for (let k = 0; k < F.length; k += 6) { const c = Math.cos(time * 11 + k), s = Math.sin(time * 11 + k), g = slot(M.fan); g[0] = F[k + 5] * c; g[1] = s; g[2] = -F[k + 3] * c; g[4] = F[k + 3]; g[5] = 0; g[6] = F[k + 5]; g[8] = -F[k + 5] * s; g[9] = c; g[10] = F[k + 3] * s; g[12] = F[k]; g[13] = F[k + 1]; g[14] = F[k + 2]; }
    } else if (a.kind === 'mud') { for (let k = 0; k < 4; k++) { const u = time * (0.35 + 0.25 * h(k)) + h(k + 9), lap = Math.floor(u), z = Math.sin(Math.PI * frac(u)) * (0.22 + 0.2 * h(k + 5)); floor(r, a.s0 + len * (0.15 + 0.7 * frac(h(k + 13) + lap * 0.618)), xm + w * (0.6 * frac(h(k + 23) + lap * 0.414) - 0.3), 0.06); turned(slot(M.bubble), 0, z + 0.02, (z + 0.02) * 0.8, z + 0.02); } }
    else if (a.kind === 'bounce') { const u = frac(time * 1.1 + h(1)), z = Math.min(w, len) * (0.12 + 0.26 * u); floor(r, (a.s0 + a.s1) / 2, xm, 0.12 + 0.35 * u); turned(slot(M.ring), 0, z, 1, z); }
  };

  return {
    models,
    /** Fills `out` from startCount on and returns how many instances it added. raceTime: seconds since the gate dropped, negative before, undefined = long open. */
    draw(track, time, out, start, eye, modelBase = 0, raceTime) {
      if (track !== known) survey(track); O = out; cnt = start; limit = start + CAP; base = modelBase; const r = track.ribbons[0], sx = r.P[0] - eye[0], sy = r.P[1] - eye[1], sz = r.P[2] - eye[2];
      if (sx * sx + sy * sy + sz * sz < 6400 && r.S[r.n - 1] > START.gate + 3) {
        const up = flapUp(raceTime), an = (1 - up) * (Math.PI / 2), c = Math.cos(an), s = Math.sin(an);
        for (let i = 0; i < MAX_PLAYERS; i++) { floor(r, START.gate, (i - (MAX_PLAYERS - 1) / 2) * START.lane, 0.06); const m = slot(i & 1 ? M.flapB : M.flapA); for (let k = 0; k < 3; k++) { m[k] = X[k]; m[4 + k] = Y[k] * c + Z[k] * s; m[8 + k] = Z[k] * c - Y[k] * s; m[12 + k] = Q[k]; } }
        const l = START_LAMPS.get(track); if (l) { const on = raceTime === undefined || raceTime >= 0 ? 2 : raceTime > -1 ? 1 : 0; for (let z = 0; z < 2; z++) blob(on === 2 ? M.green : on ? M.amber : M.red, l[on * 6 + z * 3], l[on * 6 + z * 3 + 1], l[on * 6 + z * 3 + 2], 0.46); }
      }
      const obs = track.obstacles; for (let k = 0; k < obs.length; k++) { const P = obs[k].pos, x = P[0] - eye[0], y = P[1] - eye[1], z = P[2] - eye[2]; if (x * x + y * y + z * z < 14400) obstacle(obs[k], time); }
      for (let k = 0; k < spots.length; k++) { const q = spots[k], x = q.c[0] - eye[0], y = q.c[1] - eye[1], z = q.c[2] - eye[2]; if (x * x + y * y + z * z < q.far * q.far) patchMoves(q, time); }
      return cnt - start;
    },
  };
}
