import type { ExtraPatternId } from '../types.ts';
import { STARS, acos, cell, cf, clamp, cu, cube, cv, edge, fbm, fib, heart, ICO, lattice, local, lu, lv, near, noise, oval, poly, seg, smooth, SPOTS, starDist } from './paintkit.ts';
import type { Col, Pen } from './paintkit.ts';

/** The second helping of patterns. Each paints the texel in direction x, y, z (unit, +y up) with the pen's colours A, B and C. Faces go on both +z and -z. */
type Paint = (p: Pen, x: number, y: number, z: number) => void;
const INK: Col = [24, 20, 26], WHITE: Col = [255, 255, 255], TAU = Math.PI * 2;
const dim = (c: Col, k: number): Col => [c[0] * k, c[1] * k, c[2] * k];
const CHIPS = fib(90), CHOC = fib(34), HIDE = fib(38), GLASS = fib(30), SEEDS = fib(84), PITS = fib(30);
/** A number from 0 to 1 that belongs to a point or a square. */
const lot = (a: number, b = 0, c = 0) => lattice(a * 3 + 5, b * 5 + 2, c * 7 + 11);
/** Round eye with a glint, mirrored: u is the distance from the middle line. */
const eye = (p: Pen, u: number, v: number, at: number, up: number, r: number, c: Col = INK) => { p.fill(c, oval(u - at, v - up, r, r * 1.25)); p.fill(WHITE, Math.hypot(u - at + r * 0.3, v - up - r * 0.45) - r * 0.34); };
/** How far a face reaches round the ball at this point, 0 on the middle line; the two faces meet at the sides without a seam. */
const across = (x: number, y: number, z: number) => Math.atan2(Math.abs(x), Math.abs(z)) * Math.sqrt(Math.max(0, 1 - y * y));
/** Lines of longitude round the z axis: distance to the nearest of n spokes. */
const spoke = (x: number, y: number, an: number, n: number) => { const t = (Math.atan2(y, x) / TAU) * n; return Math.abs(t - Math.round(t)) * (TAU / n) * Math.sin(an); };

export const MORE: Record<ExtraPatternId, Paint> = {
  spiral(p, x, y, z) {
    const an = acos(z), w = (Math.atan2(y, x) / TAU) * 2 + an * 1.5, f = Math.abs(w - Math.floor(w) - 0.5), g = Math.hypot(1.5, 0.318 / Math.max(0.02, Math.sin(an))); p.set(p.A); p.fill(p.B, (f - 0.25) / g); p.fill(p.C, (f - 0.05) / g);
  },
  halves(p, x, y) { const q = Math.asin(clamp((0.3 * x + 0.954 * y) * 0.5 + 0.5) * 2 - 1); p.set(p.A); p.fill(p.B, q); p.fill(p.C, Math.abs(q) - 0.1); },
  tartan(p, x, y, z) {
    p.set(p.A); for (let i = 0; i < 3; i++) { const e = Math.asin(Math.min(1, Math.abs(i === 0 ? x : i === 1 ? y : z))); p.fill(p.B, Math.abs(e - 0.34) - 0.15, 0.6); p.fill(INK, Math.abs(e - 0.86) - 0.07, 0.35); p.fill(p.C, Math.min(Math.abs(e - 0.34), e) - 0.022, 0.85); }
  },
  terrazzo(p, x, y, z) {
    const w = noise(x * 5 + 3, y * 5 + 3, z * 5 + 3) - 0.5; p.set(p.A); p.light((noise(x * 22 + 50, y * 22 + 50, z * 22 + 50) - 0.5) * 0.12); cell(CHIPS, x + w * 0.16, y - w * 0.16, z + w * 0.12); const q = lot(near), c = near % 9;
    p.fill(c === 0 ? p.B : c === 3 ? p.C : lot(near, 4) > 0.5 ? dim(p.B, 0.62) : dim(p.C, 0.8), 0.035 + q * 0.07 - edge);
  },
  waves(p, x, y, z) {
    const h = Math.sqrt(Math.max(0, 1 - y * y)), w = (Math.asin(y) + 0.1 * Math.sin(Math.atan2(z, x) * 7) * h * h) / 0.4 + 0.5, i = Math.floor(w), f = w - i; p.set(i & 1 ? p.A : p.B); p.light((i & 1 ? 0.18 : 0.1) * f); p.fill(p.C, Math.min(f, 1 - f) * 0.4 - 0.04);
  },
  argyle(p, x, y, z) {
    cube(x, y, z); const s = (cu + 1) * 1.5, t = cv + 1, i = Math.floor(s), j = Math.floor(t), a = Math.abs(s - i - 0.5), b = Math.abs(t - j - 0.5); p.set(p.A); p.fill((i + j + cf) & 1 ? p.B : dim(p.B, 0.66), (a + b - 0.5) * 0.42); p.fill(p.C, Math.abs(a - b) * 0.42 - 0.016);
  },
  clover(p, x, y, z) {
    p.set(p.A); local(ICO, x, y, z); const r = Math.hypot(lu, lv); if (r > 0.6) return; const t = Math.atan2(lu, lv) + (near % 2 ? 0.3 : -0.25), q = Math.PI / 2, f = t - Math.round(t / q) * q, d = heart((r * Math.sin(f)) / 0.32, (r * Math.cos(f)) / 0.32 - 0.03) * 0.32;
    p.fill(p.C, seg(lu, lv, 0, 0, 0.12, -0.45) - 0.03); p.fill(p.B, d); if (d < 0) { p.light(-0.25 * smooth(0.2, 0, r)); p.fill(p.C, Math.abs(r * Math.sin(f)) - 0.012, 0.6 * smooth(0.3, 0.1, r)); }
  },
  crescent(p, x, y, z) {
    p.set(p.A); p.light((fbm(x * 2 + 3, y * 2 + 3, z * 2 + 3) - 0.45) * 0.25); const u = across(x, y, z) * Math.sign(x), v = Math.asin(y), d = Math.max(Math.hypot(u, v) - 0.62, 0.5 - Math.hypot(u - 0.26, v - 0.12)); p.mix(p.B, 0.35 * smooth(0.3, 0, d)); p.fill(p.B, d); if (d < 0.02) return;
    if (Math.abs(z) > 0.3) p.fill(p.C, starDist(u - 0.3, v - 0.1, 0.2)); for (let i = 0; i < 34; i++) { const s = STARS[i], c = s[0] * x + s[1] * y + s[2] * z; if (c > 0.99) p.fill(p.C, acos(c) - s[3] * 0.8); }
  },
  paws(p, x, y, z) {
    p.set(p.A); local(ICO, x, y, z); const a = near * 0.7, u = Math.abs(lu * Math.cos(a) - lv * Math.sin(a)), v = lu * Math.sin(a) + lv * Math.cos(a); if (Math.hypot(u, v) > 0.6) return;
    p.fill(near % 2 ? p.B : p.C, Math.min(oval(u, v + 0.1, 0.2, 0.16), oval(u - 0.075, v + 0.17, 0.12, 0.1), oval(u - 0.09, v - 0.2, 0.068, 0.1), oval(u - 0.245, v - 0.07, 0.062, 0.092)));
  },
  notes(p, x, y, z) {
    p.set(p.A); local(ICO, x, y, z); const c = near % 2 ? p.B : p.C, u = lu, v = lv; if (Math.hypot(u, v) > 0.6) return;
    if (near % 4 < 2) p.fill(c, Math.min(oval(u + 0.17, v + 0.2, 0.11, 0.08), oval(u - 0.13, v + 0.15, 0.11, 0.08), Math.max(Math.abs(u + 0.085) - 0.024, Math.abs(v - 0.02) - 0.22), Math.max(Math.abs(u - 0.215) - 0.024, Math.abs(v - 0.07) - 0.22), Math.max(Math.abs(v - 0.22 - (u + 0.08) * 0.17) - 0.05, Math.abs(u - 0.065) - 0.172)));
    else p.fill(c, Math.min(oval(u + 0.06, v + 0.22, 0.125, 0.09), Math.max(Math.abs(u - 0.04) - 0.025, Math.abs(v - 0.05) - 0.27), seg(u, v, 0.05, 0.3, 0.2, 0.1) - 0.035, seg(u, v, 0.2, 0.1, 0.17, -0.02) - 0.022));
  },
  bricks(p, x, y, z) {
    const la = Math.asin(y), n = 11, q = (la / Math.PI + 0.5) * n, j = Math.min(n - 1, Math.floor(q)), h = Math.cos(((j + 0.5) / n - 0.5) * Math.PI), m = Math.max(3, Math.round(11 * h)), t = (Math.atan2(z, x) / TAU + 0.5) * m + (j & 1) * 0.5, i = Math.floor(t) % m, e = Math.min(Math.abs(t - Math.round(t)) * (TAU / m) * Math.cos(la), Math.abs(q - Math.round(q)) * (Math.PI / n));
    p.set(lot(i, j) > 0.76 ? p.C : p.A); p.light((lot(i, j, 3) - 0.6) * 0.35 + (noise(x * 16 + 30, y * 16 + 30, z * 16 + 30) - 0.5) * 0.16); p.fill(p.B, e - 0.022);
  },
  ladybird(p, x, y, z) {
    p.set(p.A); const X = Math.abs(x), an = acos(y); let d = X * 1.02 - 0.024; for (const [a, b, r] of [[0.5, 1.15, 0.2], [0.62, 2.1, 0.17], [2.6, 1.2, 0.2], [2.45, 2.05, 0.18], [1.57, 1.62, 0.21], [1.5, 2.55, 0.14]]) { const s = Math.sin(b); d = Math.min(d, acos(X * s * Math.sin(a) + y * Math.cos(b) + z * s * Math.cos(a)) - r); }
    p.fill(p.B, d); p.fill(p.B, an - 0.66); const e = Math.hypot(X - 0.3, y - 0.83) - 0.13; if (Math.abs(z) > 0.2) { p.fill(p.C, e); p.fill(p.B, Math.hypot(X - 0.29, y - 0.82) - 0.055); }
  },
  bee(p, x, y, z) {
    const la = Math.asin(y), w = la / 0.36 + 0.5, i = Math.floor(w), f = w - i; p.set(i & 1 ? p.B : p.A); p.light((noise(x * 20 + 40, y * 20 + 40, z * 20 + 40) - 0.5) * 0.2); p.mix(i & 1 ? p.A : p.B, p.cov(Math.min(f, 1 - f) * 0.36));
    const X = across(x, y, z); if (Math.abs(z) < 0.25) { p.fill(p.C, oval(Math.asin(clamp(Math.abs(z) / 0.97) * 0.97), la - 0.55, 0.24, 0.42), 0.88); return; }
    p.fill(p.A, Math.hypot(X, la) - 0.62); eye(p, X, la, 0.25, 0.12, 0.1); p.fill(INK, Math.max(Math.abs(Math.hypot(X, la + 0.08) - 0.2) - 0.022, la + 0.16)); p.fill([255, 130, 120], Math.hypot(X - 0.42, la + 0.1) - 0.075, 0.8);
  },
  baseball(p, x, y, z) {
    const f = y - 1.5 * (x * x - z * z), g = Math.sqrt(1 + 9 * (x * x + z * z)), d = Math.abs(f) / g, t = (Math.atan2(z, x) / TAU) * 44 + d * 5, e = Math.abs(t - Math.round(t)) * 0.14; p.set(p.A); p.light(-(noise(x * 14 + 20, y * 14 + 20, z * 14 + 20)) * 0.06); p.fill(p.C, d - 0.012); p.fill(p.B, Math.max(e - 0.022, d - 0.12, 0.025 - d));
  },
  bowling(p, x, y, z) {
    const w = fbm(x * 1.6 + 5, y * 1.6 + 5, z * 1.6 + 5), q = noise(x * 2.2 + w * 5, y * 2.2 + w * 4, z * 2.2 + 3); p.set(p.A); p.mix(p.B, smooth(0.5, 0.75, q) * 0.8); p.mix(p.C, smooth(0.04, 0, Math.abs(q - 0.52)) * 0.5); if (Math.abs(z) < 0.5) return;
    const u = Math.abs(x), d = Math.min(Math.hypot(u - 0.14, y - 0.3) - 0.095, Math.hypot(u, y + 0.1) - 0.115); p.mix([255, 255, 255], 0.5 * p.cov(d - 0.025)); p.fill([10, 8, 14], d);
  },
  volleyball(p, x, y, z) {
    cube(x, y, z); const s = (cf >> 1) === 1 ? cv : (cf >> 1) === 0 ? cu : cv, o = (cf >> 1) === 0 ? cv : cu, i = s < -0.333 ? 0 : s < 0.333 ? 1 : 2; p.set(i === 1 ? p.B : cf & 1 ? p.C : p.A); p.light((noise(x * 18 + 30, y * 18 + 30, z * 18 + 30) - 0.5) * 0.08);
    p.mix(dim(p.C, 0.3), p.cov(Math.min(Math.abs(Math.abs(s) - 0.333), 1 - Math.max(Math.abs(s), Math.abs(o))) * 0.785 - 0.018) * 0.85);
  },
  cookie(p, x, y, z) {
    const w = noise(x * 6 + 9, y * 6 + 9, z * 6 + 9) - 0.5; p.set(p.A); p.light((fbm(x * 5 + 3, y * 5 + 3, z * 5 + 3) - 0.5) * 0.5); p.mix(p.C, smooth(0.62, 0.75, noise(x * 11 + 3, y * 11 + 3, z * 11 + 3)) * 0.5);
    local(CHOC, x, y, z); const r = Math.hypot(lu * (0.8 + 0.5 * lot(near, 2)), lv) + w * 0.09, d = r - 0.1 - 0.09 * lot(near); p.light(-0.35 * smooth(0.06, 0, d)); p.fill(p.B, d); if (d < 0) p.light(0.3 * smooth(0.08, 0, Math.hypot(lu + 0.05, lv - 0.05)));
  },
  strawberry(p, x, y, z) {
    p.set(p.A); p.light(0.14 * y - 0.05); local(SEEDS, x, y, z); const d = oval(lu * (1 + Math.max(0, lv) * 5), lv, 0.034, 0.055); p.mix(dim(p.A, 0.6), 0.8 * p.cov(d - 0.025)); p.fill(p.C, d);
    const t = Math.atan2(z, x) * 3.5, l = 0.34 + 0.5 * (1 - Math.abs(Math.sin(t))), an = acos(y); p.mix(dim(p.A, 0.55), 0.6 * smooth(0.12, 0, an - l)); p.fill(p.B, an - l); if (an < l) p.light(0.2 * smooth(0.1, 0, Math.abs(Math.sin(t)) * an) - 0.3 * smooth(0.12, 0.02, an));
  },
  citrus(p, x, y, z) {
    p.set(p.A); p.light((noise(x * 20 + 40, y * 20 + 40, z * 20 + 40) - 0.6) * 0.22); const an = acos(Math.abs(z)); if (an > 1.1) return; p.fill(p.C, an - 1.02); const d = Math.max(an - 0.92, 0.1 - an, 0.035 - spoke(x, y, an, 10)); p.fill(p.B, d);
    if (d < 0) { const t = Math.atan2(y, x); p.light((noise(Math.cos(t) * 13 + 40, Math.sin(t) * 13 + 40, an * 4) - 0.4) * 0.4); }
  },
  tiger(p, x, y, z) {
    const w = fbm(x * 1.7 + 4, y * 1.7 + 8, z * 1.7 + 2) - 0.5, n = noise(x * 2.4 + 20, y * 2.4 + 20, z * 2.4 + 20), s = Math.sin((0.95 * y + 0.25 * x + w * 1.3) * 10.5); p.set(p.A); p.light(0.12 * y); p.mix(p.C, smooth(0.25, 0.7, Math.abs(z) * 0.9 - y * 0.35 - 0.25 + w) * 0.9); p.fill(p.B, (0.05 + 1.1 * Math.abs(n - 0.5) * 2 - s) / 11);
  },
  giraffe(p, x, y, z) { const w = noise(x * 4 + 9, y * 4 + 9, z * 4 + 9) - 0.5; cell(HIDE, x + w * 0.16, y - w * 0.14, z + w * 0.12); p.set(p.A); p.fill(p.B, 0.045 - edge); if (edge > 0.045) { p.light((lot(near) - 0.5) * 0.25); p.mix(p.C, 0.55 * smooth(0.1, 0.24, edge)); } },
  cow(p, x, y, z) {
    const q = noise(x * 1.9 + 6, y * 1.9 + 2, z * 1.9 + 9) * 0.85 + noise(x * 5 + 6, y * 5 + 2, z * 5 + 9) * 0.15; p.set(p.A); p.fill(p.B, (0.53 - q) * 0.6); if (Math.abs(z) < 0.3) return;
    const u = across(x, y, z), v = Math.asin(y), m = oval(u, v + 0.3, 0.44, 0.27); p.mix(p.B, 0.35 * p.cov(m - 0.02)); p.fill(p.C, m); p.fill(dim(p.C, 0.45), oval(u - 0.17, v + 0.24, 0.05, 0.07)); p.fill(dim(p.C, 0.45), Math.max(Math.abs(Math.hypot(u, v + 0.2) - 0.24) - 0.014, v + 0.38)); p.fill(WHITE, oval(u - 0.29, v - 0.22, 0.13, 0.15)); eye(p, u, v, 0.27, 0.21, 0.09);
  },
  scales(p, x, y, z) {
    const la = Math.asin(y), n = 12, h = Math.PI / n, q = Math.floor((la / Math.PI + 0.5) * n), lon = Math.atan2(z, x); p.set(dim(p.B, 0.5));
    for (let c = Math.min(n, q + 2); c > q; c--) { const top = (c / n - 0.5) * Math.PI, m = Math.max(4, Math.round((TAU * Math.cos(top)) / (h * 1.55))), t = (lon / TAU + 0.5) * m + (c & 1) * 0.5, f = Math.abs(t - Math.floor(t) - 0.5) * (TAU / m) * Math.max(0.05, Math.cos(la)), r = Math.hypot(f, (la - top) * 0.62); if (r > h * 0.98) continue; p.set(p.A); p.mix(p.B, smooth(h * 0.35, h * 0.95, r)); p.light((lot(Math.floor(t) % m, c) - 0.5) * 0.2); p.fill(p.C, Math.abs(r - h * 0.9) - 0.014); break; }
  },
  peacock(p, x, y, z) {
    local(SPOTS, x, y, z); const r = Math.hypot(lu, lv), t = Math.atan2(lu, lv); p.set(p.A); p.light(0.22 * Math.sin(t * 22) * smooth(0.1, 0.3, r) - 0.2 * smooth(0.25, 0.42, r)); p.fill(p.C, oval(lu, lv, 0.235, 0.265)); p.fill(dim(p.A, 0.6), oval(lu, lv + 0.01, 0.2, 0.225)); p.fill(p.B, oval(lu, lv + 0.02, 0.165, 0.18)); p.fill(dim(p.B, 0.3), Math.max(oval(lu, lv + 0.05, 0.1, 0.1), 0.035 - Math.hypot(lu, lv - 0.05)));
  },
  kiwi(p, x, y, z) {
    p.set(p.A); p.light((noise(x * 9 + 40, y * 34 + 40, z * 9 + 40) - 0.5) * 0.4); const an = acos(Math.abs(z)); if (an > 1.1) return; const t = Math.atan2(y, x), ray = noise(Math.cos(t) * 12 + 40, Math.sin(t) * 12 + 40, 3); p.fill(dim(p.B, 0.75), an - 1.02);
    if (an < 0.98) { p.set(p.B); p.light(0.35 * ray * smooth(0.9, 0.3, an) - 0.22 * smooth(0.6, 0.98, an)); } p.mix(p.C, smooth(0.36 + 0.14 * ray, 0.2, an)); const n = 20, k = (t / TAU) * n, i = Math.round(k), ri = 0.45 + 0.07 * (i & 1); p.fill([28, 20, 18], oval((k - i) * (TAU / n) * Math.sin(an), an - ri, 0.03, 0.062));
  },
  sushi(p, x, y, z) {
    p.set(p.A); p.light((noise(x * 13 + 40, y * 26 + 40, z * 13 + 40) - 0.35) * 0.18); const an = acos(Math.abs(z)); if (an > 1.05) return; p.fill([246, 244, 236], an - 0.98); if (an < 0.98) p.light(-0.3 * smooth(0.55, 0.3, noise(x * 17 + 40, y * 17 + 40, 4)));
    const u = x * Math.sign(z), v = y; p.fill(dim(p.A, 0.8), Math.max(Math.abs(u), Math.abs(v)) - 0.42); p.fill(p.B, Math.max(Math.abs(u + 0.18) - 0.2, Math.abs(v) - 0.38)); if (u < 0.02 && u > -0.38 && Math.abs(v) < 0.38) p.mix(WHITE, 0.6 * smooth(0.6, 0.95, Math.sin((v + u * 0.8) * 24))); p.fill(p.C, Math.max(Math.abs(u - 0.21) - 0.17, Math.abs(v - 0.19) - 0.17)); p.fill([255, 214, 84], Math.max(Math.abs(u - 0.21) - 0.17, Math.abs(v + 0.19) - 0.17));
  },
  pizza(p, x, y, z) {
    const an = acos(Math.abs(z)), w = noise(x * 7 + 9, y * 7 + 9, z * 7 + 9) - 0.5; p.set([222, 158, 84]); p.light((fbm(x * 4 + 4, y * 4 + 4, z * 4 + 4) - 0.55) * 0.55); if (an > 1.25) return; p.fill([196, 52, 26], an - 1.08 - w * 0.1); const ch = an - 1 - w * 0.2; p.fill(p.A, ch); if (ch < 0) p.light((noise(x * 6 + 30, y * 6 + 30, z * 6 + 30) - 0.5) * 0.35);
    const u = Math.asin(x), v = Math.asin(y); for (const [a, b] of [[0.05, 0.1], [0.58, 0.2], [-0.42, 0.5], [-0.55, -0.22], [0.2, -0.52], [0.2, 0.68]]) { const d = Math.hypot(u - a, v - b) - 0.175; p.fill(dim(p.B, 0.65), d); p.fill(p.B, d + 0.028); if (d < -0.03) p.light((lattice(Math.floor(x * 24 + 50), Math.floor(y * 24 + 50), 3) - 0.6) * 0.3); }
    for (const [a, b, c, d] of [[0.28, 0.38, 0.4, 0.5], [-0.24, 0.2, -0.36, 0.08], [-0.2, -0.36, -0.1, -0.48], [0.44, -0.2, 0.58, -0.26]]) p.fill(p.C, seg(u, v, a, b, c, d) - 0.05);
  },
  panda(p, x, y, z) {
    p.set(p.A); const u = across(x, y, z), v = Math.asin(y); p.fill(p.B, Math.hypot(u - 0.7, v - 0.72) - 0.25);
    const a = u - 0.36, b = v - 0.1, U = a * 0.8 + b * 0.6, V = b * 0.8 - a * 0.6; p.fill(p.B, oval(U, V, 0.17, 0.235)); p.fill(WHITE, Math.hypot(u - 0.33, v - 0.14) - 0.085); p.fill(INK, Math.hypot(u - 0.32, v - 0.14) - 0.055); p.fill(p.C, oval(u - 0.55, v + 0.24, 0.12, 0.08), 0.75);
    p.fill(p.B, oval(u, v + 0.17, 0.1, 0.065)); p.fill(p.B, Math.max(Math.abs(Math.hypot(u - 0.09, v + 0.25) - 0.09) - 0.017, v + 0.26));
  },
  fox(p, x, y, z) {
    p.set(p.A); const u = across(x, y, z), v = Math.asin(y); p.fill(p.C, v + 0.02 - 1.1 * Math.max(0, u - 0.12) + 1.6 * Math.max(0, u - 0.5)); p.fill(p.A, u - 0.13 - (v + 0.32) * 0.35, v > -0.32 ? 1 : 0);
    p.fill(p.B, poly([0.32, 0.52, 0.78, 0.4, 0.72, 0.98], u, v)); p.fill(p.C, poly([0.45, 0.55, 0.7, 0.5, 0.67, 0.76], u, v)); eye(p, u, v, 0.33, 0.14, 0.085); p.fill(INK, oval(u, v + 0.33, 0.1, 0.075)); p.fill(WHITE, Math.hypot(u - 0.02, v + 0.3) - 0.022); p.fill(p.B, Math.max(Math.abs(Math.hypot(u - 0.08, v + 0.42) - 0.08) - 0.015, v + 0.43));
  },
  frog(p, x, y, z) {
    p.set(p.A); local(SPOTS, x, y, z); if (near % 2 && y > 0.2) p.fill(dim(p.A, 0.78), Math.hypot(lu, lv) - 0.13); const u = across(x, y, z), v = Math.asin(y); p.fill(p.B, v + 0.3 + 0.24 * Math.min(0.4, u * u));
    p.fill(dim(p.A, 0.7), Math.hypot(u - 0.42, v - 0.46) - 0.27); p.fill(WHITE, Math.hypot(u - 0.42, v - 0.46) - 0.22); p.fill(INK, oval(u - 0.39, v - 0.44, 0.13, 0.13)); p.fill(WHITE, Math.hypot(u - 0.34, v - 0.52) - 0.045); p.fill(dim(p.A, 0.35), Math.max(Math.abs(v + 0.18 - 0.3 * u * u) - 0.022, u - 0.62)); p.fill(p.C, oval(u - 0.66, v + 0.02, 0.12, 0.09), 0.85); p.fill(dim(p.A, 0.35), Math.hypot(u - 0.07, v - 0.06) - 0.024);
  },
  pig(p, x, y, z) {
    p.set(p.A); p.light(0.08 * y); if (Math.abs(z) < 0.2) return; const u = across(x, y, z), v = Math.asin(y); p.fill(p.B, poly([0.34, 0.62, 0.8, 0.42, 0.78, 0.92], u, v)); const s = oval(u, v + 0.08, 0.3, 0.22); p.mix(dim(p.B, 0.75), p.cov(s - 0.025)); p.fill(p.B, s); p.fill(p.C, oval(u - 0.11, v + 0.08, 0.05, 0.085));
    eye(p, u, v, 0.36, 0.24, 0.085); p.fill(p.C, Math.max(Math.abs(Math.hypot(u, v + 0.3) - 0.2) - 0.018, v + 0.38)); p.fill([255, 110, 130], oval(u - 0.6, v + 0.1, 0.1, 0.08), 0.5);
  },
  robot(p, x, y, z) {
    cube(x, y, z); p.set(p.A); p.light((noise(x * 3 + 9, y * 30 + 40, z * 3 + 9) - 0.5) * 0.12); const e = (1 - Math.max(Math.abs(cu), Math.abs(cv))) * 0.785; p.fill(dim(p.A, 0.5), e - 0.018); p.fill(dim(p.A, 0.55), Math.hypot(Math.abs(cu) - 0.86, Math.abs(cv) - 0.86) * 0.785 - 0.04); if (Math.abs(z) < 0.55 || cf > 1) return;
    const u = across(x, y, z), v = Math.asin(y), box = (a: number, b: number, c: number, d: number, r: number) => Math.hypot(Math.max(0, Math.abs(u - a) - c + r), Math.max(0, Math.abs(v - b) - d + r)) - r; p.fill(p.B, box(0, 0.14, 0.5, 0.21, 0.1)); const g = box(0.24, 0.14, 0.12, 0.1, 0.05); p.mix(p.C, 0.4 * smooth(0.12, 0, g)); p.fill(p.C, g); p.fill(WHITE, box(0.2, 0.18, 0.035, 0.03, 0.02), 0.8);
    p.fill(p.B, box(0, -0.32, 0.32, 0.11, 0.04)); if (v < -0.23 && v > -0.41 && u < 0.3) p.fill(p.C, 0.02 - Math.abs(u - 0.1 * Math.round(u / 0.1)), 0.85);
  },
  alien(p, x, y, z) {
    p.set(p.A); p.light(0.16 * y); local(SPOTS, x, y, z); if (lot(near) > 0.5 && y > 0.25) p.fill(dim(p.A, 0.75), Math.hypot(lu, lv) - 0.06 - 0.07 * lot(near, 2)); if (Math.abs(z) < 0.2) return; const u = across(x, y, z), v = Math.asin(y), a = u - 0.37, b = v - 0.12, U = a * 0.72 + b * 0.7, V = b * 0.72 - a * 0.7, d = oval(V, U, 0.17, 0.33);
    p.mix(dim(p.A, 0.6), 0.8 * p.cov(d - 0.035)); p.fill(p.B, d); if (d < 0) p.mix(p.C, 0.4 * smooth(0.05, -0.25, V + 0.1)); p.fill(WHITE, oval(u - 0.42, v - 0.27, 0.06, 0.045)); p.fill(dim(p.A, 0.35), Math.hypot(u - 0.045, v + 0.2) - 0.02); p.fill(dim(p.A, 0.35), Math.max(Math.abs(v + 0.42 - 0.6 * u * u) - 0.02, u - 0.17));
  },
  ninja(p, x, y, z) {
    p.set(p.A); p.light((noise(x * 3 + 5, y * 11 + 20, z * 3 + 5) - 0.5) * 0.25); const v = Math.asin(y); p.fill(p.B, Math.abs(v - 0.5) - 0.12); if (Math.abs(z) < 0.3) return; const u = Math.asin(Math.abs(x)), s = Math.hypot(Math.max(0, u - 0.36), Math.max(0, Math.abs(v - 0.1) - 0.04)) - 0.18; p.mix(dim(p.A, 0.5), p.cov(s - 0.03)); p.fill(p.C, s);
    const e = Math.max(oval(u - 0.27, v - 0.09, 0.14, 0.13), v - 0.13 - (u - 0.27) * 0.45); p.fill(WHITE, e); p.fill(INK, Math.max(Math.hypot(u - 0.25, v - 0.08) - 0.07, e)); p.fill(INK, Math.max(Math.abs(v - 0.165 - (u - 0.27) * 0.45) - 0.03, Math.abs(u - 0.27) - 0.16)); p.fill(WHITE, starDist(Math.asin(x), v - 0.5, 0.085));
  },
  craters(p, x, y, z) {
    const h = fbm(x * 1.6 + 8, y * 1.6 + 3, z * 1.6 + 6); p.set(p.A); p.light((fbm(x * 7 + 3, y * 7 + 3, z * 7 + 3) - 0.5) * 0.3); p.mix(p.B, smooth(0.5, 0.58, h) * 0.75); for (let k = 0; k < 2; k++) { if (k) local(PITS, x, y, z); else local(CHIPS, z, x, y); const R = k ? 0.09 + 0.12 * lot(near) : 0.03 + 0.05 * lot(near, 5), r = Math.hypot(lu, lv); if (r > R * 1.35) { if (k && lot(near) > 0.7) p.mix(p.C, 0.4 * smooth(0.5, 0.2, r) * smooth(0.5, 0.75, noise(Math.atan2(lu, lv) * 4 + 30, near, 3))); continue; }
      if (r < R) { p.light(-0.26 + 0.24 * (r / R)); p.light(0.22 * clamp((-lu - lv) / R)); } p.mix(p.C, 0.7 * smooth(R * 0.22, 0, Math.abs(r - R)) * (0.55 + 0.45 * clamp((lu + lv) / R + 0.5))); }
  },
  circuit(p, x, y, z) {
    cube(x, y, z); const n = 7, s = ((cu + 1) / 2) * n, t = ((cv + 1) / 2) * n, i = Math.min(n - 1, Math.floor(s)), j = Math.min(n - 1, Math.floor(t)), a = s - i - 0.5, b = t - j - 0.5, k = Math.PI / 2 / n, E = (q: number, w: number) => lot(q + 9 * cf, w, 1) < 0.52, N = (q: number, w: number) => lot(q + 9 * cf, w, 4) < 0.46; p.set(p.A); p.light((noise(x * 3 + 3, y * 3 + 3, z * 3 + 3) - 0.5) * 0.2);
    let d = 9; if (E(i, j)) d = Math.min(d, Math.hypot(Math.max(0, -a), b)); if (E(i - 1, j)) d = Math.min(d, Math.hypot(Math.max(0, a), b)); if (N(i, j)) d = Math.min(d, Math.hypot(a, Math.max(0, -b))); if (N(i, j - 1)) d = Math.min(d, Math.hypot(a, Math.max(0, b))); p.fill(p.B, (d - 0.11) * k);
    if (cf < 4 && Math.max(Math.abs(i - 3), Math.abs(j - 3)) < 2) { const c = Math.max(Math.abs(cu), Math.abs(cv)) - 0.4; p.fill(p.B, Math.max(c - 0.09, Math.abs(((s * 2) % 1) - 0.5) * 0.25 - 0.06 + (Math.abs(cv) < 0.4 ? 1 : 0)) * 0.785); p.fill([26, 28, 36], c * 0.785); p.fill(p.C, starDist(cu, cv, 0.2) * 0.785); } else if (lot(i + 9 * cf, j, 8) > 0.6) { const r = Math.hypot(a, b); p.fill(p.C, (r - 0.27) * k); p.fill(p.A, (r - 0.12) * k); }
  },
  stained(p, x, y, z) {
    cell(GLASS, x, y, z); const q = near / 3, c = q % 5, m = lot(near, 7); p.set(c === 0 ? p.A : c === 1 ? p.B : c === 2 ? p.C : c === 3 ? [(p.A[0] + p.B[0]) / 2, (p.A[1] + p.B[1]) / 2, (p.A[2] + p.B[2]) / 2] : dim(p.C, 0.7)); p.light((m - 0.5) * 0.35 + (noise(x * 5 + 9, y * 5 + 9, z * 5 + 9) - 0.4) * 0.5); p.light(0.2 * smooth(0.12, 0.3, edge)); p.fill([30, 28, 36], edge - 0.036); p.mix([120, 122, 136], 0.6 * smooth(0.012, 0, edge));
  },
  aurora(p, x, y, z) {
    p.set(p.A); p.light(0.06 * (1 - y)); for (let i = 0; i < 34; i++) { const s = STARS[i], c = s[0] * x + s[1] * y + s[2] * z; if (c > 0.995) p.fill(WHITE, acos(c) - s[3] * 0.55, 0.9); }
    const lon = Math.atan2(z, x), ray = noise(x * 9 + 30, 5, z * 9 + 30); for (let k = 0; k < 2; k++) { const q = y - (k ? -0.42 : 0.12) - 0.2 * Math.sin(lon * 2 + k * 2) - 0.08 * Math.sin(lon * 5 + k), up = 0.3 + 0.45 * ray; if (q < -0.05) continue; const g = smooth(-0.04, 0.03, q) * smooth(up, 0, q) * (0.55 + 0.6 * ray); p.mix(p.C, clamp(g) * smooth(0.05, 0.4, q)); p.mix(p.B, clamp(g * 1.1) * smooth(0.4, 0.05, q)); p.light(0.35 * smooth(0.05, 0, Math.abs(q - 0.02))); }
    p.fill([10, 14, 24], y + 0.74 - 0.12 * noise(x * 6 + 9, 2, z * 6 + 9));
  },
  coderain(p, x, y, z) {
    cube(x, y, z); const n = 9, s = ((cu + 1) / 2) * n, t = ((cv + 1) / 2) * n, i = Math.min(n - 1, Math.floor(s)), j = Math.min(n - 1, Math.floor(t)), id = i + n * cf, head = Math.floor(lot(id, 1) * n), k = (j - head + n) % n, a = Math.floor((s - i) * 4), b = Math.floor((t - j) * 5); p.set(p.A);
    if (a > 2 || b > 3 || k > 6) return; if (lot(id * 3 + a, j * 4 + b, 2) < 0.42) return; p.mix(k === 0 ? p.C : p.B, k === 0 ? 1 : 1 - k * 0.13);
  },
  supernova(p, x, y, z) {
    const an = acos(z), t = Math.atan2(y, x), c = Math.cos(t), s = Math.sin(t), ray = noise(c * 7 + 20, s * 7 + 20, 1) * 0.6 + noise(c * 17 + 40, s * 17 + 40, 1) * 0.4, w = fbm(x * 3 + 5, y * 3 + 5, z * 3 + 5); p.set(p.A); p.mix(p.B, smooth(2.5, 0.5, an) * smooth(0.35, 0.65, ray) * 0.95); p.mix(p.B, 0.8 * smooth(0.28, 0, Math.abs(an - 1.35 - (w - 0.5) * 0.9)) * w * 1.6); p.mix(p.C, smooth(1.5, 0.2, an + (0.5 - ray) * 1.3)); p.light(smooth(0.55, 0.1, an));
    for (let i = 0; i < 34; i++) { const q = STARS[i], d = q[0] * x + q[1] * y + q[2] * z; if (d > 0.995) p.fill(WHITE, acos(d) - q[3] * 0.6, 0.9); }
  },
};
