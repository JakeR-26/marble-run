import type { Track, Vec3 } from '../types.ts';
import { START, STATUS } from '../types.ts';
import { F, STRIDE } from '../sim/world.ts';
import type { World } from '../sim/world.ts';
import type { TrackIndex } from '../track/query.ts';
import { atProgress } from '../track/query.ts';
import { lookAt, mul, perspective } from './math.ts';

/** What the camera knows about a track beforehand: headings and slopes with loops ironed out, so it never follows a marble upside down. */
interface Loop { ribbon: number; i0: number; i1: number; c: Vec3; r: number; yaw: number; side: number }
interface Guide { yaw: Float32Array[]; slope: Float32Array[]; tube: Uint8Array[]; loopAt: Int16Array[]; loops: Loop[]; next: Int16Array; prev: Int16Array; /** gap in metres to the next ribbon */ gap: Float32Array; path: Float32Array /* x,y,z every 4 m of progress, heavily smoothed */; pn: number }
/** Do the once-per-track sums ahead of time. */
export const warmCamera = (t: Track) => { guideFor(t); viewsOf(t); };
const guides = new WeakMap<Track, Guide>();

const wrap = (a: number) => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const ss = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

function blur(v: Float32Array, w: number) {
  const n = v.length, o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const m = Math.min(w, i, n - 1 - i); let s = 0; for (let k = i - m; k <= i + m; k++) s += v[k]; o[i] = s / (2 * m + 1); }
  return o;
}
function guideFor(t: Track): Guide {
  let g = guides.get(t); if (g) return g;
  g = { yaw: [], slope: [], tube: [], loopAt: [], loops: [], next: new Int16Array(t.ribbons.length).fill(-1), prev: new Int16Array(t.ribbons.length).fill(-1), gap: new Float32Array(t.ribbons.length), path: new Float32Array(0), pn: 0 };
  for (const r of t.ribbons) {
    const n = r.n, yaw = new Float32Array(n), sl = new Float32Array(n), tube = new Uint8Array(n), la = new Int16Array(n).fill(-1);
    for (let i = 0; i < n; i++) if (r.aL[i] + r.aR[i] > 3.9 && r.R[i] < 7) tube[i] = 1;
    for (let i = 0; i < n; i++) {
      if (r.U[3 * i + 1] > 0 || la[i] >= 0) continue;
      let a = i, b = i; while (b < n - 1 && r.U[3 * b + 4] <= 0) b++;
      let a0 = a, b0 = b; while (a0 > 0 && r.T[3 * a0 + 1] > 0.1 && a - a0 < 60) a0--; while (b0 < n - 1 && r.T[3 * b0 + 1] < -0.3 && b0 - b < 60) b0++;
      const mid = (a + b) >> 1; let back = r.T[3 * mid] * r.T[3 * a0] + r.T[3 * mid + 2] * r.T[3 * a0 + 2]; if (back > 0) { i = b; continue; } // a barrel roll, not a loop
      const c: Vec3 = [0, 0, 0]; let lo = 1e9, hi = -1e9; for (let k = a0; k <= b0; k++) { for (let q = 0; q < 3; q++) c[q] += r.P[3 * k + q] / (b0 - a0 + 1); lo = Math.min(lo, r.P[3 * k + 1]); hi = Math.max(hi, r.P[3 * k + 1]); }
      const y = Math.atan2(r.T[3 * a0], r.T[3 * a0 + 2]), sx = -Math.cos(y), sz = Math.sin(y); // right of travel
      const shift = (r.P[3 * b0] - r.P[3 * a0]) * sx + (r.P[3 * b0 + 2] - r.P[3 * a0 + 2]) * sz;
      for (let k = a0; k <= b0; k++) la[k] = g.loops.length;
      g.loops.push({ ribbon: r.id, i0: a0, i1: b0, c, r: (hi - lo) / 2, yaw: y, side: shift > 0 ? 1 : -1 }); i = b0;
    }
    let prev = -1;
    for (let i = 0; i < n; i++) {
      const x = r.T[3 * i], z = r.T[3 * i + 2], h = Math.hypot(x, z); if (la[i] >= 0 || h < 0.35) continue;
      const y = Math.atan2(x, z); yaw[i] = prev < 0 ? y : yaw[prev] + wrap(y - yaw[prev]); sl[i] = clamp(-r.T[3 * i + 1] / h, -0.6, 1.6);
      for (let k = prev + 1; k < i; k++) { const w = prev < 0 ? 1 : (k - prev) / (i - prev); yaw[k] = prev < 0 ? yaw[i] : yaw[prev] + (yaw[i] - yaw[prev]) * w; sl[k] = prev < 0 ? sl[i] : sl[prev] + (sl[i] - sl[prev]) * w; }
      prev = i;
    }
    for (let k = prev + 1; k < n; k++) { yaw[k] = prev < 0 ? 0 : yaw[prev]; sl[k] = prev < 0 ? 0 : sl[prev]; }
    g.yaw.push(blur(yaw, 4)); g.slope.push(blur(blur(sl, 5), 3)); g.tube.push(tube); g.loopAt.push(la);
  }
  // ribbons are often laid end to end: know the neighbours so that nothing jumps at a joint
  for (const r of t.ribbons) {
    const a = 3 * (r.n - 1); let best = 26 * 26;
    for (const q of t.ribbons) if (q !== r && Math.abs(wrap(g.yaw[q.id][0] - g.yaw[r.id][r.n - 1])) < 1.2) { const d = (q.P[0] - r.P[a]) ** 2 + (q.P[1] - r.P[a + 1]) ** 2 + (q.P[2] - r.P[a + 2]) ** 2; if (d < best) { best = d; g.next[r.id] = q.id; g.gap[r.id] = Math.sqrt(d); } }
  }
  for (const r of t.ribbons) { let best = 6; for (const q of t.ribbons) if (g.next[q.id] === r.id && g.gap[q.id] < best) { best = g.gap[q.id]; g.prev[r.id] = q.id; } }
  const pn = Math.max(4, Math.floor(t.length / 4)), raw = [0, 1, 2].map(() => new Float32Array(pn));
  for (let k = 0; k < pn; k++) { const a = atProgress(t, k * 4); for (let q = 0; q < 3; q++) raw[q][k] = a.ribbon.P[3 * a.i + q]; }
  const sm = raw.map((v) => blur(blur(v, 7), 5)); g.path = new Float32Array(pn * 3); for (let k = 0; k < pn; k++) for (let q = 0; q < 3; q++) g.path[3 * k + q] = sm[q][k]; g.pn = pn;
  guides.set(t, g); return g;
}

interface Glimpse { at: number; side: number; up: number }
const glimpses = new WeakMap<Track, Glimpse[]>();
/** The liveliest stretch in each quarter of the course, and from where it can be seen without another deck in the way. */
function viewsOf(t: Track): Glimpse[] {
  let v = glimpses.get(t); if (v) return v; v = []; const g = guideFor(t), n = g.pn, score = new Float32Array(n), near = (x: number, y: number, z: number) => { let b = 1e18, at = 0; for (let k = 0; k < n; k++) { const d = (g.path[3 * k] - x) ** 2 + (g.path[3 * k + 1] - y) ** 2 + (g.path[3 * k + 2] - z) ** 2; if (d < b) { b = d; at = k; } } return at; };
  for (const o of t.obstacles) score[near(o.pos[0], o.pos[1], o.pos[2])]++; for (const l of g.loops) score[near(l.c[0], l.c[1], l.c[2])] += 7;
  for (const p of t.pads) { const r = t.ribbons[p.ribbon], i = Math.min(r.n - 1, Math.round(p.s0)); score[near(r.P[3 * i], r.P[3 * i + 1], r.P[3 * i + 2])] += p.kind === 'cannon' ? 7 : 0.5; }
  for (let k = 1; k < n; k++) if (g.path[3 * k - 2] - g.path[3 * k + 1] > 1.6) score[k] += 0.4;
  const live = blur(blur(score, 5), 3), P: Vec3 = [0, 0, 0], E: Vec3 = [0, 0, 0];
  for (let q = 0; q < 4; q++) {
    const a = Math.floor(n * (0.07 + 0.23 * q)), b = Math.floor(n * (0.07 + 0.23 * q + 0.19)); let at = a; for (let k = a; k <= b; k++) if (live[k] > live[at]) at = k;
    const i = clamp(at, 5, n - 6), dx = g.path[3 * i + 15] - g.path[3 * i - 15], dz = g.path[3 * i + 17] - g.path[3 * i - 13], l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; let best = 1e9, pick: Glimpse = { at: at * 4, side: 16, up: 15 };
    for (let k = 0; k < 3; k++) P[k] = g.path[3 * i + k];
    for (const up of [15, 10, 22]) for (const side of [16, -16, 26, -26]) {
      E[0] = P[0] - fx * 15 - fz * side; E[1] = P[1] + up; E[2] = P[2] - fz * 15 + fx * side; let bad = up === 15 ? 0 : 1; const L = Math.hypot(E[0] - P[0], E[1] - P[1], E[2] - P[2]);
      for (const r of t.ribbons) for (let j = 0; j < r.n; j += 3) { const x = r.P[3 * j] - P[0], y = r.P[3 * j + 1] - P[1], z = r.P[3 * j + 2] - P[2], w = (x * (E[0] - P[0]) + y * (E[1] - P[1]) + z * (E[2] - P[2])) / (L * L); if (w < 0.3 || w > 1.25) continue; const d = Math.hypot(x - (E[0] - P[0]) * w, y - (E[1] - P[1]) * w, z - (E[2] - P[2]) * w); if (d < 8) bad += 8 - d; }
      if (bad < best) { best = bad; pick = { at: at * 4, side, up }; }
    }
    v.push(pick);
  }
  glimpses.set(t, v); return v;
}
/** Height of segment g's surface over (x,z), or NaN if that column misses it. */
function surfaceY(ix: TrackIndex, g: number, x: number, z: number, margin: number): number {
  const r = ix.track.ribbons[ix.segRibbon[g]], e = ix.segI[g], a = 3 * e, { P, T, N, U } = r, R = r.R[e];
  if (U[a + 1] < 0.25) return NaN;
  const hh = T[a] * T[a] + T[a + 2] * T[a + 2]; if (hh < 0.05) return NaN;
  const dx = x - P[a], dz = z - P[a + 2], u = (dx * T[a] + dz * T[a + 2]) / hh, L = r.S[e + 1] - r.S[e]; if (u < -0.6 || u > L + 0.6) return NaN;
  const nn = N[a] * N[a] + N[a + 2] * N[a + 2], l = ((dx - T[a] * u) * N[a] + (dz - T[a + 2] * u) * N[a + 2]) / nn;
  const wl = R * Math.sin(Math.min(r.aL[e], 1.57)), wr = R * Math.sin(Math.min(r.aR[e], 1.57)); if (l < -wl - margin || l > wr + margin) return NaN;
  const c = clamp(l, -wl, wr); return P[a + 1] + T[a + 1] * u + N[a + 1] * c + U[a + 1] * (R - Math.sqrt(Math.max(0, R * R - c * c)));
}

export interface CamOpts { /** width / height; defaults to the aspect field */ aspect?: number; /** 0..1, less zoom-out and turning for people who get seasick */ calm?: number }

/**
 * Follows a marble. Call update() once per drawn frame with the drawn pose; matrices are ready afterwards.
 * Everything is smoothed with exact exponentials of dt, so 30 and 144 fps behave alike.
 */
export class ChaseCam {
  eye: Vec3 = [0, 0, 0];
  readonly view = new Float32Array(16); readonly proj = new Float32Array(16); readonly viewProj = new Float32Array(16);
  /** vertical, radians */ fov = 1; aspect = 16 / 9; near = 0.2; far = 420;
  /** camera yaw, radians (yaw 0 looks along +z) */ yaw = 0;
  private yawV = 0; private dist = 6.5; private height = 2.4; private slope = 0; private lookIn = 0; private fall = 0; private air = 0; private loopW = 0; private tubeW = 0; private open = 0; private orbit = 0; private lift = 0; private wall = 0;
  private anchor: Vec3 = [0, 0, 0]; private focus: Vec3 = [0, 0, 0]; private vel: Vec3 = [0, 0, 0]; private last: Vec3 = [0, 0, 0];
  private offA: Vec3 = [0, 0, 0]; private offF: Vec3 = [0, 0, 0]; private glide = 0; private glideT = 0;
  private cut = true; private who = -1; private track: Track | null = null; private rib = 0; private at = 0; private groundY = 0; private pitch = 0; private vyaw = 0;
  private tgt: Vec3 = [0, 0, 0]; private up: Vec3 = [0, 1, 0]; private from: Vec3 = [0, 0, 0]; private fromYaw = 0; private fromPitch = 0; private hand = 1;
  private loop: Loop | null = null; private floor = -1e9; private ceil = 1e9;

  /** Turned off for people who asked their system for less motion: no kicks, no shaking, no extra zoom. */ still = false;
  /** Waiting in a loaded cannon: come up and closer, there may be anything right behind it. */ hold = false; private held = 0;
  private hx = 0; private hy = 0; private hz = 0; private hit = 0; private hitT = 9; private punch = 0; private shake = 0; private clock = 0;

  /** A knock, 0..1. (x,y,z): which way the marble was thrown, any length. */
  kick(power: number, x: number, y: number, z: number) {
    if (this.still || power <= 0) return; power = Math.min(1, power); if (power < this.hit * Math.exp(-7 * this.hitT)) return;
    const l = Math.hypot(x, y, z) || 1; this.hx = x / l; this.hy = y / l; this.hz = z / l; this.hit = power; this.hitT = 0;
  }
  /** The view opens up for a moment: cannon shots, the start. */
  surge(k: number) { if (!this.still) this.punch = Math.max(this.punch, k); }

  /** Forget the past: the next update() places the camera directly. */
  snap() { this.cut = true; this.hand = 1; }

  update(dt: number, pose: ArrayLike<number>, world: World, i: number, opts?: CamOpts) {
    const raw = Math.min(Math.max(dt, 0), 1); dt = Math.min(raw, 0.1);
    const t = world.track, g = guideFor(t), s = world.s, o = i * STRIDE, st = s[o + F.STATUS], calm = opts?.calm ?? (this.still ? 1 : 0);
    const px = pose[0], py = pose[1], pz = pose[2], vx = pose[7], vy = pose[8], vz = pose[9], sp = Math.hypot(vx, vy, vz), h = Math.hypot(vx, vz);
    if (this.track !== t || this.who !== i) { this.cut = true; this.loop = null; this.track = t; this.who = i; }
    const cut = this.cut, ease = (tau: number) => (cut ? 1 : 1 - Math.exp(-dt / tau));

    // ---- where on the track are we: nearest sample round the sim's segment, with a fraction
    const seg = s[o + F.SEG] >= 0 ? s[o + F.SEG] : Math.max(0, s[o + F.SAFE]), rib = world.index.segRibbon[seg], r = t.ribbons[rib], P = r.P, e0 = world.index.segI[seg];
    let e = e0, best = 1e18; for (let k = Math.max(0, e0 - 8); k <= Math.min(r.n - 1, e0 + 8); k++) { const d = (P[3 * k] - px) ** 2 + (P[3 * k + 1] - py) ** 2 + (P[3 * k + 2] - pz) ** 2; if (d < best) { best = d; e = k; } }
    const along = clamp((px - P[3 * e]) * r.T[3 * e] + (py - P[3 * e + 1]) * r.T[3 * e + 1] + (pz - P[3 * e + 2]) * r.T[3 * e + 2], -0.5, 0.5);
    let at = clamp(e + along, 0, r.n - 1); if (!cut && rib === this.rib && Math.abs(at - this.at) < 6) at = this.at + (at - this.at) * ease(0.04);
    this.rib = rib; this.at = at;

    // ---- falling: off the track for good, or finished and rolled off the end
    const grounded = world.grounded[i] === 1; if (grounded || cut) this.groundY = py;
    const lost = st === STATUS.FALLING || s[o + F.LOST] > 0; // may still come down on something: stay above and behind, looking where it is going
    const falling = lost || (st === STATUS.FINISHED && py < this.groundY - 3);
    this.fall += ((falling ? 1 : 0) - this.fall) * ease(0.16);
    const airborne = lost || (!falling && !grounded && s[o + F.AIR] > 0.12); this.air += ((airborne ? 1 : 0) - this.air) * ease(airborne ? 0.25 : 0.4);

    // ---- teleport (respawn, or a big network correction): glide there if near, else cut
    const jump = Math.hypot(px - this.last[0], py - this.last[1], pz - this.last[2]); this.last[0] = px; this.last[1] = py; this.last[2] = pz;
    if (cut) { this.put(this.anchor, px, py, pz); this.put(this.focus, px, py, pz); this.put(this.vel, vx, vy, vz); this.glide = 0; }
    else if (jump > 3 + sp * raw * 3) {
      if (Math.hypot(px - this.anchor[0], py - this.anchor[1], pz - this.anchor[2]) > 45) { this.snap(); return void this.update(dt, pose, world, i, opts); }
      this.put(this.offA, this.anchor[0] - px, this.anchor[1] - py, this.anchor[2] - pz); this.put(this.offF, this.focus[0] - px, this.focus[1] - py, this.focus[2] - pz); this.glideT = 0; this.glide = 0.3 + Math.min(0.3, Math.hypot(this.offA[0], this.offA[1], this.offA[2]) * 0.02);
    }
    const kv = ease(0.12); this.vel[0] += (vx - this.vel[0]) * kv; this.vel[1] += (vy - this.vel[1]) * kv; this.vel[2] += (vz - this.vel[2]) * kv;
    if (this.glide > 0) {
      this.glideT += dt; const w = 1 - ss(this.glideT / this.glide), wf = 1 - ss(this.glideT / 0.3); if (this.glideT >= this.glide) this.glide = 0;
      const A = this.offA, Fo = this.offF; this.put(this.anchor, px + A[0] * w, py + A[1] * w, pz + A[2] * w); this.put(this.focus, px + Fo[0] * wf, py + Fo[1] * wf, pz + Fo[2] * wf);
    } else {
      // the eye hangs on a softly tracked anchor; the gaze follows the marble itself more closely
      this.follow(this.focus, px, py, pz, vx, vy, vz, 16, 14, 1, dt);
      if (falling && !lost) {
        const d = Math.exp(-dt / 0.22), a = this.anchor, v = this.vel; for (let k = 0; k < 3; k += 2) { a[k] += v[k] * dt * 0.6; v[k] *= d; }
      }
      else this.follow(this.anchor, px, py, pz, vx, vy, vz, 14, 9 - 5 * this.air + 3 * this.fall, 1 - 0.75 * this.air + 0.4 * this.fall, dt);
    }

    // ---- heading: the track a bit ahead leads, velocity only leans on it; in the air velocity takes over
    const lead = 2 + sp * 0.36; let want = this.read(t, g, g.yaw, rib, at + lead);
    if (h > 3) { const dv = wrap(Math.atan2(vx, vz) - want), wv = grounded ? 0.22 * Math.min(1, (h - 3) / 8) : airborne ? 0.75 * Math.min(1, (h - 3) / 5) : 0; if (Math.abs(dv) < 1.9) want += clamp(dv, -1.1, 1.1) * wv; }
    const pit = r.T[3 * e + 1] < -0.95 && r.R[e] > 7 && !falling; if (pit && h > 2) want = Math.atan2(vx, vz);
    if (lost) want = h > 2 ? Math.atan2(vx, vz) : this.yaw;
    if (st === STATUS.FINISHED && !falling) { this.orbit = Math.min(2.4, this.orbit + dt * 0.55 * ss(this.orbit + 0.15)); want += this.orbit; } else this.orbit = 0.02;
    if (cut) { this.yaw = want; this.yawV = 0; }
    else if (this.fall > 0.3 && falling && !lost) { const d = Math.exp(-dt / 0.15); this.yaw += this.yawV * 0.15 * (1 - d); this.yawV *= d; }
    else { // critically damped, solved exactly over dt, with a speed limit
      const w = 6 - 1.5 * calm, x = wrap(this.yaw - want), q = Math.exp(-w * dt), b = this.yawV + w * x; let nx = (x + b * dt) * q; const lim = (2.4 - calm) * dt; this.yawV = (this.yawV - w * b * dt) * q;
      if (nx - x > lim) { nx = x + lim; this.yawV = Math.min(this.yawV, 2.4 - calm); } else if (nx - x < -lim) { nx = x - lim; this.yawV = Math.max(this.yawV, calm - 2.4); }
      this.yaw = wrap(want + nx);
    }
    const inTurn = clamp(wrap(this.read(t, g, g.yaw, rib, at + 4 + sp * 0.95) - this.read(t, g, g.yaw, rib, at + 1)), -1.2, 1.2) * (1 - this.air); this.lookIn += (inTurn * 0.17 - this.lookIn) * ease(0.3);

    // ---- framing
    const zoom = ss((sp - 6) / 26) * (1 - 0.5 * calm), k5 = ease(0.55);
    const rush = ss((sp - 24) / 16) * (1 - calm); this.shake += ((grounded ? rush : 0) - this.shake) * ease(0.2);
    this.fov += ((57 + 15 * zoom + 9 * rush) * (Math.PI / 180) - this.fov) * k5; this.held += ((this.hold ? 1 : 0) - this.held) * ease(this.hold ? 0.25 : 0.4); this.dist += (6.5 - 2.4 * this.held + 2.1 * zoom + 1.2 * this.air - this.dist) * k5;
    this.slope += (lost ? 0.25 - this.slope : clamp(this.read(t, g, g.slope, rib, at + sp * 0.12), -0.25, 0.85) - this.slope) * ease(0.3);
    this.go(t, g, rib, at + 4 + sp * 0.5); const q = t.ribbons[this.gr], io = Math.round(this.gf), openEdge = (inTurn > 0 ? q.railR[io] < 0.1 && q.aR[io] < 1.3 : q.railL[io] < 0.1 && q.aL[io] < 1.3) && Math.abs(inTurn) > 0.25 ? 1 : 0;
    this.open += (openEdge - this.open) * ease(0.6); // rise a little where there is something to see over the edge
    this.height += (2.35 + 2.4 * this.held + 0.5 * zoom + 1.1 * this.open + 1.4 * this.air - this.height) * ease(0.35);

    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), D = this.dist, A = this.anchor, eye = this.eye;
    let ex = A[0] - sy * D, ez = A[2] - cy * D, wishY = A[1] + this.height + D * Math.max(this.slope, -0.12) * (1 - this.air * 0.6);
    // ---- in a tight bend the spot straight behind the marble lies beyond the outer wall: stay on this side of any wall too high to look over
    this.go(t, g, rib, at - D); { const v = t.ribbons[this.gr], a = Math.min(v.n - 2, Math.floor(this.gf)), m = this.gf - a, A = 3 * a, V = (k: Float32Array, q: number) => k[A + q] + (k[A + 3 + q] - k[A + q]) * m, W = (k: Float32Array) => k[a] + (k[a + 1] - k[a]) * m;
      const N0 = V(v.N, 0), N2 = V(v.N, 2), uy = V(v.U, 1), hn = Math.hypot(N0, N2); let push = 0;
      if (hn > 0.3 && uy > 0.3) { const nx = N0 / hn, nz = N2 / hn, l = (ex - V(v.P, 0)) * nx + (ez - V(v.P, 2)) * nz, sg = l > 0 ? 1 : -1, an = Math.min(1.57, W(sg > 0 ? v.aR : v.aL)), R = W(v.R), top = R - W(sg > 0 ? v.railR : v.railL), side = sg * top * Math.sin(an), up = R - top * Math.cos(an);
        const over = sg * (l - side * hn - (V(v.U, 0) * nx + V(v.U, 2) * nz) * up) + 0.9, high = V(v.P, 1) + V(v.N, 1) * side + uy * up; if (over > 0) push = sg * over * ss((high - wishY + 1.4) / 1.4) * (1 - this.fall) * (1 - this.air);
        this.wall += (push - this.wall) * ease(0.1); ex -= nx * this.wall; ez -= nz * this.wall; } else this.wall = 0; }
    if (pit) { let j = e; while (j > 0 && r.P[3 * j + 1] < wishY) j--; const R = r.R[j] - 1.2, ax = r.P[3 * j] + r.U[3 * j] * r.R[j], az = r.P[3 * j + 2] + r.U[3 * j + 2] * r.R[j], d = Math.hypot(ex - ax, ez - az); if (d > R) { ex = ax + ((ex - ax) * R) / d; ez = az + ((ez - az) * R) / d; } }
    // ---- keep out of the track: above our own piece, below whatever crosses overhead
    const ownS = at, base = A[1] + 2.4 + Math.max(0, this.slope) * D * 0.6;
    this.floor = -1e9; this.ceil = 1e9; const ix = world.index;
    if (this.fall < 0.5) {
      const ahead = Math.min(6, h * 0.25);
      this.probe(ix, g, ex, ez, 1, A[1], base, rib, ownS); this.probe(ix, g, ex + sy * 2.2, ez + cy * 2.2, 0.75, A[1], base, rib, ownS); this.probe(ix, g, ex + sy * D * 0.6, ez + cy * D * 0.6, 0.4, A[1], base, rib, ownS);
      this.probe(ix, g, ex + sy * ahead, ez + cy * ahead, 1, A[1], base, rib, ownS);
    }
    let y = Math.max(wishY, this.floor); if (y > this.ceil) y = Math.max(this.ceil, A[1] + 0.9);
    const lift = y - wishY; this.lift += (lift - this.lift) * ease(lift < this.lift && lift < 0 ? 0.09 : lift > 0 ? 0.1 : 0.35);
    let ey = wishY + this.lift;

    // ---- tubes: ride along the axis behind the marble
    let near = 1e9; if (!lost) for (let k = -D - 1; k <= 14; k++) { this.go(t, g, rib, at + k); if (g.tube[this.gr][Math.floor(this.gf)]) { const d = k > 5 ? k - 5 : 0; if (d < near) near = d; } }
    this.tubeW += ((near < 1e8 ? 1 - ss(near / 8) : 0) - this.tubeW) * ease(0.12);
    if (this.tubeW > 0.002) {
      this.go(t, g, rib, at - D * 0.8); const v = t.ribbons[this.gr], f = this.gf, a = Math.min(v.n - 2, Math.floor(f)), m = f - a, u = Math.min(v.R[a] + (v.R[a + 1] - v.R[a]) * m, 2.6), w = ss(this.tubeW), x = this.gx;
      const c = (k: number) => { const i = 3 * a + k; return v.P[i] + (v.P[i + 3] - v.P[i]) * m + (v.U[i] + (v.U[i + 3] - v.U[i]) * m) * u + v.T[i] * x; };
      ex += (c(0) - ex) * w; ey += (c(1) - ey) * w; ez += (c(2) - ez) * w;
    }
    // ---- loops: step aside to where the exit goes and watch the marble go round
    let lw = 0, lp = this.loop; if (!lost) for (const l of g.loops) { const a = this.reach(t, g, rib, at, l.ribbon, l.i0), b = this.reach(t, g, rib, at, l.ribbon, l.i1), w = a > 1e8 ? 0 : a > 0 ? 1 - ss(a / 24) : b < 0 ? 1 - ss(-b / 28) : 1; if (w > lw) { lw = w; lp = this.loop = l; } }
    lw *= 1 - this.held; this.loopW += (lw - this.loopW) * ease(0.12);
    let fx = this.focus[0], fy = this.focus[1], fz = this.focus[2];
    if (lp && this.loopW > 0.002) {
      const w = this.loopW, a = lp.yaw + Math.PI + lp.side * 1.3, R = lp.r * 1.4; // side +1 = right of travel. Nearly side-on and close: from there no wall hides the marble
      fx += (lp.c[0] - fx) * w * 0.55; fy += (lp.c[1] - fy) * w * 0.55; fz += (lp.c[2] - fz) * w * 0.55;
      // swing round the gaze point rather than cutting across it
      const ax = ex - fx, ay = ey - fy, az = ez - fz, bx = lp.c[0] + Math.sin(a) * R - fx, by = lp.c[1] - fy, bz = lp.c[2] + Math.cos(a) * R - fz, ha = Math.hypot(ax, az), hb = Math.hypot(bx, bz);
      const t0 = Math.atan2(ax, az), th = t0 + wrap(Math.atan2(bx, bz) - t0) * w, hr = ha + (hb - ha) * w; ex = fx + Math.sin(th) * hr; ez = fz + Math.cos(th) * hr; ey = fy + ay + (by - ay) * w;
    }
    if (this.fall > 0.02) { const y = world.ground(ex, ez) + 1.6; if (ey < y) ey += (y - ey) * this.fall; }
    eye[0] = ex; eye[1] = ey; eye[2] = ez;

    // ---- gaze: marble in the lower third, turned a little into the bend; straight at it in falls and loops
    const gx = fx - ex, gy = fy - ey, gz = fz - ez, direct = clamp(this.fall + this.loopW, 0, 1), third = Math.atan(0.36 * Math.tan(this.fov / 2)) * (1 - 0.35 * this.air);
    this.vyaw = Math.atan2(gx, gz) + this.lookIn * (1 - direct); this.pitch = clamp(Math.atan2(gy, Math.hypot(gx, gz)) + third * (1 - direct), -1.45, 0.9);
    this.finish(opts?.aspect, dt); this.cut = false;
  }

  private gr = 0; private gf = 0; private gx = 0;
  /** Walks to sample f of ribbon rib, over the joints to its neighbours. Leaves ribbon, sample and overshoot past a loose end in gr, gf, gx. */
  private go(t: Track, g: Guide, rib: number, f: number) {
    for (let k = 0; k < 4; k++) {
      const n = t.ribbons[rib].n - 1;
      if (f > n && g.next[rib] >= 0) { f = Math.max(0, f - n - g.gap[rib]); rib = g.next[rib]; } else if (f < 0 && g.prev[rib] >= 0) { rib = g.prev[rib]; f += t.ribbons[rib].n - 1; } else break;
    }
    const n = t.ribbons[rib].n - 1; this.gr = rib; this.gf = clamp(f, 0, n); this.gx = f - this.gf;
  }
  private read(t: Track, g: Guide, v: Float32Array[], rib: number, f: number): number { this.go(t, g, rib, f); const q = v[this.gr], a = Math.min(q.length - 2, Math.floor(this.gf)); return q[a] + (q[a + 1] - q[a]) * (this.gf - a); }
  /** Metres from sample `at` of ribbon rib forward to sample e of ribbon q, 1e9 if they are not neighbours. */
  private reach(t: Track, g: Guide, rib: number, at: number, q: number, e: number): number {
    return q === rib ? e - at : g.next[rib] === q ? t.ribbons[rib].n - 1 - at + g.gap[rib] + e : g.prev[rib] === q ? e - (t.ribbons[q].n - 1) - at : 1e9;
  }
  private probe(ix: TrackIndex, g: Guide, x: number, z: number, f: number, my: number, base: number, rib: number, ownS: number) {
    const col = ix.column(x, z);
    for (let k = 0; k < col.length; k++) {
      const c = col[k], y = surfaceY(ix, c, x, z, 0.8); if (y !== y) continue;
      const q = ix.segRibbon[c], e = ix.segI[c], own = Math.abs(this.reach(ix.track, g, rib, ownS, q, e)) < 28;
      if (g.loopAt[q][e] >= 0) continue;
      if (own || y < base) { if (f === 1) { const top = g.tube[q][e] ? (own ? -1e9 : y + 2 * ix.track.ribbons[q].R[e]) : y; if (own || top < base) this.floor = Math.max(this.floor, top + 1.5); } }
      else this.ceil = Math.min(this.ceil, my + (y - 1.1 - my) / f); // sight line to the marble passes under it
    }
  }
  private put(v: Vec3, x: number, y: number, z: number) { v[0] = x; v[1] = y; v[2] = z; }
  /** Tracks a moving point without lag at constant velocity. ff: share of the vertical velocity fed forward. */
  private follow(a: Vec3, x: number, y: number, z: number, vx: number, vy: number, vz: number, k: number, ky: number, ff: number, dt: number) {
    const q = Math.exp(-k * dt), qy = Math.exp(-ky * dt); a[0] = x + (a[0] + vx * dt - x) * q; a[2] = z + (a[2] + vz * dt - z) * q; a[1] = y + (a[1] + vy * ff * dt - y) * qy;
  }
  private finish(aspect: number | undefined, dt: number, still = this.still) {
    if (aspect) this.aspect = aspect;
    let { pitch, vyaw } = this; const e = this.eye;
    if (this.hand < 1) { // coming out of the intro
      this.hand = Math.min(1, this.hand + dt / 1.1); const w = 1 - ss(this.hand); for (let k = 0; k < 3; k++) e[k] += (this.from[k] - e[k]) * w; vyaw += wrap(this.fromYaw - vyaw) * w; pitch += (this.fromPitch - pitch) * w;
    }
    this.hitT += dt; this.clock += dt; this.punch *= Math.exp(-dt / 0.35); let roll = 0, squash = 0;
    if (!still) {
      if (this.hitT < 0.9) { const d = this.hit * Math.exp(-6.5 * this.hitT), w = Math.sin(27 * this.hitT) * d * 0.42; e[0] += this.hx * w; e[1] += this.hy * w; e[2] += this.hz * w; roll = Math.sin(23 * this.hitT) * d * 0.045 * (this.hx * Math.cos(vyaw) - this.hz * Math.sin(vyaw) > 0 ? 1 : -1); squash = Math.cos(24 * this.hitT) * d * 0.075; }
      if (this.shake > 0.01) { const t = this.clock, a = this.shake * 0.035; e[1] += a * (Math.sin(t * 61) + Math.sin(t * 97 + 1)); pitch += a * 0.05 * Math.sin(t * 83); roll += a * 0.12 * Math.sin(t * 47); }
    }
    this.up[0] = -Math.cos(vyaw) * Math.sin(roll); this.up[1] = Math.cos(roll); this.up[2] = Math.sin(vyaw) * Math.sin(roll);
    const c = Math.cos(pitch); this.tgt[0] = e[0] + Math.sin(vyaw) * c; this.tgt[1] = e[1] + Math.sin(pitch); this.tgt[2] = e[2] + Math.cos(vyaw) * c;
    // on narrow windows keep the horizontal view from closing up
    const wide = this.fov + this.punch * 0.22, fov = this.aspect < 1.2 ? 2 * Math.atan(Math.tan(wide / 2) * Math.min(1.7, 1.2 / this.aspect)) : wide;
    lookAt(this.view, e, this.tgt, this.up); perspective(this.proj, fov, this.aspect, this.near, this.far); if (squash) { this.proj[0] *= 1 + squash; this.proj[5] *= 1 - squash; } mul(this.viewProj, this.proj, this.view);
  }

  /**
   * The countdown: from in front of the gate along the row of marbles, up over the end of it and round behind them, arriving at t = dur.
   * The next update() blends over to the player's own marble.
   */
  lineup(t: number, track: Track, dur: number) {
    const s = track.spawns, n = s.length, a = s[0], b = s[n - 1], e = this.eye, half = Math.max(5, 6 * START.lane), y = track.spawnYaw, fx = Math.sin(y), fz = Math.cos(y);
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, cz = (a[2] + b[2]) / 2;
    const wide = Math.tan(0.52) * (this.aspect < 1.2 ? Math.min(1.7, 1.2 / this.aspect) : 1) * this.aspect, far = Math.max(8, (half + 0.8) / wide + 1.5); // the whole row fits, on a phone too
    const u = clamp(t / dur, 0, 1), swing = ss((u - 0.42) / 0.58), th = (Math.PI - 0.62 + 0.3 * Math.min(1, u / 0.42)) * (1 - swing), d = far + (9 - far) * swing + 2.5 * Math.sin(Math.PI * swing), up = 4.4 - 0.6 * swing + 5 * Math.sin(Math.PI * swing);
    // th = pi: ahead of them looking back; 0: behind them. Right of travel is (-cos yaw, sin yaw)
    const c = -Math.cos(th), sd = Math.sin(th); e[0] = cx + fx * c * d - fz * sd * d; e[1] = cy + up; e[2] = cz + fz * c * d + fx * sd * d;
    const look = 6 * swing, gx = cx + fx * look - e[0], gy = cy + 0.4 - e[1], gz = cz + fz * look - e[2]; this.vyaw = Math.atan2(gx, gz); this.pitch = Math.atan2(gy, Math.hypot(gx, gz)); this.fov = 1.04; this.hand = 1; this.finish(undefined, 0, true);
    const p = this.from; p[0] = e[0]; p[1] = e[1]; p[2] = e[2]; this.fromYaw = this.vyaw; this.fromPitch = this.pitch; this.yaw = this.vyaw; this.cut = true; this.hand = 0;
  }
  /**
   * Before the countdown: a few glimpses of the course in the order they will come, each gliding along one stretch where something goes on.
   * Which stretches those are has nothing to do with shortcuts; those are for the players to find.
   */
  preview(t: number, track: Track, dur: number) {
    const v = viewsOf(track), n = v.length, u = clamp(t / dur, 0, 0.9999) * n, k = Math.floor(u), g = guideFor(track), { at, side, up } = v[k], m = this.still ? 0.5 : u - k, e = this.eye, p = this.from, q = this.tgt;
    this.path(g, at - 20, p); this.path(g, at + 20, q); const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; this.path(g, at + (m - 0.5) * 44, p);
    e[0] = p[0] - fx * 15 - fz * side; e[1] = p[1] + up; e[2] = p[2] - fz * 15 + fx * side; this.path(g, at + (m - 0.5) * 44 + 8, q);
    const gx = q[0] - e[0], gy = q[1] - e[1], gz = q[2] - e[2]; this.vyaw = Math.atan2(gx, gz); this.pitch = Math.atan2(gy, Math.hypot(gx, gz)); this.fov = 1.05; this.hand = 1; this.finish(undefined, 0, true); this.yaw = this.vyaw; this.cut = true;
  }
  /**
   * Fly-over. Without `dur` it wanders down the whole course and starts over (menus). With `dur` it sweeps back up the
   * first part of the run and arrives behind the grid at t = dur (countdown). The next update() blends over if it is near, else cuts.
   */
  intro(t: number, track: Track, dur = 0) {
    const g = guideFor(track), n = g.pn, len = (n - 1) * 4; let at: number, side: number, up: number, back: number;
    if (dur > 0) { const u = ss(t / dur); at = Math.min(len * 0.5, 170) * (1 - u); side = 20 * (1 - u) ** 0.7; up = 20 - 14 * u; back = 14 - 2 * u; }
    else { const speed = clamp(len / 40, 14, 26); at = (((t * speed) % len) + len) % len; side = 24 * Math.sin(t * 0.11 + 0.9); up = 19 + 4 * Math.sin(t * 0.17); back = 20; }
    const p = this.from, q = this.tgt; this.path(g, at, p); this.path(g, at + 14, q);
    let dx = q[0] - p[0], dz = q[2] - p[2]; this.path(g, at - 14, q); dx += p[0] - q[0]; dz += p[2] - q[2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (dur > 0 && at < 20) { const w = 1 - at / 20, y = track.spawnYaw; dx += (Math.sin(y) - dx) * w; dz += (Math.cos(y) - dz) * w; }
    const e = this.eye; e[0] = p[0] - dx * back - dz * side; e[1] = p[1] + up; e[2] = p[2] - dz * back + dx * side;
    this.path(g, at + 10, q); const gx = q[0] - e[0], gy = q[1] - e[1], gz = q[2] - e[2];
    this.vyaw = Math.atan2(gx, gz); this.pitch = Math.atan2(gy, Math.hypot(gx, gz)) + 0.06; this.fov = 1.02; this.hand = 1; this.finish(undefined, 0);
    p[0] = e[0]; p[1] = e[1]; p[2] = e[2]; this.fromYaw = this.vyaw; this.fromPitch = this.pitch; this.yaw = this.vyaw; this.cut = true;
    const s = track.spawns[0]; this.hand = s && Math.hypot(e[0] - s[0], e[1] - s[1], e[2] - s[2]) < 60 ? 0 : 1;
  }
  private path(g: Guide, at: number, out: Vec3) { const f = clamp(at / 4, 0, g.pn - 1), a = Math.min(g.pn - 2, Math.floor(f)), w = f - a; for (let k = 0; k < 3; k++) out[k] = g.path[3 * a + k] * (1 - w) + g.path[3 * a + 3 + k] * w; }
}
