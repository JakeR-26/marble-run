import type { MeshChunk, Track, Vec3 } from '../../types.ts';
import { Geo, dim, mix } from '../meshkit.ts';
import type { Kit } from '../meshkit.ts';
import type { RGB } from '../themes.ts';
import { hex, hexes } from './land.ts';
import type { Space } from '../scenery.ts';

const TAU = Math.PI * 2;
/** A toy solar system: nothing underneath, so no supports. */
export const ground = (_t: Track): ((x: number, z: number) => number) => () => -Infinity;

/** Frame whose Y leans `lean` radians from upright, towards the heading `yaw`. */
function lean(k: Kit, x: number, y: number, z: number, yaw: number, by: number): Kit {
  const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(by), b = Math.sin(by);
  return k.frame([x, y, z], [c, 0, -s], [s * b, a, c * b], [s * a, -b, c * a]);
}
/** Frame at a planet's middle with Y pointing out in the direction (lon, lat). */
const spot = (k: Kit, o: Vec3, lon: number, lat: number) => lean(k, o[0], o[1], o[2], lon, Math.PI / 2 - lat);
/** Round patch lying on a globe of radius r; size = its half angle in radians. */
const patch = (k: Kit, o: Vec3, r: number, lon: number, lat: number, size: number, c: RGB, out = 1.02, n = 7) => { spot(k, o, lon, lat); k.foot = 1; k.ball(0, 0, 0, r * out, n, size > 0.5 ? 3 : 2, c, 1, 1 - size / Math.PI); k.foot = 0.82; };
function rings(k: Kit, r0: number, r1: number, cols: RGB[], n: number) {
  const b = cols.length; for (let j = 0; j < b; j++) { const f = k.g.pos.length / 3, a = r0 + ((r1 - r0) * j) / b, e = r0 + ((r1 - r0) * (j + 1)) / b; for (let i = 0; i <= n; i++) { const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t); k.l(a * c, 0, a * s, 0, 1, 0, cols[j], 1.05); k.l(e * c, 0, e * s, 0, 1, 0, cols[j], 1.05); } for (let i = 0; i < n; i++) k.g.quad(f + 2 * i, f + 2 * i + 2, f + 2 * i + 3, f + 2 * i + 1); }
}
function crater(k: Kit, o: Vec3, r: number, lon: number, lat: number, size: number, c: RGB) { patch(k, o, r, lon, lat, size, mix(c, [255, 255, 255], 0.35), 1.02); patch(k, o, r, lon, lat, size * 0.74, dim(c, 0.72), 1.035); }

/** Big and small globes. big adds detail. */
function planet(k: Kit, kind: number, x: number, y: number, z: number, r: number, face: number, rnd: () => number, big: boolean) {
  const n = big ? 16 : 9, o: Vec3 = [x, y, z], tilt = 0.25 + rnd() * 0.25; k.foot = 0.72; lean(k, x, y, z, face + 1.3, tilt);
  if (kind === 0) { // the ringed one
    k.ball(0, 0, 0, r, n, big ? 9 : 6, big ? hexes('e8a24a f6c56c ffdf9a f6c56c ffe9b8 f2b45c ffdf9a f0a850 e8a24a') : hexes('ec3f6c ff7f9c ffc2cf ff7f9c f25a80 ec3f6c')); rings(k, r * 1.35, r * 2.05, big ? hexes('fff3d9 f2705a ffd98c fff3d9') : hexes('fff3d9 ffd24a'), big ? 36 : 18);
  } else if (kind === 1) { // striped gas giant with a storm
    k.ball(0, 0, 0, r, n, big ? 12 : 6, big ? hexes('c9503a e8734f ffb27a fff0d2 f58a5a ffd0a0 e0603f fff0d2 ffb27a f07c50 ffcf9c d8583c') : hexes('3f7fe0 8fd0ff fff3d9 5a9cf0 fff3d9 3f7fe0'));
    if (big) { patch(k, o, r, face + 0.35, -0.28, 0.32, hex('fff0d2'), 1.02, 10); patch(k, o, r, face + 0.35, -0.28, 0.22, hex('d23f34'), 1.035, 10); }
  } else if (kind === 2) { // home
    k.ball(0, 0, 0, r, n, big ? 9 : 6, big ? hexes('f4fbff 3b8df0 3b8df0 3b8df0 4a9bf5 4a9bf5 3b8df0 3b8df0 f4fbff') : hexes('f4fbff 3b8df0 3b8df0 4a9bf5 3b8df0 f4fbff')); const g = hexes('58c04d 79d25a');
    for (let i = 0; i < (big ? 8 : 4); i++) { const lo = face + (i * 2.4) % TAU - 1, la = ((i * 0.77) % 1.7) - 0.85; patch(k, o, r, lo, la, 0.3 + ((i * 7) % 5) * 0.06, g[i & 1]); } if (big) for (let i = 0; i < 5; i++) patch(k, o, r, face - 1.2 + i * 0.62, ((i * 0.9) % 1.3) - 0.5, 0.16, hex('ffffff'), 1.07);
  } else if (kind === 3) { // cratered moon
    const c = hex(big ? 'e9dcc6' : 'c9bfe0'); k.ball(0, 0, 0, r, n, big ? 9 : 6, c); for (let i = 0; i < (big ? 9 : 3); i++) crater(k, o, r, face + ((i * 2.39) % 3.6) - 1.8, ((i * 1.17) % 2) - 1, 0.1 + ((i * 5) % 7) * 0.024 + (big ? 0 : 0.1), c);
  } else if (kind === 4) { // mint with polka dots
    k.ball(0, 0, 0, r, n, big ? 9 : 6, hex('6fdc9a')); for (let i = 0; i < (big ? 10 : 5); i++) patch(k, o, r, i * 2.39 + face, ((i * 0.83) % 2.2) - 1.1, big ? 0.17 : 0.26, hex(i % 3 ? 'fff3d9' : 'ffd24a'));
  } else { // pink swirl
    k.ball(0, 0, 0, r, n, big ? 9 : 6, big ? hexes('d8407c f0649a ff9dbc ffd3de f0649a ff9dbc ffd3de f0649a d8407c') : hexes('ffb02e ffd24a fff3d9 ffd24a ff8f3c ffb02e'));
  }
  k.foot = 0.82;
}
function sun(k: Kit, x: number, y: number, z: number, r: number, face: number) {
  k.glow = true; k.at(x, y, z, face); k.ball(0, 0, 0, r, 16, 9, hexes('ffb52e ffbe36 ffc83e ffd24a ffdc5c ffe473 ffea88 fff0a0 fff4b4'));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, c = Math.cos(a), s = Math.sin(a), l = i & 1 ? 1.34 : 1.56, w = r * 0.17; for (const q of [-1, 1]) k.poly([[c * r * 1.08 - s * w, s * r * 1.08 + c * w, 0], [c * r * 1.08, s * r * 1.08, q * w * 0.7], [c * r * l, s * r * l, 0]], hex(q > 0 ? 'ffd24a' : 'ff9d2e')), k.poly([[c * r * 1.08 + s * w, s * r * 1.08 - c * w, 0], [c * r * 1.08, s * r * 1.08, q * w * 0.7], [c * r * l, s * r * l, 0]], hex(q > 0 ? 'ffbe36' : 'ff8f2a')); }
  k.glow = false;
}
/** Fat five-pointed star. */
function star(k: Kit, x: number, y: number, z: number, r: number, face: number, c: RGB) {
  k.at(x, y, z, face); const P = (i: number): Vec3 => { const a = (i / 10) * TAU + Math.PI / 2, q = i & 1 ? r * 0.52 : r; return [Math.cos(a) * q, Math.sin(a) * q, 0]; }; k.soft = 0.45;
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) k.poly([P(i), P(i + 1), [0, 0, s * r * 0.42]], c, i & 1 ? 1.08 : 0.9); k.soft = 0;
}
function rocket(k: Kit, x: number, y: number, z: number, h: number, yaw: number, by: number, c: RGB, rnd: () => number) {
  lean(k, x, y, z, yaw, by); const w = hex('fff3d9'), u = h / 20, s = hex('5b6b80'); k.lathe([[2.2 * u, -9 * u], [3 * u, -6.5 * u], [3.7 * u, -1 * u], [3.3 * u, 4 * u], [2.2 * u, 7.6 * u], [0, 11 * u]], 10, [s, w, w, w, c], false);
  k.lathe([[3.72 * u, -2.6 * u], [3.8 * u, -1.2 * u]], 10, c, false); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5, C = Math.cos(a), S = Math.sin(a), q: [number, number][] = [[2.8, -7.4], [6.6, -11], [6.4, -6.8], [3.4, -2.6]]; for (const e of [-0.35, 0.35]) k.poly(q.map(([r, v]): Vec3 => [C * r * u - S * e * u, v * u, S * r * u + C * e * u]), c, e < 0 ? 1 : 0.86); }
  for (const a of [0, Math.PI]) { const C = Math.cos(a), S = Math.sin(a); for (const [r, d, col] of [[1.5, 3.62, c], [1.05, 3.72, hex('9ff4ff')]] as [number, number, RGB][]) k.poly(Array.from({ length: 8 }, (_, i): Vec3 => { const t = (i / 8) * TAU, a1 = Math.cos(t) * r * u, b = Math.sin(t) * r * u; return [C * a1 + S * d * u, 2.4 * u + b, C * d * u - S * a1]; }), col, 1.1); }
  k.glow = true; const l = 7 + rnd() * 4; k.lathe([[1.9 * u, -9 * u], [2.5 * u, -11.5 * u], [0, (-9 - l) * u]], 7, [hex('ffd24a'), hex('ff7a2e')], false); k.lathe([[2.6 * u, -10.2 * u], [0, (-8 - l * 0.6) * u]], 5, hex('fff6c8'), false); k.glow = false;
}
function satellite(k: Kit, x: number, y: number, z: number, u: number, yaw: number, by: number) {
  lean(k, x, y, z, yaw, by); const g = hex('ffc93e'), p = hexes('2f6fe0 4a8cf2'), w = hex('fff3d9'); k.box(-1.7 * u, -2.2 * u, -1.7 * u, 1.7 * u, 2.2 * u, 1.7 * u, g, '', w); k.box(-10 * u, -0.2 * u, -0.2 * u, 10 * u, 0.2 * u, 0.2 * u, hex('c3ccd6'), 'xX');
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * (3 + i * 2.7) * u, b = a + s * 2.4 * u; k.box(Math.min(a, b), -2.5 * u, -0.3 * u, Math.max(a, b), 2.5 * u, 0.3 * u, p[i & 1], '', w); }
  k.lathe([[0.3 * u, 2.2 * u], [0.3 * u, 3.6 * u], [2.6 * u, 5 * u]], 8, [w, hex('f0504a')], false); k.glow = true; k.ball(0, 5 * u, 0, 0.6 * u, 6, 3, hex('ff6a5a')); k.glow = false;
}
function astronaut(k: Kit, x: number, y: number, z: number, u: number, yaw: number, by: number, c: RGB) {
  lean(k, x, y, z, yaw, by); const w = hex('fffaf0'), g = hex('cfd8e2'), o = k.o, X = k.X, Y = k.Y, Z = k.Z;
  k.ball(0, 0, 0, 2.5 * u, 9, 5, w, 1.15); k.box(-1.9 * u, -1.8 * u, -3.6 * u, 1.9 * u, 2.6 * u, -1.6 * u, g, '', c); k.ball(0, 4.1 * u, 0, 2.5 * u, 10, 6, w); k.box(-1.1 * u, -0.9 * u, 2.1 * u, 1.1 * u, 0.7 * u, 2.7 * u, c, 'z', hex('ffd24a'));
  const limb = (x0: number, y0: number, x1: number, y1: number, zz: number, r: number, end: RGB) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), a = dx / l, b = dy / l, P = (q: number, v: number, e: number): Vec3 => [o[0] + (X[0] * q + Y[0] * v + Z[0] * e) * u, o[1] + (X[1] * q + Y[1] * v + Z[1] * e) * u, o[2] + (X[2] * q + Y[2] * v + Z[2] * e) * u]; const V = (i: number): number => X[i] * a + Y[i] * b, W = (i: number): number => X[i] * b - Y[i] * a; k.frame(P(x0, y0, zz), [W(0), W(1), W(2)], [V(0), V(1), V(2)], Z); k.lathe([[r * u, 0], [r * 0.9 * u, l * 0.8 * u], [r * 1.15 * u, l * 0.8 * u], [r * 1.1 * u, l * u]], 6, [w, c, end]); };
  limb(1.8, 1.2, 4.7, 4.4, 0, 0.85, c); limb(-1.8, 1.0, -4.4, -0.6, 0.6, 0.85, c); limb(1, -1.8, 1.9, -5.8, 0.4, 1, c); limb(-1, -1.8, -1.5, -5.4, -0.6, 1, c);
  k.frame([o[0] + (Y[0] * 4.2 + Z[0] * 0.55) * u, o[1] + (Y[1] * 4.2 + Z[1] * 0.55) * u, o[2] + (Y[2] * 4.2 + Z[2] * 0.55) * u], X, Z, Y); k.ball(0, 0, 0, 2.2 * u, 9, 3, hexes('ff9d2e ffc93e ffe48a'), 1, 0.56);
}
function saucer(k: Kit, x: number, y: number, z: number, u: number, yaw: number, by: number, c: RGB) {
  lean(k, x, y, z, yaw, by); const w = hex('d8dee6'); k.lathe([[0, -1.8 * u], [3 * u, -1.6 * u], [7 * u, -0.1 * u], [7.4 * u, 0.4 * u], [6.6 * u, 0.9 * u], [3.2 * u, 1.9 * u]], 12, [dim(c, 0.8), c, w, c, c], true); k.ball(0, 2.3 * u, 0, 1.7 * u, 8, 5, hex('8fe06a'), 1.1); for (const s of [-1, 1]) k.ball(s * 0.65 * u, 2.9 * u, 1.35 * u, 0.5 * u, 6, 3, hex('22303c')); k.lathe([[3.3 * u, 1.9 * u], [3.3 * u, 2.4 * u]], 10, hex('ffd24a'), false);
  k.glow = true; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, C = Math.cos(a) * 7.3 * u, S = Math.sin(a) * 7.3 * u; k.poly([[C - S * 0.08, 0.15 * u - 0.4 * u, S + C * 0.08], [C + S * 0.08, 0.15 * u - 0.4 * u, S - C * 0.08], [C * 1.09, 0.7 * u, S * 1.09]], hex(i & 1 ? 'fff6c8' : 'ff6a8a')); } k.glow = false;
}
/** Lumpy rock with a couple of craters. */
function rock(k: Kit, x: number, y: number, z: number, r: number, rnd: () => number, c: RGB) {
  const yaw = rnd() * 6, by = rnd() * 3, j = () => 0.86 + rnd() * 0.3; lean(k, x, y, z, yaw, by); k.foot = 0.66; k.lathe([[0, -r * 0.8], [r * 0.66 * j(), -r * 0.6], [r * j(), -r * 0.12], [r * 0.95 * j(), r * 0.3], [r * 0.5 * j(), r * 0.72], [0, r * 0.84]], 7, [dim(c, 0.86), c, mix(c, [255, 255, 255], 0.12), c, dim(c, 0.94)], false); k.foot = 0.82;
}
function comet(k: Kit, x: number, y: number, z: number, u: number, yaw: number, sky: RGB) {
  lean(k, x, y, z, yaw, 1.32); k.glow = true; for (const [r, l, c] of [[4.4, 74, 'ffb84a'], [3.2, 52, 'ffe48a']] as [number, number, string][]) { const h = hex(c); k.lathe([[0, -r * u * 0.7], [r * u, 0.5 * u], [r * 0.9 * u, l * 0.2 * u], [r * 0.6 * u, l * 0.6 * u], [0, l * u]], 6, [h, h, mix(h, sky, 0.35), mix(h, sky, 0.7)], false); }
  k.ball(0, 0, 0, 5 * u, 9, 6, hex('fff8dc')); k.glow = false;
}

/** Two curling arms of light, seen face on. */
function galaxy(k: Kit, x: number, y: number, z: number, r: number, yaw: number, a: RGB, b: RGB) {
  k.at(x, y, z, yaw); const X = k.X, Z = k.Z; k.frame(k.o, X, [Z[0] * -0.5, 0.86, Z[2] * -0.5], [Z[0] * 0.86, 0.5, Z[2] * 0.86]); k.glow = true; const n = 13;
  for (const s of [0, Math.PI]) { const f = k.g.pos.length / 3; for (let i = 0; i <= n; i++) { const u = i / n, t = s + u * 5, d = r * (0.12 + 0.88 * u), w = r * 0.17 * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.07)) + 0.1, c = mix(a, b, u); for (const q of [-1, 1]) k.l(Math.cos(t) * (d + q * w), Math.sin(t) * (d + q * w), 0, 0, 0, 1, c); } for (let i = 0; i < n; i++) k.g.quad(f + 2 * i, f + 2 * i + 1, f + 2 * i + 3, f + 2 * i + 2); }
  k.ball(0, 0, 0, r * 0.2, 8, 4, hex('fff6d8'), 0.9); k.glow = false;
}

export function build(t: Track, k: Kit, sp: Space, out: MeshChunk[]) {
  const rnd = sp.rnd, M = Math.min(sp.metres, 400 + sp.metres * 0.72), per = (n: number) => Math.max(1, Math.round((n * M) / 1500)), end = (far = Infinity) => { if (k.g.tris) out.push(k.g.chunk(false, far)); k.g = new Geo(); }, fog = k.t.fog.map((v) => v * 255) as RGB;
  const toys = hexes('f0504a ffc93e 3f7fe0 ec3f6c 58c04d'), box = (r: number) => (_x: number, _z: number, y: number): [number, number] => { const d = (rnd() - 0.35) * r; return [y - r + d, y + r + d]; };
  // landmarks dead ahead of the riders: ringed planet first, then the gas giant, the sun...
  const big = [0, 1, 6, 2, 3, 5, 4], bigs = Math.min(16, per(4.5) + 1); let q = 0;
  const BR = 44, putBig = (x: number, z: number, a: number, b: number, _k: number, yaw: number) => { const kind = big[q++ % 7], y = (a + b) / 2, r = kind === 0 ? 33 : kind === 1 ? 45 : kind === 6 ? 32 : 30 + rnd() * 8; if (kind === 6) sun(k, x, y, z, r, yaw); else planet(k, kind, x, y, z, r, yaw, rnd, true); end(); };
  sp.ahead(Math.ceil(bigs * 0.6), BR + 14, 125, 215, (_x, _z, y) => [y - BR + 16, y + BR + 16], putBig, 10); sp.along(Math.floor(bigs * 0.4), BR, 70, box(BR), putBig, 20);
  sp.ahead(per(2) + 1, 30, 130, 180, (_x, _z, y) => [y + 20, y + 80], (x, z, a, b, i, yaw) => { galaxy(k, x, (a + b) / 2, z, 28 + rnd() * 8, yaw, hex('fff0c0'), hex(i & 1 ? 'ff8fb0' : '7ff0dc')); end(); }, 10);
  // friends
  sp.ahead(per(3), 9, 45, 105, (_x, _z, y) => [y - 4, y + 22], (x, z, a, b, i, yaw) => { const y = (a + b) / 2; if (i % 3 === 0) rocket(k, x, y, z, 21, yaw + 1.3, 0.75, toys[(i / 3) % 5 | 0], rnd); else if (i % 3 === 1) astronaut(k, x, y, z, 1.35, yaw, -0.25, toys[(i + 1) % 5]); else saucer(k, x, y, z, 1.4, yaw, 0.25, toys[(i + 1) % 5]); end(); }, 7);
  sp.along(per(5), 9, 26, box(11), (x, z, a, b, i) => { rocket(k, x, (a + b) / 2, z, 17 + rnd() * 6, rnd() * 6, 0.3 + rnd() * 0.7, toys[i % 5], rnd); end(230); }, 5);
  sp.along(per(4), 11, 26, box(8), (x, z, a, b, _i, yaw) => { satellite(k, x, (a + b) / 2, z, 1 + rnd() * 0.3, yaw + 0.5, rnd() * 0.7); end(230); }, 5);
  sp.along(per(3), 8, 16, box(8), (x, z, a, b, i, yaw) => { astronaut(k, x, (a + b) / 2, z, 1.15, yaw + (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.9, toys[(i * 2 + 1) % 5]); end(210); }, 4);
  sp.along(per(2), 11, 26, box(6), (x, z, a, b, i, yaw) => { saucer(k, x, (a + b) / 2, z, 1.25, yaw, 0.3, toys[(i * 3 + 2) % 5]); end(210); }, 5);
  sp.along(per(2), 14, 60, box(16), (x, z, a, b, _i, yaw) => { const y = (a + b) / 2; for (let q = 0; q < 12; q++) { const w = yaw + Math.PI + (q & 1 ? 1 : -1) * q * 0.25 + 0.4, clear = [24, 44, 62].every((d) => sp.free(x + Math.sin(w) * d, z + Math.cos(w) * d, 3, y - 4, y + 18, 5)); if (clear) { comet(k, x, y, z, 0.9, w, fog); end(); return; } } star(k, x, y, z, 5, yaw, hex('ffe06a')); end(); }, 14);
  // toy planets and rocks right beside the run
  let sm = 0; sp.along(per(12), 9, 26, box(9), (x, z, a, b, i, yaw) => { const kind = [0, 3, 1, 4, 5, 0, 2][sm++ % 7]; planet(k, kind, x, (a + b) / 2, z, kind ? 5.5 + rnd() * 3 : 4.6, yaw, rnd, false); void i; end(210); }, 4);
  const grey = hexes('b9a48c c98f6a a89bb8 d8b890'); sp.along(per(32), 5, 24, box(7), (x, z, a, b, i) => { const r = 2 + rnd() * 3; rock(k, x, (a + b) / 2, z, r, rnd, grey[i % 4]); if (i % 3 === 0) rock(k, x + r * 1.7, (a + b) / 2 + r * 0.8, z, r * 0.45, rnd, grey[(i + 1) % 4]); end(150); }, 2.5);
  sp.along(per(20), 3, 18, box(6), (x, z, a, b, i, yaw) => { star(k, x, (a + b) / 2, z, 1.6 + rnd() * 1.4, yaw, hex(i % 4 ? 'ffe06a' : 'fff6d8')); end(165); }, 2.5);
  // the star field: little four-pointed twinkles facing the course, never near it
  k.glow = true; const m = sp.p.length / 6, stars = Math.min(600, per(230)); let s = 0;
  const by = new Map<string, Geo>(), g0 = k.g;
  for (let a = 0; a < stars * 2 && s < stars; a++) {
    const i = 6 * Math.floor(rnd() * m), th = rnd() * TAU, up = rnd() * 1.7 - 0.8, d = 100 + rnd() * 110, h = Math.sqrt(Math.max(0.05, 1 - up * up)), x = sp.p[i] + Math.cos(th) * h * d, y = sp.p[i + 1] + up * d, z = sp.p[i + 2] + Math.sin(th) * h * d; let ok = true;
    for (let j = 0; j < sp.p.length && ok; j += 60) if ((sp.p[j] - x) ** 2 + (sp.p[j + 1] - y) ** 2 + (sp.p[j + 2] - z) ** 2 < 6400) ok = false; if (!ok) continue; s++;
    const key = Math.floor(x / 130) + ',' + Math.floor(y / 130) + ',' + Math.floor(z / 130); let g = by.get(key); if (!g) by.set(key, (g = new Geo())); k.g = g;
    const Z: Vec3 = [-Math.cos(th) * h, -up, -Math.sin(th) * h], X: Vec3 = [-Math.sin(th), 0, Math.cos(th)], Y: Vec3 = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]], r = 1.2 + rnd() ** 2.5 * 3.4, c = hex(['fffbe8', 'fff3c0', 'ffd9b0', 'd8fff4'][s & 3]); k.frame([x, y, z], X, Y, Z);
    const w = r * 0.24; if (r > 1.7) { k.poly([[0, r, 0], [-w, 0, 0], [0, -r, 0], [w, 0, 0]], c); k.poly([[r, 0, 0], [0, w, 0], [-r, 0, 0], [0, -w, 0]], c); } else k.poly([[0, r * 0.62, 0], [-r * 0.62, 0, 0], [0, -r * 0.62, 0], [r * 0.62, 0, 0]], c);
  }
  for (const g of by.values()) out.push(g.chunk()); k.g = g0; k.glow = false; void t;
}
