import type { MeshChunk, Ribbon, ThemeId, Track, Vec3 } from '../types.ts';
import { START } from '../types.ts';
import { atProgress } from '../track/query.ts';
import { Geo, Kit, dim, mix, raysFor, splitChunks } from './meshkit.ts';
import type { Rays } from './meshkit.ts';
import { paintOf } from './liveries.ts';
import type { Paint } from './liveries.ts';
import type { Palette, RGB } from './themes.ts';
import { groundHeight } from './scenery.ts';
import { Cut, decal, FaceKit, gadgetMesh, holes, LIP, START_LAMPS, startFloor, upright } from './gadgets.ts';

export { obstacleModels } from './gadgets.ts';

const BAND = 4; // samples (about metres) per colour band
const THICK = 0.3;

const cut = new Cut(), cutA = new Cut(), cutB = new Cut(), p = [0, 0, 0], q = [0, 0, 0], n = [0, 0, 0], n2 = [0, 0, 0];

interface Plan { turn: Int8Array; arrows: { e: number; dir: number }[] }

/** Where the sharp turns are. */
function plan(r: Ribbon): Plan {
  const N = r.n, turn = new Int8Array(N), arrows: Plan['arrows'] = [];
  const k = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = Math.max(0, i - 2), b = Math.min(N - 1, i + 2), ds = r.S[b] - r.S[a] || 1; for (let d = 0; d < 3; d++) k[i] += ((r.T[3 * b + d] - r.T[3 * a + d]) * r.N[3 * i + d]) / ds; }
  for (let i = 0; i < N; i++) if (Math.abs(k[i]) > 1 / 45) {
    let j = i, sum = 0, peak = 0; const sg = Math.sign(k[i]); while (j < N && k[j] * sg > 1 / 45) { sum += Math.abs(k[j]); peak = Math.max(peak, Math.abs(k[j])); j++; }
    if (sum > 0.75 && peak > 1 / 34) { for (let m = i; m < j; m++) turn[m] = sg; for (const back of [19, 10]) if (i - back > 2) arrows.push({ e: i - back, dir: sg }); }
    i = j;
  }
  return { turn, arrows };
}

/** A strip of rows of vertices, `w` per row. */
const strip = (g: Geo, first: number, rows: number, w: number) => { for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < w; c++) { const a = first + r * w + c; g.quad(a, a + w, a + w + 1, a + 1); } };

function ribbonChunks(track: Track, r: Ribbon, theme: ThemeId, rays: Rays, pl: Plan, paint: Paint, out: MeshChunk[]) {
  const { pal, lay, edge } = paint;
  const kit = new Kit(theme), glass = new Kit(theme), low = new Kit(theme); const M = r.n - 1, sun = kit.t.sun; let start = 0, lastN = -1; const sh = [1, 1, 1];
  const lit = new Float32Array(3 * r.n).fill(-1);
  const shade = (e: number) => { const q = 3 * e; if (lit[q] < 0) { cut.set(r, e); for (let k = 0; k < 3; k++) { cut.at(k === 0 ? -Math.min(cut.aL, 1.5) : k === 2 ? Math.min(cut.aR, 1.5) : 0, 0.3, 0, p, n); lit[q + k] = rays.cast(p[0], p[1], p[2], sun[0], sun[1], sun[2], 4, 160) >= 0 ? 0.12 : 1; } } sh[0] = lit[q]; sh[1] = lit[q + 1]; sh[2] = lit[q + 2]; };
  const flush = (e: number) => { if (kit.g.tris) out.push(kit.g.chunk()); if (low.g.tris) out.push(low.g.chunk(false, 62)); if (glass.g.tris) out.push(glass.g.chunk(true)); low.g = new Geo(); kit.g = new Geo(); glass.g = new Geo(); start = e; };
  const vee = (e: number) => 1.9 * Math.max(0, Math.min(1, e / BAND, (M - e) / BAND));
  const nodes: number[] = [];
  const split = (a: number, b: number) => { // halve until the chord stays close to the curve
    if (b - a >= 2) { cutA.set(r, a); cutB.set(r, b); const m = (a + b) >> 1; cut.set(r, m); let bad = 0;
      for (const f of [-1, -0.5, 0, 0.5, 1]) { const ph = (c: Cut) => (f < 0 ? f * c.aL : f * c.aR); cutA.at(ph(cutA), 0, 0, p, n); cutB.at(ph(cutB), 0, 0, q, n); const mx = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; cut.at(ph(cut), 0, 0, p, n); bad = Math.max(bad, Math.hypot(mx[0] - p[0], mx[1] - p[1], mx[2] - p[2]) * (Math.abs(f) === 1 ? 0.5 : 1)); }
      if (bad > 0.045) { split(a, m); split(m, b); return; } }
    nodes.push(b);
  };
  for (let e0 = 0, band = 0; e0 < M; band++) {
    let e1 = Math.min(M, e0 + BAND); if (M - e1 < 2) e1 = M;
    nodes.length = 0; nodes.push(e0); split(e0, e1); const rows = nodes.length;
    let aL = 0, aR = 0, R = 1e9, rL = 0, rR = 0; for (const e of nodes) { aL = Math.max(aL, r.aL[e]); aR = Math.max(aR, r.aR[e]); R = Math.min(R, r.R[e]); rL = Math.max(rL, r.railL[e]); rR = Math.max(rR, r.railR[e]); }
    const tube = aL + aR > 5.4, dPh = 2 * Math.acos(Math.max(0, 1 - 0.09 / R)), nL = Math.max(1, Math.ceil(aL / dPh - 0.25)), nR = Math.max(1, Math.ceil(aR / dPh - 0.25)), nn = nL + nR, w = nn + 1;
    const c = paint.band(r.style, band, r.prog[e0] / track.length), wall = Math.min(1, Math.max(aL, aR) / 1.2);
    // inner surface: band borders are V-shaped and point downhill
    const first = kit.g.pos.length / 3, gFirst = glass.g.pos.length / 3;
    for (const e of nodes) {
      shade(e); const V = vee(e);
      for (let k = 0; k <= nn; k++) {
        const u = k < nL ? k / nL - 1 : (k - nL) / nR, au = Math.abs(u); cut.set(r, e + V * lay(u)); const ph = u < 0 ? u * cut.aL : u * cut.aR, sag = cut.R * (1 - Math.cos(((u < 0 ? cut.aL / nL : cut.aR / nR)) / 2));
        cut.at(ph, au === 1 ? 0 : -sag / 2, 0, p, n);
        const light = u < 0 ? sh[1] + (sh[0] - sh[1]) * au : sh[1] + (sh[2] - sh[1]) * au, corner = (u < 0 ? cut.rL : cut.rR) > 0.3 ? 0.16 * au ** 3 : 0;
        const m = 1.02 - 0.13 * wall * (1 - au) - corner;
        kit.w(p[0], p[1], p[2], n[0], n[1], n[2], edge ? mix(c, edge, au ** 3) : c, m * (0.88 + 0.12 * light), light);
        if (tube) { glass.glow = true; glass.alpha = band & 1 ? 74 : 44; glass.w(p[0], p[1], p[2], 0, 1, 0, mix(pal.glass[band & 1], [255, 255, 255], au * 0.4)); }
      }
    }
    for (let y = 0; y + 1 < rows; y++) for (let k = 0; k < nn; k++) {
      const u = k < nL ? (nL - k - 0.5) / nL * aL : (k - nL + 0.5) / nR * aR, see = tube && u > 1.25, g = see ? glass.g : kit.g, a = (see ? gFirst : first) + y * w + k; g.quad(a, a + w, a + w + 1, a + 1);
    }
    // seams: a lip tucked under the next band hides the hairline where the facet count changes
    if (nn !== lastN || e0 === 0) skirt(kit, r, e0, vee(e0), -0.12, nL, nR, c, lay); lastN = nn; if (e1 === M) skirt(kit, r, e1, 0, 0.15, nL, nR, c, lay);
    // underside, only worth drawing from nearby
    let kL = nL, kR = nR; if (tube) { while (((kL - 0.5) / nL) * aL > 1.25) kL--; while (((kR - 0.5) / nR) * aR > 1.25) kR--; }
    const fL = kL / nL, fR = kR / nR, bend = Math.abs(r.R[e1] - r.R[e0]) > 0.4 * R ? 2 : 1, nu = bend * Math.max(2, Math.ceil((aL * fL + aR * fR) / 2 / Math.acos(1 - 0.18 / Math.max(1, R)))), uf = low.g.pos.length / 3;
    for (const e of nodes) for (let k = 0; k <= nu; k++) { cut.set(r, e + vee(e) * lay((2 * k) / nu - 1)); const L = cut.aL * fL, Q = cut.aR * fR, d = (L + Q) / nu / 2, sag = cut.R * (1 / Math.cos(d) - 1), ph = -L + ((L + Q) * k) / nu, end = k === 0 ? -1 : k === nu ? 1 : 0; cut.at(ph, tube && end ? -0.05 : -THICK - (end ? 0 : sag * 1.35 + (bend - 1) * 0.3), tube ? 0 : end * LIP, p, n); low.w(p[0], p[1], p[2], -n[0], -n[1], -n[2], pal.under, end ? 1.1 : 0.85); }
    strip(low.g, uf, rows, nu + 1);
    // edges
    if (!tube) for (const side of [-1, 1]) {
      const rail = side < 0 ? rL : rR, outer = pl.turn[e0 + 1] === -side, f0 = kit.g.pos.length / 3, f1 = low.g.pos.length / 3;
      if (rail <= 0.05) {
        const col = pal.danger[band & 1];
        for (const e of nodes) {
          shade(e); cut.set(r, e); const ph = side < 0 ? -cut.aL : cut.aR, light = sh[1 + side];
          cut.at(ph, 0, 0, p, n); kit.w(p[0], p[1], p[2], n[0], n[1], n[2], col, 0.95, light);
          cut.at(ph, 0.05, LIP * 0.75 * side, p, n); kit.w(p[0], p[1], p[2], n[0], n[1], n[2], col, 1.12, light);
          cut.at(ph, -THICK, LIP * side, p, n); const ox = side * Math.cos(ph); kit.w(p[0], p[1], p[2], cut.N[0] * ox, cut.N[1] * ox, cut.N[2] * ox, col, 0.72, light);
        }
        strip(kit.g, f0, rows, 3);
      } else {
        const base = outer ? pal.turn[band & 1] : pal.rail, cap = outer ? mix(base, [255, 255, 255], 0.25) : pal.railCap;
        for (const e of nodes) {
          shade(e); cut.set(r, e); const ph = side < 0 ? -cut.aL : cut.aR, light = sh[1 + side], h = Math.max(0.02, side < 0 ? cut.rL : cut.rR), t = [cut.N[0] * Math.cos(ph) + cut.U[0] * Math.sin(ph), cut.N[1] * Math.cos(ph) + cut.U[1] * Math.sin(ph), cut.N[2] * Math.cos(ph) + cut.U[2] * Math.sin(ph)], s = -side;
          cut.at(ph, 0, 0, p, n); kit.w(p[0], p[1], p[2], t[0] * s, t[1] * s, t[2] * s, base, 0.8, light);
          cut.at(ph, h, 0, p, n); kit.w(p[0], p[1], p[2], t[0] * s, t[1] * s, t[2] * s, base, 1.06, light); kit.w(p[0], p[1], p[2], n[0], n[1], n[2], cap, 1.08, light);
          cut.at(ph, h, 0.2 * side, p, n); kit.w(p[0], p[1], p[2], n[0], n[1], n[2], cap, 1.08, light); low.w(p[0], p[1], p[2], -t[0] * s, -t[1] * s, -t[2] * s, base, 1);
          cut.at(ph, -THICK, LIP * side, p, n); low.w(p[0], p[1], p[2], -t[0] * s, -t[1] * s, -t[2] * s, base, 0.75);
        }
        for (let y = 0; y + 1 < rows; y++) { const a = f0 + y * 4; kit.g.quad(a, a + 4, a + 5, a + 1); kit.g.quad(a + 2, a + 6, a + 7, a + 3); const b = f1 + y * 2; low.g.quad(b, b + 2, b + 3, b + 1); }
      }
    }
    // hoops around glass tubes
    if (tube && band % 2 === 0) hoop(low, r, e0, mix(pal.rail, [255, 255, 255], 0.15));
    // closed ends
    for (const e of [0, M]) if (e === (e ? e1 : e0) && !joined(track, r, e)) endCap(low, r, e, nL, nR, tube, pal.railCap);
    e0 = e1;
    if (r.S[e0] - r.S[start] > 28 || e0 >= M) flush(e0);
  }
}
/** Does another ribbon carry straight on from this end? */
function joined(track: Track, r: Ribbon, e: number) { for (const o of track.ribbons) if (o !== r) for (const f of [0, o.n - 1]) if (Math.hypot(o.P[3 * f] - r.P[3 * e], o.P[3 * f + 1] - r.P[3 * e + 1], o.P[3 * f + 2] - r.P[3 * e + 2]) < 0.4) return true; return false; }
function hoop(kit: Kit, r: Ribbon, e: number, c: RGB) {
  const g = kit.g, k = 12, f = g.pos.length / 3; for (const de of [0, 0.35]) { cut.set(r, e + de); for (let i = 0; i <= k; i++) { cut.at(-cut.aL + ((cut.aL + cut.aR) * i) / k, -0.1, 0, p, n); kit.w(p[0], p[1], p[2], -n[0], -n[1], -n[2], c); } } strip(g, f, 2, k + 1);
}
function skirt(kit: Kit, r: Ribbon, e: number, V: number, push: number, nL: number, nR: number, c: RGB, lay: Paint['lay']) {
  const f = kit.g.pos.length / 3, w = nL + nR + 1;
  for (const o of [0, push]) for (let k = 0; k < w; k++) { const u = k < nL ? k / nL - 1 : (k - nL) / nR; cut.set(r, e + V * lay(u)); const ph = u < 0 ? u * cut.aL : u * cut.aR; cut.at(ph, o ? -0.2 : Math.abs(u) === 1 ? 0 : (-cut.R / 2) * (1 - Math.cos((u < 0 ? cut.aL / nL : cut.aR / nR) / 2)), 0, p, n); kit.w(p[0] + cut.T[0] * o, p[1] + cut.T[1] * o, p[2] + cut.T[2] * o, n[0], n[1], n[2], c, 0.9); }
  strip(kit.g, f, 2, w);
}
function endCap(kit: Kit, r: Ribbon, e: number, nL: number, nR: number, tube: boolean, c: RGB) {
  const f = kit.g.pos.length / 3, w = nL + nR + 1, s = e ? 1 : -1; cut.set(r, e);
  for (const d of [0, -THICK]) for (let k = 0; k < w; k++) { const u = k < nL ? k / nL - 1 : (k - nL) / nR, ph = u < 0 ? u * cut.aL : u * cut.aR; cut.at(ph, d, !tube && Math.abs(u) === 1 ? u * LIP : 0, p, n); kit.w(p[0], p[1], p[2], cut.T[0] * s, cut.T[1] * s, cut.T[2] * s, c, d ? 0.8 : 1.05); }
  strip(kit.g, f, 2, w);
}

/** One thick chevron pointing to `dir`, centred x0 metres right of the bottom. Bends with the surface. */
function chevron(kit: Kit, r: Ribbon, e: number, dir: number, w: number, len: number, x0: number, c: RGB) {
  const t = w * 0.8, X = (g: number, k: number) => x0 + dir * (w * (1 - (2 * g) / 3) + t * (k / 2 - 0.5)), inset = r.R[Math.round(e)] < 12 ? 0.13 : 0.08;
  for (const s of [-1, 1]) for (let g = 0; g < 3; g++) for (let k = 0; k < 2; k++) { const f0 = (g / 3) * len * s, f1 = ((g + 1) / 3) * len * s; decal(kit, r, e, [[f1, X(g + 1, k)], [f1, X(g + 1, k + 1)], [f0, X(g, k + 1)], [f0, X(g, k)]], c, inset); }
}
function finishAndStart(track: Track, kit: Kit, pal: Palette, rays: Rays) {
  const W: RGB = [255, 253, 246], K: RGB = [34, 36, 48];
  for (const end of [0, 1]) {
    const { ribbon: r, i } = end ? atProgress(track, track.length) : { ribbon: track.ribbons[0], i: START.gate }, e = end ? i + (track.length - r.prog[i]) / (r.prog[i + 1] - r.prog[i] || 1) : i;
    cut.set(r, e); const xL = -cut.aL * cut.R, xR = cut.aR * cut.R;
    if (end) { const nx = Math.max(6, Math.round((xR - xL) / 1.1)), rows = 5; for (let a = 0; a < rows; a++) for (let b = 0; b < nx; b++) { const x0 = xL + ((xR - xL) * b) / nx, x1 = xL + ((xR - xL) * (b + 1)) / nx, y0 = a * 1.1, y1 = y0 + 1.1; decal(kit, r, e, [[y0, x0], [y1, x0], [y1, x1], [y0, x1]], (a + b) & 1 ? K : W, 0.08, 1.08); } }
    else startFloor(track, kit, pal);
    const d = upright(kit, r, e + (end ? 0.5 : 0)), L = -d.L - 0.45, R = d.R + 0.45; let H = d.y + 7; const o = kit.o;
    if (rays.cast(o[0], o[1] + 2, o[2], 0, 1, 0, 0, H + 2, 3) >= 0) H = d.y + 5;
    for (const x of [L, R]) { kit.lathe([[0.42, d.y - 1.6], [0.42, d.y + 0.9], [0.3, d.y + 0.9], [0.3, H + 1.7]], 8, [pal.post[0], pal.post[0], pal.post[1]], true, true, x, 0); kit.ball(x, H + 2.1, 0, 0.55, 8, 4, pal.post[0]); }
    if (end) {
      const nx = Math.max(8, Math.round((R - L) / 1)), S = (R - L) / nx; kit.box(L, H - 0.35, -0.24, R, H + 1.75, 0.24, K, 'zZ');
      for (const z of [-0.25, 0.25]) for (let a = 0; a < 2; a++) for (let b = 0; b < nx; b++) { const x0 = L + b * S, y0 = H - 0.3 + a; const v: Vec3[] = [[x0, y0, z], [x0, y0 + 1, z], [x0 + S, y0 + 1, z], [x0 + S, y0, z]]; if (z > 0) v.reverse(); kit.poly(v, (a + b) & 1 ? K : W, 1.15); }
    } else {
      kit.box(L, H, -0.3, R, H + 1.3, 0.3, pal.post[1], ''); kit.glow = true;
      for (let k = 0; k < 3; k++) { const x = (L + R) / 2 + (k - 1) * 1.5, c: RGB = k === 0 ? [255, 70, 60] : k === 1 ? [255, 205, 60] : [70, 220, 100]; for (const z of [-0.34, 0.34]) { const v: Vec3[] = []; for (let j = 0; j < 8; j++) v.push([x + Math.cos((j / 8) * 6.2832) * 0.42, H + 0.65 + Math.sin((j / 8) * 6.2832) * 0.42, z]); kit.poly(v, dim(c, 0.38)); } } kit.glow = false;
      const o = kit.o, X = kit.X, Z = kit.Z, lamps = new Float32Array(18); for (let k = 0; k < 3; k++) for (let z = 0; z < 2; z++) { const x = (L + R) / 2 + (k - 1) * 1.5, f = z ? 0.36 : -0.36; lamps.set([o[0] + X[0] * x + Z[0] * f, o[1] + H + 0.65, o[2] + X[2] * x + Z[2] * f], k * 6 + z * 3); } START_LAMPS.set(track, lamps);
    }
  }
}
function supports(track: Track, theme: ThemeId, pal: Palette, rays: Rays, out: MeshChunk[]) {
  const ground = groundHeight(track, theme), kit = new Kit(theme), sides = theme === 'toybox' ? 4 : 5; kit.foot = 0.7;
  for (const r of track.ribbons) {
    let since = 12, from = 0;
    for (let i = 3; i < r.n - 2; i += 3) {
      since += r.S[i] - r.S[i - 3]; if (since < (theme === 'candy' ? 34 : 28) || r.U[3 * i + 1] < 0.75) continue;
      const d = upright(kit, r, i), o = [...kit.o] as Vec3, X = kit.X;
      for (const x of [0, d.R + 0.5, -d.L - 0.5]) {
        const px = o[0] + X[0] * x, pz = o[2] + X[2] * x, top = o[1] + (x ? d.y - 0.15 : -THICK - 0.4 - 1.3 * Math.abs(r.T[3 * i + 1])), gy = ground(px, pz); if (gy > top - 1.5 || gy < -1e8) continue;
        if (rays.cast(px, top, pz, 0, -1, 0, 2, 400, 2.6) >= 0) continue;
        const h = top - gy, rad = 0.42 + h * 0.0025, nb = Math.max(1, Math.min(5, Math.round(h / 9))), rings: [number, number][] = [], cols: RGB[] = [];
        for (let b = 0; b <= nb; b++) { rings.push([rad, -h + (h * b) / nb]); cols.push(pal.post[(nb - b) & 1]); }
        kit.frame([px, top, pz], X, kit.Y, kit.Z).lathe(rings, sides, cols, false, true, 0, 0, Math.PI / 4);
        kit.foot = 0.9; if (x) { const w = x > 0 ? [-d.R - 0.6, 0.55] : [-0.55, d.L + 0.6]; kit.box(w[0], -1.1 + Math.min(0, -d.y), -0.35, w[1], -0.65 + Math.min(0, -d.y), 0.35, pal.post[1], ''); } else kit.box(-0.9, -0.5, -0.5, 0.9, 0.02, 0.5, pal.post[0], 'Y'); kit.foot = 0.7;
        since = 0; break;
      }
      if (i - from > 60 && kit.g.tris) { out.push(kit.g.chunk(false, 190)); kit.g = new Geo(); from = i; }
    }
    if (kit.g.tris) { out.push(kit.g.chunk(false, 190)); kit.g = new Geo(); }
  }
}

export function buildTrackMesh(track: Track, themeId: ThemeId): MeshChunk[] {
  const out: MeshChunk[] = [], paint = paintOf(track), pal = paint.pal, rays = raysFor(track), kit = new FaceKit(themeId);
  for (const r of track.ribbons) {
    const pl = plan(r), from = out.length; ribbonChunks(track, r, themeId, rays, pl, paint, out);
    for (const a of pl.arrows) { cut.set(r, a.e); if (Math.max(cut.aL, cut.aR) > 1.7) continue; const w = Math.min(1.7, Math.min(cut.aL, cut.aR) * cut.R * 0.6); chevron(kit, r, a.e, a.dir, w, 2.6, 0, pal.turn[1]); }
    if (paint.line) for (let e = 3; e < r.n - 5; e += 9) decal(kit, r, e, [[3, -0.16], [3, 0.16], [0, 0.16], [0, -0.16]], paint.line, 0.05);
    if (kit.g.tris) { out.push(kit.face().g.chunk(false, 160)); kit.g = new Geo(); }
    holes(track, r, out, from);
  }
  gadgetMesh(track, kit, pal); kit.face(); splitChunks(kit, out);
  finishAndStart(track, kit, pal, rays); kit.face(); splitChunks(kit, out);
  supports(track, themeId, pal, rays, out);
  return out;
}
