import type { Obstacle, Pad, Track, SimEvent, SimEventType, Ribbon } from '../types.ts';
import type { SizeId } from '../types.ts';
import { DT, EASE_STEPS, MARBLE_R, IN_BOOST, IN_BRAKE, IN_DASH, IN_EASE, IN_HOP, IN_LEFT, IN_RESET, IN_RIGHT, STATUS, TICK_RATE } from '../types.ts';
import { groundHeight } from '../render/scenery.ts';
import { TrackIndex } from '../track/query.ts';
import { flipperAngle, flipperRate, pistonUp, trapOpen } from './motion.ts';

/** All feel knobs in one place. */
export const TUNE = {
  gravity: 22, drag: 0.0045, roll: 0.10, steer: 3.4, airSteer: 1.0, /** what counts as a loop (1/m of upward bend), how much steering gains there per m/s2 of pressure, and the most it may push as a share of that pressure */ loopBend: 0.06, loopBite: 0.12, loopMost: 0.5, /** a spiral: bends one way for at least this long, tighter than so much (1/m), and counts in full from so long (radians); steering in from its outer wall takes off up to all of the sideways pressure, half of it at a push of so much (m/s2) */ coilFrom: 3.8, coilBend: 0.005, coilFull: 5, coilHalf: 0.5, /** height of the hop (m), the same for everybody, and the least time between two */ hop: 0.6, hopEvery: 0.6, /** a hop is well timed from this long before landing, */ tapEarly: 0.15, /** until this long after it, or this long either side of a lip */ tapLate: 0.12, /** how much of the energy of a big drop such a landing turns into speed, and the most that adds (m/s) */ keepDrop: 0.6, keepMost: 5, /** off the lip of a ramp: times the speed, at most so much more (m/s), and times the hop */ lipSpeed: 1.12, lipMost: 3, lipHop: 1.2,
  /** seconds between two dashes, and before the first */ dashEvery: 3, dashFirst: 2, /** at this speed a dash is as much forward as sideways */ dashTurn: 28, /** how much of the forward part counts: it is for dodging, not for speeding */ dashOn: 0.35, /** a dash goes full out for this long (s), then the marble bites again: per second, on the ground only */ dashFull: 0.18, dashGrip: 4.5, brake: 2.6, boost: 7.0, boostTime: 2.4, boostMaxSpeed: 11,
  restitution: 0.22, bounceMin: 2.2, friction: 0.55, lateralDamp: 0.35, pivotDamp: 0.8,
  marbleRest: 0.85, marbleRestMin: 0.8, /** extra bump speed when marbles knock, eased in with impact */ marbleKick: 1.6, /** and this much more from a dash */ dashKick: 5, marbleFriction: 0.08, pegRest: 0.45, bumperSpeed: 9,
  shell: 0.18, fallDelay: 0.7, maxAir: 7, stuckTime: 3.0, stuckSpeed: 0.7, stallTime: 7, /** slipstream: pull (m/s2) towards a marble ahead, reach in metres */ draft: 3.2, draftReach: 9, /** the further behind the leader, the better a marble rolls: up to this many m/s2 */ catchUp: 0.6, catchFrom: 25, catchFull: 160, respawnSpeed: 4.5, ghostTime: 0.05, /** least time between two resets */ resetEvery: 1, /** off the track: what the ground takes off per second (m/s) */ dirt: 3, maxSpeed: 48,
};
/**
 * Doubles per marble in `s`: pos, vel, angular vel, then progress bookkeeping. This block IS the network state: everything that
 * influences the future lives here (plus tick, startTick and inputs), so load() + the same inputs reproduces a run exactly.
 * AIR: seconds since the last surface contact (0 = rolling). LOST: seconds since falling off. HIGH: progress high-water mark,
 * STALL: seconds without real gain on HIGH, TRY: respawns in a row without getting anywhere (decays with progress).
 * HOP: seconds until the next hop is allowed; held above 0 while the key stays down. AGAIN: seconds until the next reset is allowed.
 * DASH: seconds until the next dash, like HOP. DX, DY, DZ: what is left of the sideways speed the last dash lent; the ground takes it back, the air does not.
 * TAP: seconds since the hop key went down, counting below 0 once it is up again and forgotten soon after. LAND: seconds left in which a hop still counts as right on landing, KEEP: the speed along the track (m/s) that one gives back.
 * Off the track (LOST > 0) nothing puts a marble back except the reset key, coming to rest, or falling out of the world: until then any track it touches takes it in again.
 */
export const F = { X: 0, Y: 1, Z: 2, VX: 3, VY: 4, VZ: 5, WX: 6, WY: 7, WZ: 8, PROG: 9, SAFE: 10, AIR: 11, LOST: 12, BOOST: 13, GHOST: 14, STUCK: 15, STATUS: 16, FINISH: 17, FALLS: 18, SEG: 19, HIGH: 20, STALL: 21, TRY: 22, HOP: 23, AGAIN: 24, DASH: 25, DX: 26, DY: 27, DZ: 28, TAP: 29, LAND: 30, KEEP: 31 } as const;
export const STRIDE = 32;
const Rm = MARBLE_R, sqrt = Math.sqrt;
/** Height of a hop (m) for a setting of the host's slider: 0 at 0, TUNE.hop at 0.5, three times that at 1. */
export const hopHeight = (x: number) => Math.round(TUNE.hop * 3 * Math.max(0, Math.min(1, x)) ** 1.585 * 1000) / 1000;
/** Seconds between dashes for a setting of the host's slider: 9 at the slow end, TUNE.dashEvery at 0.5, 1 at the quick end; 0 at 0, which means no dashing at all. */
export const rechargeTime = (x: number) => (x <= 0 ? 0 : Math.round(TUNE.dashEvery * 9 ** (0.5 - Math.min(1, x)) * 100) / 100);
/** Side push (m/s2) for a setting of the host's slider: 0 at 0, TUNE.steer at the default 0.5, three times that at 1. */
export const steerForce = (x: number) => Math.round(TUNE.steer * 3 * Math.max(0, Math.min(1, x)) ** 1.585 * 1000) / 1000;
/**
 * The three marbles. r: radius, m: mass (only counts in knocks), turn: times the usual push, dash: speed of a dash (m/s), fall: times gravity during a hop, so all reach the same height and the heavy one is down again sooner, drag: times the usual air drag, on the ground only, so that jumps and cannons carry everybody equally far; go: times the usual pull after a respawn.
 * Small ones turn best, dash and hop furthest (often further than meant), but get shoved about and run out of puff on fast stretches; large ones are the other way round. Drag is what evens out their average finishing times.
 */
export const SIZES: Record<SizeId, { r: number; m: number; turn: number; dash: number; fall: number; drag: number; go: number }> = {
  small: { r: 0.42, m: 0.6, turn: 1.3, dash: 9, fall: 0.8, drag: 1.22, go: 1.2 }, medium: { r: MARBLE_R, m: 1, turn: 1, dash: 7.5, fall: 1, drag: 1, go: 1 }, large: { r: 0.6, m: 1.75, turn: 0.75, dash: 6.5, fall: 1.2, drag: 0.715, go: 0.9 },
};
export const SIZE_IDS: readonly SizeId[] = ['small', 'medium', 'large'];
const R_MAX = 0.6;
/** Per-track tables shared by all worlds on the same index: where to put a marble back, finish planes, obstacle reach. */
interface Prep { /** per ribbon: 1 where it ends in mid-air, not in more road */ lip: Uint8Array; /** per ribbon: true derivative of the centre line at each sample (loops drift sideways, so T is not it) */ dP: Float32Array[]; /** per ribbon and sample: how tightly it bends to the side (1/m, right is positive) where it is part of a long spiral, else 0 */ coil: Float32Array[]; spot: Int32Array; finish: Float64Array; finishSeg: Int32Array; obs: Float64Array; /** obstacles within reach of each 6 m column of the map */ obsCells: Map<number, Int32Array>; /** per segment: the patches lying on it, and the trapdoors among them (null = none) */ pads: (Int32Array | null)[]; traps: (Pad[] | null)[]; ground: (x: number, z: number) => number }
const PREP = new WeakMap<TrackIndex, Prep>();

/**
 * Fixed-step marble simulation. Same code on host and clients. No allocation in step() except events.
 * s[i*STRIDE+F.SAFE / F.SEG] hold global segment ids (last safe spot / last contact).
 */
export class World {
  readonly track: Track; readonly index: TrackIndex; readonly n: number;
  s: Float64Array; q: Float64Array; // q: visual orientation quaternion xyzw per marble (local, not synced)
  inputs: Uint8Array; tick = 0; startTick = 0;
  /** side push of left and right, see steerForce(); the same for everybody */ steer = TUNE.steer;
  /** how high marbles hop, see hopHeight(), and how long a dash takes to come back, see rechargeTime() */ hopUp = TUNE.hop; recharge = TUNE.dashEvery;
  /** per marble, set before the start: see SIZES */ rad: Float64Array; private kind: (typeof SIZES)[SizeId][];
  events: SimEvent[] = []; emitEvents = true;
  /** contact info of the last step, for camera/fx: 1 if touching a ribbon, and the up normal. Output only. */
  grounded: Uint8Array; normal: Float64Array;
  /** 1 while marble i sits in somebody's slipstream. Output only. */
  draft: Uint8Array;
  private readonly prep: Prep;
  private readonly prev: Float64Array; // positions at the start of the tick (scratch)
  private readonly cellKey: Float64Array; private readonly cellList: Int32Array[]; // memo of the last column lookup
  private readonly obsKey: Float64Array; private readonly obsList: Int32Array[]; // the same for obstacles

  constructor(track: Track, n: number, index?: TrackIndex) {
    this.track = track; this.n = n; this.index = index ?? new TrackIndex(track);
    this.s = new Float64Array(n * STRIDE); this.q = new Float64Array(n * 4); this.inputs = new Uint8Array(n);
    this.rad = new Float64Array(n).fill(Rm); this.kind = new Array(n).fill(SIZES.medium);
    this.grounded = new Uint8Array(n); this.normal = new Float64Array(n * 3); this.prev = new Float64Array(n * 3);
    this.draft = new Uint8Array(n); this.obsKey = new Float64Array(n).fill(-1); this.obsList = new Array<Int32Array>(n).fill(NONE);
    this.cellKey = new Float64Array(n).fill(-1); this.cellList = new Array<Int32Array>(n).fill(NONE);
    let p = PREP.get(this.index); if (!p) PREP.set(this.index, (p = prepare(track, this.index))); this.prep = p;
    for (let i = 0; i < n; i++) this.place(i, i);
  }
  setSize(i: number, size: SizeId) { this.kind[i] = SIZES[size] ?? SIZES.medium; this.rad[i] = this.kind[i].r; }
  /** Same marbles and rules as in another world on this track. */
  like(w: World) { this.startTick = w.startTick; this.steer = w.steer; this.hopUp = w.hopUp; this.recharge = w.recharge; this.rad.set(w.rad); this.kind = w.kind.slice(); return this; }
  /** Put marble i on grid spot `spot`, held until startTick. */
  place(i: number, spot: number) {
    const o = i * STRIDE, s = this.s, p = this.track.spawns[spot % this.track.spawns.length];
    s.fill(0, o, o + STRIDE); s[o] = p[0]; s[o + 1] = p[1] + (this.rad[i] - Rm) * 1.1; s[o + 2] = p[2]; s[o + F.STATUS] = STATUS.HELD; s[o + F.DASH] = TUNE.dashFirst;
    this.q.fill(0, i * 4, i * 4 + 4); this.q[i * 4 + 3] = 1; this.normal.fill(0, i * 3, i * 3 + 3); this.normal[i * 3 + 1] = 1; this.grounded[i] = 1;
  }
  private ev(type: SimEventType, i: number, j: number, strength: number) {
    if (!this.emitEvents) return; const o = i * STRIDE, s = this.s;
    this.events.push({ type, tick: this.tick, i, j, strength, x: s[o], y: s[o + 1], z: s[o + 2] });
  }
  /** Height of the land under a point, -Infinity or far below where there is none. */
  ground(x: number, z: number) { return this.prep.ground(x, z); }
  /** Off the track for a while and not about to land on any: what bots go by to reset. */
  hopeless(i: number): boolean {
    const s = this.s, o = i * STRIDE; if (s[o + F.AIR] > TUNE.maxAir || s[o + F.LOST] > 2.6) return true;
    return s[o + F.LOST] >= TUNE.fallDelay && flight(this.track, this.index, s[o], s[o + 1], s[o + 2], s[o + 3], s[o + 4], s[o + 5], this.track.length + PAST, -1, 3) < 0;
  }
  speed(i: number) { const o = i * STRIDE + F.VX, s = this.s, x = s[o], y = s[o + 1], z = s[o + 2]; return sqrt(x * x + y * y + z * z); }

  step() {
    this.tick++;
    const s = this.s, n = this.n, time = this.tick * DT;
    if (this.tick > this.startTick) {
      for (let o = F.STATUS; o < s.length; o += STRIDE) if (s[o] === STATUS.HELD) s[o] = STATUS.RACING;
      if (this.tick === this.startTick + 1) this.ev('go', 0, -1, 1);
    }
    for (let i = 0; i < n; i++) if (s[i * STRIDE + F.STATUS] !== STATUS.HELD) this.integrate(i);
    this.marbles(); if (this.tick % 4 === 0) this.slipstream();
    for (let i = 0; i < n; i++) if (s[i * STRIDE + F.STATUS] !== STATUS.HELD) { this.obstacles(i, time); this.ribbons(i); this.bookkeep(i); }
  }

  private readonly face = new Float64Array(3);
  /** Which way the surface under the marble faces, into `face`; worked out from the state alone (the normal of the last contact is not part of it). */
  private facing(o: number) {
    const s = this.s, seg = s[o + F.SEG], r = this.track.ribbons[this.index.segRibbon[seg]], a = 3 * this.index.segI[seg], P = r.P, N = r.N, U = r.U, R = r.R[this.index.segI[seg]];
    const px = s[o] - P[a], py = s[o + 1] - P[a + 1], pz = s[o + 2] - P[a + 2], x = -(px * N[a] + py * N[a + 1] + pz * N[a + 2]), y = R - (px * U[a] + py * U[a + 1] + pz * U[a + 2]), l = sqrt(x * x + y * y) || 1;
    const f = this.face; f[0] = (N[a] * x + U[a] * y) / l; f[1] = (N[a + 1] * x + U[a + 1] * y) / l; f[2] = (N[a + 2] * x + U[a + 2] * y) / l; return f;
  }
  /** How hard (m/s2) the bend of a loop presses the marble on to the track; 0 anywhere that does not curl up like one. */
  pressed(o: number): number {
    const s = this.s, seg = s[o + F.SEG], r = this.track.ribbons[this.index.segRibbon[seg]], e = this.index.segI[seg], a = 3 * e, b = a + 3, T = r.T, U = r.U;
    const k = ((T[b] - T[a]) * U[a] + (T[b + 1] - T[a + 1]) * U[a + 1] + (T[b + 2] - T[a + 2]) * U[a + 2]) / (r.S[e + 1] - r.S[e]); if (k < TUNE.loopBend) return 0;
    const v = s[o + 3] * T[a] + s[o + 4] * T[a + 1] + s[o + 5] * T[a + 2]; return v > 4 ? v * v * k : 0;
  }
  /** How hard (m/s2) a long spiral slings the marble against its outer wall, as far as steering that way (1 right, -1 left) leads off it; fades out towards the middle of the road. */
  private slung(o: number, way: number): number {
    const s = this.s, seg = s[o + F.SEG], id = this.index.segRibbon[seg], e = this.index.segI[seg], k = this.prep.coil[id][e] * way; if (k <= 0) return 0;
    const r = this.track.ribbons[id], a = 3 * e, P = r.P, N = r.N, U = r.U, T = r.T, v = s[o + 3] * T[a] + s[o + 4] * T[a + 1] + s[o + 5] * T[a + 2]; if (v <= 4) return 0;
    const x = s[o] - P[a], y = s[o + 1] - P[a + 1], z = s[o + 2] - P[a + 2], out = Math.atan2(-way * (x * N[a] + y * N[a + 1] + z * N[a + 2]), r.R[e] - (x * U[a] + y * U[a + 1] + z * U[a + 2])) / (way > 0 ? r.aL[e] : r.aR[e]);
    return out <= 0 ? 0 : v * v * k * Math.min(1, out * 2.5);
  }
  /** Is the marble within reach of the lip of a ramp, about to leave it or only just gone? */
  private atLip(o: number): boolean {
    const s = this.s, seg = s[o + F.SEG], id = this.index.segRibbon[seg]; if (this.prep.lip[id] === 0) return false;
    const r = this.track.ribbons[id], z = r.n - 1, a = 3 * z, T = r.T, v = s[o + 3] * T[a] + s[o + 4] * T[a + 1] + s[o + 5] * T[a + 2]; if (v < 5 || this.index.segI[seg] < z - 12) return false;
    const d = (s[o] - r.P[a]) * T[a] + (s[o + 1] - r.P[a + 1]) * T[a + 1] + (s[o + 2] - r.P[a + 2]) * T[a + 2]; return d > -v * TUNE.tapLate - 0.3 && d < v * TUNE.tapLate + 0.3;
  }
  /** Touching down after some time in the air, at (vx,vy,vz) on a surface facing (nx,ny,nz): what a well-timed hop would make of it. */
  private landed(i: number, o: number, vx: number, vy: number, vz: number, nx: number, ny: number, nz: number) {
    const s = this.s, vn = vx * nx + vy * ny + vz * nz, along = Math.max(0, vx * vx + vy * vy + vz * vz - vn * vn), own = 2.6 * TUNE.gravity * this.kind[i].fall * this.hopUp; // what the hop itself put in does not pay
    s[o + F.LAND] = TUNE.tapLate; const px = s[o + 3], py = s[o + 4], pz = s[o + 5], pn = px * nx + py * ny + pz * nz, now = sqrt(Math.max(0, px * px + py * py + pz * pz - pn * pn));
    s[o + F.KEEP] = Math.max(0, Math.min(sqrt(along) + TUNE.keepMost, sqrt(along + TUNE.keepDrop * Math.max(0, vn * vn - own))) - now);
    if (Math.abs(s[o + F.TAP]) <= TUNE.tapEarly) s[o + F.HOP] = 0; else if (s[o + F.TAP] < 0) s[o + F.TAP] = 0; // pressed too soon, that is over
  }
  /** Straight off the surface. Off steep walls and ceilings only while a loop presses the marble on to them, and then half as hard: enough to come away from its side. */
  private hop(i: number, o: number) {
    const s = this.s, f = this.facing(o), nx = f[0], ny = f[1], nz = f[2], G = TUNE.gravity * this.kind[i].fall, loop = ny < 0.4; let v = sqrt(2 * G * this.hopUp) * (loop ? 0.5 : 1); if (v === 0 || (loop && this.pressed(o) < TUNE.gravity)) return;
    const land = s[o + F.LAND] > 0 && Math.abs(s[o + F.TAP]) <= TUNE.tapEarly + TUNE.tapLate, lip = this.atLip(o); if (land || lip) this.carry(i, o, land ? s[o + F.KEEP] : 0, lip); s[o + F.LAND] = s[o + F.KEEP] = 0; if (lip) v *= TUNE.lipHop;
    let d = v - (s[o + 3] * nx + s[o + 4] * ny + s[o + 5] * nz); if (loop) d = v; // it follows the curve, so there is nothing to make up for
    s[o + F.HOP] = Math.max(TUNE.hopEvery, (2 * v) / G + 0.1); if (d <= 0) return;
    s[o + 3] += nx * d; s[o + 4] += ny * d; s[o + 5] += nz * d; this.ev('hop', i, land || lip ? -2 : -1, v); // j = -2: well timed
  }
  /** A well-timed hop: so much of the speed along the surface `face` is given back, and more of it off a lip. Rolling at that speed, or the ground would take it again. */
  private carry(i: number, o: number, keep: number, lip: boolean) {
    const s = this.s, [nx, ny, nz] = this.face, R = this.rad[i], v = s[o + 3] * nx + s[o + 4] * ny + s[o + 5] * nz, x = s[o + 3] - nx * v, y = s[o + 4] - ny * v, z = s[o + 5] - nz * v, l = sqrt(x * x + y * y + z * z); if (l < 1) return;
    const to = l + keep, m = Math.max(0, Math.min(TUNE.maxSpeed, lip ? Math.min(to * TUNE.lipSpeed, to + TUNE.lipMost) : to) - l) / l;
    s[o + 3] += x * m; s[o + 4] += y * m; s[o + 5] += z * m; const w = (1 + m) / R; s[o + 6] = (ny * z - nz * y) * w; s[o + 7] = (nz * x - nx * z) * w; s[o + 8] = (nx * y - ny * x) * w;
  }
  /**
   * A shove to one side (1 right, -1 left), along the surface or level when in the air. At a crawl it goes straight sideways; the faster the marble,
   * the more of it turns into the way it is going already, so at speed it comes out as a shallow diagonal. The sideways part is only lent: see grip().
   */
  private dash(i: number, o: number, side: number, g: boolean) {
    const s = this.s, k = 3 * this.index.segI[s[o + F.SEG]], T = this.track.ribbons[this.index.segRibbon[s[o + F.SEG]]].T; let nx = 0, ny = 1, nz = 0; if (g) { const f = this.facing(o); nx = f[0]; ny = f[1]; nz = f[2]; }
    let fx = s[o + 3], fy = s[o + 4], fz = s[o + 5], v = fx * nx + fy * ny + fz * nz; fx -= nx * v; fy -= ny * v; fz -= nz * v; let l = sqrt(fx * fx + fy * fy + fz * fz); const sp = l;
    if (l <= 1.5) { fx = T[k]; fy = T[k + 1]; fz = T[k + 2]; v = fx * nx + fy * ny + fz * nz; fx -= nx * v; fy -= ny * v; fz -= nz * v; l = sqrt(fx * fx + fy * fy + fz * fz) || 1; }
    fx /= l; fy /= l; fz /= l; const D = this.kind[i].dash, t = sp / TUNE.dashTurn, c = 1 / sqrt(1 + t * t), a = D * c * side, on = D * c * t * TUNE.dashOn;
    const dx = (fy * nz - fz * ny) * a, dy = (fz * nx - fx * nz) * a, dz = (fx * ny - fy * nx) * a;
    s[o + 3] += dx + fx * on; s[o + 4] += dy + fy * on; s[o + 5] += dz + fz * on;
    if (g) { const R = this.rad[i]; s[o + 6] += (ny * dz - nz * dy) / R; s[o + 7] += (nz * dx - nx * dz) / R; s[o + 8] += (nx * dy - ny * dx) / R; } // already rolling that way, or the friction would eat a third of it
    s[o + F.DX] = dx; s[o + F.DY] = dy; s[o + F.DZ] = dz; s[o + F.DASH] = this.recharge; this.ev('dash', i, -1, D);
  }
  /** After a dash the marble bites again: what the dash lent sideways goes, unless a wall or another marble has had it already. */
  private grip(i: number, o: number, g: boolean) {
    const s = this.s, x = s[o + F.DX], y = s[o + F.DY], z = s[o + F.DZ], l2 = x * x + y * y + z * z; if (l2 === 0 || s[o + F.DASH] > this.recharge - TUNE.dashFull) return;
    const k = 3 * this.index.segI[s[o + F.SEG]], T = this.track.ribbons[this.index.segRibbon[s[o + F.SEG]]].T, t = x * T[k] + y * T[k + 1] + z * T[k + 2], sx = x - T[k] * t, sy = y - T[k + 1] * t, sz = z - T[k + 2] * t, q = sx * sx + sy * sy + sz * sz; // across the track only, wherever that points by now
    const have = q > 0 ? (s[o + 3] * sx + s[o + 4] * sy + s[o + 5] * sz) / q : 0; if (l2 < 0.04 || (g && have <= 0)) { s[o + F.DX] = s[o + F.DY] = s[o + F.DZ] = 0; return; }
    const m = (g ? TUNE.dashGrip : 0.5) * DT; if (g) { const f = Math.min(m, have); s[o + 3] -= sx * f; s[o + 4] -= sy * f; s[o + 5] -= sz * f; const n = this.facing(o), h = f / this.rad[i]; s[o + 6] -= (n[1] * sz - n[2] * sy) * h; s[o + 7] -= (n[2] * sx - n[0] * sz) * h; s[o + 8] -= (n[0] * sy - n[1] * sx) * h; }
    s[o + F.DX] = x * (1 - m); s[o + F.DY] = y * (1 - m); s[o + F.DZ] = z * (1 - m);
  }

  private integrate(i: number) {
    const size = this.kind[i];
    const s = this.s, o = i * STRIDE, st = s[o + F.STATUS], inp = st === STATUS.FINISHED ? 0 : this.inputs[i], g = s[o + F.AIR] === 0;
    let vx = s[o + 3], vy = s[o + 4], vz = s[o + 5]; const sp = sqrt(vx * vx + vy * vy + vz * vz);
    if (inp) {
      const h = sqrt(vx * vx + vz * vz), seg = s[o + F.SEG], r = this.track.ribbons[this.index.segRibbon[seg]], k = 3 * this.index.segI[seg], T = r.T;
      if (inp & IN_RESET && (inp & IN_RESET) !== IN_RESET) {
        const push = ((inp & IN_RIGHT ? 1 : 0) - (inp & IN_LEFT ? 1 : 0)) * (1 - (inp >> IN_EASE) / EASE_STEPS) * this.steer * size.turn, hold = g ? this.pressed(o) : 0, side = g && push !== 0 ? this.slung(o, Math.sign(push)) : 0;
        if (hold > 0 || side > 0 || (g && sp > 1.5 && this.facing(o)[1] < 0.2)) { // round a loop, off the outer wall of a spiral or upside down: along the surface, whichever way up that is, and with more bite the harder the marble is pressed on
          const n = this.facing(o), own = Math.abs(push), most = Math.max(own, Math.min(TUNE.loopMost * hold, own * (1 + hold * TUNE.loopBite)), own + (side * own) / (own + TUNE.coilHalf)), f = Math.sign(push) * most * DT / sp;
          vx += (s[o + 4] * n[2] - s[o + 5] * n[1]) * f; vy += (s[o + 5] * n[0] - s[o + 3] * n[2]) * f; vz += (s[o + 3] * n[1] - s[o + 4] * n[0]) * f;
        } else {
        // heading: along travel, or along the ribbon when nearly stopped
        let fx = vx / h, fz = vz / h; if (h <= 1.5) { const l = sqrt(T[k] * T[k] + T[k + 2] * T[k + 2]) || 1; fx = T[k] / l; fz = T[k + 2] / l; }
        const d = push * (g ? 1 : TUNE.airSteer) * DT;
        vx -= fz * d; vz += fx * d; // right = T x up
        }
      }
      if ((inp & IN_DASH) === IN_BRAKE && g && sp > 0.5) { const m = 1 - (TUNE.brake * DT) / sp; vx *= m; vy *= m; vz *= m; }
      if (inp & IN_BOOST && g && s[o + F.BOOST] > 0 && sp < TUNE.boostMaxSpeed) { const a = TUNE.boost * size.go * DT; vx += T[k] * a; vy += T[k + 1] * a; vz += T[k + 2] * a; s[o + F.BOOST] -= DT * 0.75; }
    }
    s[o + 3] = vx; s[o + 4] = vy; s[o + 5] = vz;
    const tap = s[o + F.TAP]; s[o + F.TAP] = inp & IN_HOP ? Math.min(1, Math.max(0, tap) + DT) : tap === 0 || tap < -TUNE.tapEarly - TUNE.tapLate ? 0 : -Math.abs(tap) - DT; if (s[o + F.LAND] > 0) { s[o + F.LAND] = Math.max(0, s[o + F.LAND] - DT); if (s[o + F.LAND] === 0) s[o + F.KEEP] = 0; }
    if (s[o + F.HOP] > 0) s[o + F.HOP] = Math.max(inp & IN_HOP ? DT : 0, s[o + F.HOP] - DT);
    else if ((inp & IN_HOP || (tap < 0 && s[o + F.LAND] > 0)) && st === STATUS.RACING && (g || s[o + F.LAND] > 0 || (s[o + F.AIR] < TUNE.tapLate && this.atLip(o)))) this.hop(i, o);
    const side = (inp & IN_RESET) === IN_RIGHT ? 1 : (inp & IN_RESET) === IN_LEFT ? -1 : 0, dash = (inp & IN_DASH) === IN_DASH;
    if (s[o + F.DASH] > 0) s[o + F.DASH] = Math.max(dash ? DT : 0, s[o + F.DASH] - DT);
    else if (dash && side !== 0 && this.recharge > 0 && (st === STATUS.RACING || st === STATUS.FALLING)) this.dash(i, o, side, g);
    this.grip(i, o, g);
    vx = s[o + 3]; vy = s[o + 4]; vz = s[o + 5];
    if (s[o + F.BOOST] > 0) s[o + F.BOOST] = sp > TUNE.boostMaxSpeed + 1 ? 0 : Math.max(0, s[o + F.BOOST] - DT * 0.25); // goes stale slowly when unused, and at once when rolling fast again
    vy -= TUNE.gravity * (!g && s[o + F.HOP] > 1.5 * DT ? size.fall : 1) * DT;
    let m = 1 - TUNE.drag * (g ? size.drag : 1) * sp * DT;
    if (g && sp > 0.01) m -= ((st === STATUS.FINISHED ? 3 : TUNE.roll) * DT) / sp;
    if (st === STATUS.FINISHED) m -= 1.2 * DT;
    if (m < 0) m = 0; if (sp > TUNE.maxSpeed) m *= TUNE.maxSpeed / sp;
    vx *= m; vy *= m; vz *= m;
    const p = this.prev, c = i * 3; p[c] = s[o]; p[c + 1] = s[o + 1]; p[c + 2] = s[o + 2];
    s[o + 3] = vx; s[o + 4] = vy; s[o + 5] = vz; s[o] += vx * DT; s[o + 1] += vy * DT; s[o + 2] += vz * DT;
    // orientation
    const q = this.q, a = i * 4, wx = s[o + 6] * DT * 0.5, wy = s[o + 7] * DT * 0.5, wz = s[o + 8] * DT * 0.5, x = q[a], y = q[a + 1], z = q[a + 2], w = q[a + 3];
    const nx = x + wx * w + wy * z - wz * y, ny = y + wy * w + wz * x - wx * z, nz = z + wz * w + wx * y - wy * x, nw = w - wx * x - wy * y - wz * z, l = 1 / sqrt(nx * nx + ny * ny + nz * nz + nw * nw);
    q[a] = nx * l; q[a + 1] = ny * l; q[a + 2] = nz * l; q[a + 3] = nw * l;
  }

  /** Resolve one contact. (nx,ny,nz) unit, pushes the marble out. Returns impact speed. */
  private contact(i: number, nx: number, ny: number, nz: number, pen: number, rest: number, mu: number): number {
    const Rm = this.rad[i];
    const s = this.s, o = i * STRIDE;
    s[o] += nx * pen; s[o + 1] += ny * pen; s[o + 2] += nz * pen;
    const vn = s[o + 3] * nx + s[o + 4] * ny + s[o + 5] * nz; if (vn >= 0) return 0;
    const jn = -vn * (1 + (-vn > TUNE.bounceMin ? rest : 0));
    s[o + 3] += nx * jn; s[o + 4] += ny * jn; s[o + 5] += nz * jn;
    // surface velocity at the contact point: v + w x (-n r)
    const wx = s[o + 6], wy = s[o + 7], wz = s[o + 8];
    const cx = s[o + 3] - Rm * (wy * nz - wz * ny), cy = s[o + 4] - Rm * (wz * nx - wx * nz), cz = s[o + 5] - Rm * (wx * ny - wy * nx);
    const cn = cx * nx + cy * ny + cz * nz, tx = cx - cn * nx, ty = cy - cn * ny, tz = cz - cn * nz, tl = sqrt(tx * tx + ty * ty + tz * tz);
    if (tl > 1e-6) {
      const f = Math.min((2 / 7) * tl, mu * jn) / tl, jx = -tx * f, jy = -ty * f, jz = -tz * f, k = -5 / (2 * Rm); // dw = (-n r) x J / I, I = 2/5 r^2
      s[o + 3] += jx; s[o + 4] += jy; s[o + 5] += jz;
      s[o + 6] += k * (ny * jz - nz * jy); s[o + 7] += k * (nz * jx - nx * jz); s[o + 8] += k * (nx * jy - ny * jx);
    }
    return -vn;
  }

  private marbles() {
    const s = this.s, n = this.n, rad = this.rad, kind = this.kind;
    for (let i = 0; i < n; i++) {
      const a = i * STRIDE; if (s[a + F.STATUS] === STATUS.HELD) continue;
      for (let j = i + 1; j < n; j++) {
        const b = j * STRIDE, dx = s[b] - s[a], both = rad[i] + rad[j]; if (dx >= both || dx <= -both) continue;
        const dy = s[b + 1] - s[a + 1], dz = s[b + 2] - s[a + 2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= both * both || d2 < 1e-9 || s[b + F.STATUS] === STATUS.HELD) continue;
        if (s[a + F.GHOST] > 0 || s[b + F.GHOST] > 0) { // just respawned on top of somebody: ease apart, solid again as soon as clear
          const d = sqrt(d2), e = ((both - d) * 0.06 + 0.004) / d; s[a] -= dx * e; s[a + 1] -= dy * e; s[a + 2] -= dz * e; s[b] += dx * e; s[b + 1] += dy * e; s[b + 2] += dz * e;
          if (s[a + F.GHOST] > 0) s[a + F.GHOST] = Math.max(s[a + F.GHOST], 3 * DT); if (s[b + F.GHOST] > 0) s[b + F.GHOST] = Math.max(s[b + F.GHOST], 3 * DT); continue;
        }
        const d = sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, pen = Math.max(0, (both - d - 0.004) * 0.45);
        // the light one gives way: shares of the push, 1 and 1 between equals
        const ma = kind[i].m, mb = kind[j].m, sa = (2 * mb) / (ma + mb), sb = 2 - sa, pa = pen * sa, pb = pen * sb;
        s[a] -= nx * pa; s[a + 1] -= ny * pa; s[a + 2] -= nz * pa; s[b] += nx * pb; s[b + 1] += ny * pb; s[b + 2] += nz * pb;
        const rx = s[b + 3] - s[a + 3], ry = s[b + 4] - s[a + 4], rz = s[b + 5] - s[a + 5], rv = rx * nx + ry * ny + rz * nz; if (rv >= 0) continue;
        const hard = -rv - TUNE.marbleRestMin, da = s[a + F.DX] * nx + s[a + F.DY] * ny + s[a + F.DZ] * nz, db = -(s[b + F.DX] * nx + s[b + F.DY] * ny + s[b + F.DZ] * nz), dash = Math.min(1, Math.max(0, da, db) / 3); // a dash into somebody counts for more than the speed alone
        const J = (hard > 0 ? -rv * (1 + TUNE.marbleRest) + (TUNE.marbleKick + TUNE.dashKick * dash) * Math.min(1, hard / 2) : -rv) / 2;
        // rub: relative velocity of the two surfaces where they touch, J acts equally and oppositely
        const ra = rad[i], rb = rad[j], wx = s[a + 6] * ra + s[b + 6] * rb, wy = s[a + 7] * ra + s[b + 7] * rb, wz = s[a + 8] * ra + s[b + 8] * rb;
        const tx = rx - rv * nx - (wy * nz - wz * ny), ty = ry - rv * ny - (wz * nx - wx * nz), tz = rz - rv * nz - (wx * ny - wy * nx), tl = sqrt(tx * tx + ty * ty + tz * tz);
        const f = tl > 1e-6 ? Math.min(tl / 7, TUNE.marbleFriction * J) / tl : 0, jx = tx * f, jy = ty * f, jz = tz * f, ka = (2.5 / ra) * sa, kb = (2.5 / rb) * sb;
        s[a + 3] += (jx - nx * J) * sa; s[a + 4] += (jy - ny * J) * sa; s[a + 5] += (jz - nz * J) * sa; s[b + 3] += (nx * J - jx) * sb; s[b + 4] += (ny * J - jy) * sb; s[b + 5] += (nz * J - jz) * sb;
        const ax = ny * jz - nz * jy, ay = nz * jx - nx * jz, az = nx * jy - ny * jx;
        s[a + 6] += ax * ka; s[a + 7] += ay * ka; s[a + 8] += az * ka; s[b + 6] += ax * kb; s[b + 7] += ay * kb; s[b + 8] += az * kb;
        if (-rv > 0.9) this.ev('hit', i, j, -rv);
      }
    }
  }

  /** Tucked in behind somebody going the same way: a pull forward that about cancels the air drag. Runs every fourth tick, worth four. */
  private slipstream() {
    const s = this.s, n = this.n, reach = TUNE.draftReach; let lead = 0; for (let i = 0; i < n; i++) lead = Math.max(lead, s[i * STRIDE + F.PROG]);
    for (let i = 0; i < n; i++) {
      this.draft[i] = 0; const a = i * STRIDE; if (s[a + F.STATUS] !== STATUS.RACING || s[a + F.AIR] > 0.1) continue;
      const vx = s[a + 3], vy = s[a + 4], vz = s[a + 5], sp = sqrt(vx * vx + vy * vy + vz * vz); if (sp < 6) continue;
      const behind = (Math.min(lead, this.track.length) - s[a + F.PROG] - TUNE.catchFrom) / TUNE.catchFull; if (behind > 0) { const g = (TUNE.catchUp * Math.min(1, behind) * 4 * DT) / sp; s[a + 3] += vx * g; s[a + 4] += vy * g; s[a + 5] += vz * g; }
      if (sp < 9) continue;
      for (let j = 0; j < n; j++) {
        const b = j * STRIDE; if (j === i || s[b + F.STATUS] !== STATUS.RACING) continue; const dx = s[b] - s[a], dy = s[b + 1] - s[a + 1], dz = s[b + 2] - s[a + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > reach * reach || d2 < 1) continue;
        const d = sqrt(d2), along = (dx * vx + dy * vy + dz * vz) / (d * sp); if (along < 0.93 || (s[b + 3] * vx + s[b + 4] * vy + s[b + 5] * vz) / sp < 6) continue;
        const g = (TUNE.draft * (1.25 - d / reach) * 4 * DT) / sp; s[a + 3] += vx * g; s[a + 4] += vy * g; s[a + 5] += vz * g; this.draft[i] = 1; break;
      }
    }
  }

  private obstacles(i: number, time: number) {
    const s = this.s, o = i * STRIDE, obs = this.track.obstacles, near = this.prep.obs; let list = this.nearby(i), last = -1;
    for (let c = 0; c < list.length; c++) {
      const k = list[c]; if (k <= last) continue;
      const dx = s[o] - near[4 * k], dy = s[o + 1] - near[4 * k + 1], dz = s[o + 2] - near[4 * k + 2]; if (dx * dx + dy * dy + dz * dz > near[4 * k + 3]) continue;
      const b = obs[k]; this.obstacle(i, k, b, dx, dy, dz, time);
      const now = this.nearby(i); if (now !== list) { list = now; last = k; c = -1; } // pushed into the next column
    }
  }
  private obstacle(i: number, k: number, b: Obstacle, dx: number, dy: number, dz: number, time: number) {
    const Rm = this.rad[i];
    const s = this.s, o = i * STRIDE;
    {
      const u = dx * b.up[0] + dy * b.up[1] + dz * b.up[2];
      if (b.kind === 'piston' || b.kind === 'slider') { this.post(i, k, b, dx, dy, dz, u, time); return; }
      if (b.kind === 'peg' || b.kind === 'bumper') {
        const lx = dx - u * b.up[0], ly = dy - u * b.up[1], lz = dz - u * b.up[2], d = sqrt(lx * lx + ly * ly + lz * lz);
        if (u < -0.3 || u > b.h + Rm || d > b.r + Rm || d < 1e-6) return;
        const over = u - b.h; let nx = lx / d, ny = ly / d, nz = lz / d, pen = b.r + Rm - d;
        if (over > 0) { // on the rounded-off top
          const rim = Math.max(0, d - b.r), e = sqrt(rim * rim + over * over); if (e >= Rm) return;
          nx = (nx * rim + b.up[0] * over) / e; ny = (ny * rim + b.up[1] * over) / e; nz = (nz * rim + b.up[2] * over) / e; pen = Rm - e;
        }
        const hit = this.contact(i, nx, ny, nz, pen, TUNE.pegRest, 0.2);
        if (b.kind === 'bumper' && hit > 0) { const vn = s[o + 3] * nx + s[o + 4] * ny + s[o + 5] * nz, add = Math.max(0, TUNE.bumperSpeed - vn); s[o + 3] += nx * add; s[o + 4] += ny * add; s[o + 5] += nz * add; }
        if (hit > 1.5) this.ev(b.kind, i, k, hit);
      } else {
        const an = b.phase + b.speed * time; let px: number, py: number, pz: number, vx: number, vy: number, vz: number, rr = b.r;
        if (b.kind === 'spinner') {
          const c = Math.cos(an), sn = Math.sin(an), ax = b.right[0] * c + b.fwd[0] * sn, ay = b.right[1] * c + b.fwd[1] * sn, az = b.right[2] * c + b.fwd[2] * sn;
          const t = Math.max(-b.len, Math.min(b.len, dx * ax + dy * ay + dz * az)), sp = b.speed * t;
          px = b.up[0] * b.h + ax * t; py = b.up[1] * b.h + ay * t; pz = b.up[2] * b.h + az * t;
          vx = (b.fwd[0] * c - b.right[0] * sn) * sp; vy = (b.fwd[1] * c - b.right[1] * sn) * sp; vz = (b.fwd[2] * c - b.right[2] * sn) * sp;
        } else if (b.kind === 'windmill') { // the blade nearest to the marble
          const X = dx * b.right[0] + dy * b.right[1] + dz * b.right[2], Y = u - b.h, c = Math.cos(an), sn = Math.sin(an), t1 = X * c + Y * sn, t2 = Y * c - X * sn, one = Math.abs(t1) > Math.abs(t2);
          const ax = one ? c : -sn, ay = one ? sn : c, t = Math.max(-b.len, Math.min(b.len, one ? t1 : t2)), qx = ax * t, qy = b.h + ay * t, ux = -ay * t * b.speed, uy = ax * t * b.speed;
          px = b.right[0] * qx + b.up[0] * qy; py = b.right[1] * qx + b.up[1] * qy; pz = b.right[2] * qx + b.up[2] * qy;
          vx = b.right[0] * ux + b.up[0] * uy; vy = b.right[1] * ux + b.up[1] * uy; vz = b.right[2] * ux + b.up[2] * uy;
        } else if (b.kind === 'flipper') {
          const f = flipperAngle(b.phase, b.speed, time), c = Math.cos(f), sn = Math.sin(f), ax = b.right[0] * c + b.fwd[0] * sn, ay = b.right[1] * c + b.fwd[1] * sn, az = b.right[2] * c + b.fwd[2] * sn;
          const t = Math.max(0, Math.min(b.len, dx * ax + dy * ay + dz * az)), sp = flipperRate(b.speed, time) * t;
          px = b.up[0] * b.h + ax * t; py = b.up[1] * b.h + ay * t; pz = b.up[2] * b.h + az * t;
          vx = (b.fwd[0] * c - b.right[0] * sn) * sp; vy = (b.fwd[1] * c - b.right[1] * sn) * sp; vz = (b.fwd[2] * c - b.right[2] * sn) * sp;
        } else {
          const t = b.len * Math.sin(an), sp = b.len * b.speed * Math.cos(an);
          px = b.up[0] * b.h + b.right[0] * t; py = b.up[1] * b.h + b.right[1] * t; pz = b.up[2] * b.h + b.right[2] * t;
          vx = b.right[0] * sp; vy = b.right[1] * sp; vz = b.right[2] * sp;
        }
        const ex = dx - px, ey = dy - py, ez = dz - pz, d = sqrt(ex * ex + ey * ey + ez * ez); if (d >= rr + Rm || d < 1e-6) return;
        // contact in the frame of the moving part
        s[o + 3] -= vx; s[o + 4] -= vy; s[o + 5] -= vz;
        const hit = this.contact(i, ex / d, ey / d, ez / d, rr + Rm - d, 0.35, 0.2);
        s[o + 3] += vx; s[o + 4] += vy; s[o + 5] += vz;
        if (hit > 1.5) this.ev('peg', i, k, hit);
      }
    }
  }

  /** Obstacles that can touch something in marble i's column, in track order. */
  private nearby(i: number): Int32Array {
    const o = i * STRIDE, C = TrackIndex.CELL, key = Math.floor(this.s[o] / C) * 65536 + Math.floor(this.s[o + 2] / C);
    if (key !== this.obsKey[i]) { this.obsKey[i] = key; this.obsList[i] = this.prep.obsCells.get(key) ?? NONE; }
    return this.obsList[i];
  }

  /** Posts that move: up and down out of the floor, or from side to side. */
  private post(i: number, k: number, b: Obstacle, dx: number, dy: number, dz: number, u: number, time: number) {
    const Rm = this.rad[i];
    const s = this.s, o = i * STRIDE, an = b.phase + b.speed * time, piston = b.kind === 'piston', up = b.up, X = b.right;
    const h = piston ? b.h * pistonUp(an) : b.h, off = piston ? 0 : b.len * Math.sin(an), vs = piston ? 0 : b.len * b.speed * Math.cos(an), vu = piston ? (h - b.h * pistonUp(an - b.speed * DT)) / DT : 0;
    if (h < 0.04) return;
    const lx = dx - u * up[0] - X[0] * off, ly = dy - u * up[1] - X[1] * off, lz = dz - u * up[2] - X[2] * off, d = sqrt(lx * lx + ly * ly + lz * lz); if (u < -0.3 || u > h + Rm || d > b.r + Rm || d < 1e-6) return;
    const over = u - h; let nx = lx / d, ny = ly / d, nz = lz / d, pen = b.r + Rm - d, top = 0;
    if (over > 0) { const rim = Math.max(0, d - b.r), e = sqrt(rim * rim + over * over); if (e >= Rm) return; nx = (nx * rim + up[0] * over) / e; ny = (ny * rim + up[1] * over) / e; nz = (nz * rim + up[2] * over) / e; pen = Rm - e; top = 1; }
    else if (piston && h < 0.45) { nx = up[0]; ny = up[1]; nz = up[2]; pen = Math.min(0.12, h + Rm - u); top = 1; } // coming up under the marble: lift it instead of squeezing it out sideways
    const vx = X[0] * vs + up[0] * vu * top, vy = X[1] * vs + up[1] * vu * top, vz = X[2] * vs + up[2] * vu * top;
    s[o + 3] -= vx; s[o + 4] -= vy; s[o + 5] -= vz; const hit = this.contact(i, nx, ny, nz, pen, TUNE.pegRest, 0.2); s[o + 3] += vx; s[o + 4] += vy; s[o + 5] += vz;
    if (hit > 1.5) this.ev('peg', i, k, hit);
  }

  private ribbons(i: number) {
    const Rm = this.rad[i];
    const s = this.s, o = i * STRIDE, ix = this.index, C = TrackIndex.CELL, pv = this.prev, q = i * 3, air = s[o + F.AIR], finished = s[o + F.STATUS] === STATUS.FINISHED;
    this.grounded[i] = 0; let off = 0;
    const key = Math.floor(s[o] / C) * 65536 + Math.floor(s[o + 2] / C); if (key !== this.cellKey[i]) { this.cellKey[i] = key; this.cellList[i] = ix.column(s[o], s[o + 2]); }
    const list = this.cellList[i], yMin = ix.segYMin, yMax = ix.segYMax;
    for (let c = 0; c < list.length; c++) {
      const g = list[c], x = s[o], y = s[o + 1], z = s[o + 2]; if (y < yMin[g] || y > yMax[g]) continue;
      const r = this.track.ribbons[ix.segRibbon[g]], e = ix.segI[g], a = 3 * e, b = a + 3, P = r.P, T = r.T;
      const d0 = (x - P[a]) * T[a] + (y - P[a + 1]) * T[a + 1] + (z - P[a + 2]) * T[a + 2]; if (d0 < 0) { if (e === 0 && d0 > -Rm) this.lip(i, r, 0, d0); continue; }
      const d1 = (x - P[b]) * T[b] + (y - P[b + 1]) * T[b + 1] + (z - P[b + 2]) * T[b + 2]; if (d1 >= 0) { if (e === r.n - 2 && d1 < Rm) this.lip(i, r, e + 1, d1); continue; }
      const N = r.N, U = r.U, D = this.prep.dP[r.id], u = d0 / (d0 - d1), w = 1 - u, L = r.S[e + 1] - r.S[e];
      const h2 = u * w * w * L, h4 = -u * u * w * L, h1 = w * w * (1 + 2 * u), h3 = 1 - h1;
      const qx = h1 * P[a] + h3 * P[b] + h2 * D[a] + h4 * D[b], qy = h1 * P[a + 1] + h3 * P[b + 1] + h2 * D[a + 1] + h4 * D[b + 1], qz = h1 * P[a + 2] + h3 * P[b + 2] + h2 * D[a + 2] + h4 * D[b + 2];
      const px = x - qx, py = y - qy, pz = z - qz, R = w * r.R[e] + u * r.R[e + 1];
      let ux = w * U[a] + u * U[b], uy = w * U[a + 1] + u * U[b + 1], uz = w * U[a + 2] + u * U[b + 2], l = 1 / sqrt(ux * ux + uy * uy + uz * uz); ux *= l; uy *= l; uz *= l;
      const ly = px * ux + py * uy + pz * uz - R; if (ly < -R - 2.2) continue; // well below: another deck
      let nx = w * N[a] + u * N[b], ny = w * N[a + 1] + u * N[b + 1], nz = w * N[a + 2] + u * N[b + 2]; l = 1 / sqrt(nx * nx + ny * ny + nz * nz); nx *= l; ny *= l; nz *= l;
      const lx = px * nx + py * ny + pz * nz, d2 = lx * lx + ly * ly, aL = w * r.aL[e] + u * r.aL[e + 1], aR = w * r.aR[e] + u * r.aR[e + 1];
      if (d2 > (R + 2.2) * (R + 2.2)) continue;
      const d = sqrt(d2) || 1e-9, gap = R - d, rL = w * r.railL[e] + u * r.railL[e + 1], rR = w * r.railR[e] + u * r.railR[e + 1];
      if (gap > 0.6 + Math.max(rL, rR)) continue; // high above the surface and any rail
      const ph = Math.atan2(lx, -ly), within = ph >= -aL && ph <= aR;
      const tr = this.prep.traps[g]; if (tr !== null && within && this.trapped(tr, r.S[e] + u * L, ph * R)) continue;
      // how the section changes along the way: roll of the frame, radius, and stretch away from the centre line
      const tx = w * T[a] + u * T[b], ty = w * T[a + 1] + u * T[b + 1], tz = w * T[a + 2] + u * T[b + 2], R1 = (r.R[e + 1] - r.R[e]) / L;
      const g1 = (-6 * u * w) / L, g2 = w * (1 - 3 * u), g4 = u * (3 * u - 2), ex1 = g1 * (P[a] - P[b]) + g2 * D[a] + g4 * D[b], ey1 = g1 * (P[a + 1] - P[b + 1]) + g2 * D[a + 1] + g4 * D[b + 1], ez1 = g1 * (P[a + 2] - P[b + 2]) + g2 * D[a + 2] + g4 * D[b + 2];
      const cN = ex1 * nx + ey1 * ny + ez1 * nz, cU = ex1 * ux + ey1 * uy + ez1 * uz; // sideways and vertical drift of the centre line
      const k = ((N[b] - N[a]) * ux + (N[b + 1] - N[a + 1]) * uy + (N[b + 2] - N[a + 2]) * uz) / L, st = 1 / Math.max(0.2, 1 - (px * (T[b] - T[a]) + py * (T[b + 1] - T[a + 1]) + pz * (T[b + 2] - T[a + 2])) / L);
      // the same section seen from where the marble was a tick ago tells which side of a thin sheet it belongs on
      const ox = pv[q] - qx, oy = pv[q + 1] - qy, oz = pv[q + 2] - qz, mx = ox * nx + oy * ny + oz * nz, my = ox * ux + oy * uy + oz * uz - R;
      let touch = 0;
      if (within && gap < Rm + (air < 0.03 ? 0.01 : 0)) { // a hair of play, so tiny joints between segments do not count as leaving the ground
        const inside = mx * mx + my * my < R * R ? gap > -1.6 && (gap >= 0 || inArc(mx, my, aL, aR)) : gap >= 0 && !inArc(mx, my, aL, aR);
        if (inside) { // rolling on the surface: true normal, including how the surface tilts along the ribbon
          const f = (R1 * (1 + ly / d) + (lx * (cN - R * k) + ly * cU) / d) * st; l = 1 / sqrt(1 + f * f);
          const cx = (-lx / d) * l, cy = (-ly / d) * l, cz = f * l, ax = cx * nx + cy * ux + cz * tx, ay = cx * ny + cy * uy + cz * ty, az = cx * nz + cy * uz + cz * tz;
          const vx = s[o + 3], vy = s[o + 4], vz = s[o + 5], vn = vx * ax + vy * ay + vz * az, vt2 = vx * vx + vy * vy + vz * vz - vn * vn;
          // A marble following a curve gets a little normal speed each tick just because the tick is finite. Turn that part of the
          // velocity instead of throwing it away or bouncing on it, or every loop and gutter wall would act as a brake.
          const bend = -vn - Math.max(0, TUNE.gravity * ay * DT), roll = air < 0.03 && vn < 0 && bend * bend < 0.015 * vt2;
          const bx = s[o + 3], by = s[o + 4], bz = s[o + 5];
          const hit = gap < Rm ? this.contact(i, ax, ay, az, (Rm - gap) * l, roll ? 0 : TUNE.restitution, TUNE.friction) : 0;
          if (roll && bend > 0 && gap < Rm) { const m = sqrt(1 + (bend * bend) / vt2); s[o + 3] *= m; s[o + 4] *= m; s[o + 5] *= m; }
          touch = 1; this.touched(i, ax, ay, az);
          if (!this.grounded[i]) { this.grounded[i] = 1; if (hit > 3 && air > 0.05) this.ev('land', i, -1, hit); if (hit > 0 && air > 0.15) this.landed(i, o, bx, by, bz, ax, ay, az); }
          this.arrive(i, g, w * r.prog[e] + u * r.prog[e + 1], air);
          // spin about the contact normal does no rolling; let it die down instead of building up through long turns
          const wn = (s[o + 6] * ax + s[o + 7] * ay + s[o + 8] * az) * TUNE.pivotDamp * DT; s[o + 6] -= ax * wn; s[o + 7] -= ay * wn; s[o + 8] -= az * wn;
          // sloshing damp: bleed a little of the across-track velocity
          const sx = ay * T[a + 2] - az * T[a + 1], sy = az * T[a] - ax * T[a + 2], sz = ax * T[a + 1] - ay * T[a];
          const lv = (s[o + 3] * sx + s[o + 4] * sy + s[o + 5] * sz) * TUNE.lateralDamp * DT; s[o + 3] -= sx * lv; s[o + 4] -= sy * lv; s[o + 5] -= sz * lv;
          if (ph > -aL * 0.7 && ph < aR * 0.7 && s[o + F.LOST] === 0) s[o + F.SAFE] = g;
          const ps = this.prep.pads[g]; if (ps !== null) this.pads(i, ps, r.id, r.S[e] + u * L, ph * R, T, a);
        } else if (gap > -(Rm + TUNE.shell) || mx * mx + my * my > R * R) {
          const pen = Rm + TUNE.shell + gap; if (pen > 0) { const cx = lx / d, cy = ly / d; this.contact(i, cx * nx + cy * ux, cx * ny + cy * uy, cx * nz + cy * uz, pen, 0.3, 0.3); touch = 2; }
        }
      }
      if (aL < 3.1 || aR < 3.1) for (let side = 0; side < 2; side++) {
        const an = side ? aR : -aL, rail = side ? rR : rL; if (rail <= 0.02 && within) continue;
        const D = ph > an ? ph - an : an - ph; if (D < 1.6 && d * D > 2.2) continue; // chord >= 0.63 * arc, so this is out of reach
        // rail segment runs from radius R to R-rail at angle `an`; closest point in the 2D section
        const dx = Math.sin(an), dy = -Math.cos(an), al = lx * dx + ly * dy, t = Math.max(R - rail, Math.min(R, al)), ex = lx - dx * t, ey = ly - dy * t;
        let dd = sqrt(ex * ex + ey * ey), m: number, h: number, pen = Rm - dd;
        const now = ly * dx - lx * dy, was = my * dx - mx * dy; // signed distance to the plane of the rail, now and a tick ago
        if (rail > 0.1 && now * was < 0 && al > R - rail && al < R && mx * dx + my * dy > R - rail - 0.1) { // went through the rail within the tick: put it back
          const sg = was > 0 ? 1 : -1; m = -dy * sg; h = dx * sg; pen = Rm + dd;
        } else { if (dd >= Rm || dd < 1e-6) continue; m = ex / dd; h = ey / dd; }
        const an1 = ((side ? r.aR[e + 1] - r.aR[e] : r.aL[e] - r.aL[e + 1]) / L) * t, out = t >= R ? R1 : t <= R - rail ? R1 - (side ? r.railR[e + 1] - r.railR[e] : r.railL[e + 1] - r.railL[e]) / L : 0;
        const f = Math.max(-1, Math.min(1, (m * ((ly + R) * k - cN + an1 * dy - out * dx) + h * (-lx * k - R1 - cU - an1 * dx - out * dy)) * st)); l = 1 / sqrt(1 + f * f); m *= l; h *= l; dd = f * l;
        const ax = m * nx + h * ux + dd * tx, ay = m * ny + h * uy + dd * ty, az = m * nz + h * uz + dd * tz;
        const wh = this.contact(i, ax, ay, az, pen * l, 0.35, 0.15);
        if (wh > 2) this.ev('wall', i, side, wh);
        if (!touch) { touch = 3; this.touched(i, ax, ay, az); }
      }
      if (touch > 1) off = 1;
      if (finished && e === r.n - 2 && d1 > -Rm && this.prep.finishSeg.includes(g)) this.contact(i, -T[b], -T[b + 1], -T[b + 2], Rm + d1, 0.3, 0.1); // invisible wall at the end of the run-out
    }
    if (this.grounded[i]) s[o + F.AIR] = s[o + F.LOST] > 0 ? Math.max(DT, air) : 0;
    else s[o + F.AIR] = air + (off && air > 0.3 ? 8 * DT : DT); // balancing on a rail or on the outside of a tube is not racing: give up on it soon
  }
  private trapped(traps: Pad[], at: number, x: number) { for (let k = 0; k < traps.length; k++) { const p = traps[k]; if (at > p.s0 && at < p.s1 && x > p.x0 && x < p.x1 && trapOpen(p, this.tick * DT)) return true; } return false; }
  private touched(i: number, x: number, y: number, z: number) { const v = i * 3, n = this.normal; n[v] = x; n[v + 1] = y; n[v + 2] = z; }
  /** Bump against the front or back edge of a ribbon (sample e), d = distance beyond it along T. */
  private lip(i: number, r: Ribbon, e: number, d: number) {
    const Rm = this.rad[i];
    const s = this.s, o = i * STRIDE, a = 3 * e, P = r.P, N = r.N, U = r.U, T = r.T, R = r.R[e], px = s[o] - P[a], py = s[o + 1] - P[a + 1], pz = s[o + 2] - P[a + 2];
    const lx = px * N[a] + py * N[a + 1] + pz * N[a + 2], ly = px * U[a] + py * U[a + 1] + pz * U[a + 2] - R, rr = sqrt(lx * lx + ly * ly); if (rr < R - Rm || rr > R + Rm) return;
    const ph = Math.max(-r.aL[e], Math.min(r.aR[e], Math.atan2(lx, -ly))), ex = lx - R * Math.sin(ph), ey = ly + R * Math.cos(ph), dd = sqrt(ex * ex + ey * ey + d * d); if (dd >= Rm || dd < 1e-6) return;
    const soft = rr < R ? 0.4 : 1, l = 1 / (sqrt(ex * ex + ey * ey + d * d * soft * soft) || 1), cx = ex * l, cy = ey * l, cz = d * soft * l; // a marble that nearly makes the jump hops over the lip
    this.contact(i, cx * N[a] + cy * U[a] + cz * T[a], cx * N[a + 1] + cy * U[a + 1] + cz * T[a + 1], cx * N[a + 2] + cy * U[a + 2] + cz * T[a + 2], Rm - dd, 0.2, 0.3);
  }
  private pads(i: number, list: Int32Array, rib: number, at: number, x: number, T: Float32Array, a: number) {
    const ps = this.track.pads, s = this.s, o = i * STRIDE;
    for (let c = 0; c < list.length; c++) { const k = list[c], p = ps[k]; if (at < p.s0 || at > p.s1 || x < p.x0 || x > p.x1) continue;
      if (p.kind === 'bounce') {
        const n = this.normal, c = i * 3, vn = s[o + 3] * n[c] + s[o + 4] * n[c + 1] + s[o + 5] * n[c + 2], d = p.accel - vn; if (d <= 0) continue;
        s[o + 3] += n[c] * d; s[o + 4] += n[c + 1] * d; s[o + 5] += n[c + 2] * d; this.ev('bumper', i, -1, p.accel); continue;
      }
      if (p.kind === 'trap') continue;
      if (p.kind === 'cannon') {
        s[o + F.STUCK] = 0; s[o + F.STALL] = 0; if (s[o + F.STATUS] !== STATUS.RACING) continue;
        const n = this.normal, c = i * 3; for (let q = 0; q < 3; q++) s[o + 3 + q] = T[a + q] * p.accel + n[c + q] * p.maxSpeed;
        this.ev('bumper', i, -2, p.accel); continue; // j = -2: a cannon shot
      }
      if (p.kind === 'belt') { const v = s[o + 3] * T[a] + s[o + 4] * T[a + 1] + s[o + 5] * T[a + 2], e = p.maxSpeed - v, d = Math.max(-p.accel * DT, Math.min(p.accel * DT, e)); s[o + 3] += T[a] * d; s[o + 4] += T[a + 1] * d; s[o + 5] += T[a + 2] * d; continue; }
      if (p.kind === 'spin') {
        const N = this.track.ribbons[rib].N, f = at - (p.s0 + p.s1) / 2, g = x - (p.x0 + p.x1) / 2, rr = (p.s1 - p.s0) / 2; if (f * f + g * g > rr * rr) continue;
        const d = p.accel * 0.5 * DT; for (let q = 0; q < 3; q++) s[o + 3 + q] += (N[a + q] * f - T[a + q] * g) * d; continue;
      }
      if (p.kind === 'wind') { const N = this.track.ribbons[rib].N, d = p.accel * DT; s[o + 3] += N[a] * d; s[o + 4] += N[a + 1] * d; s[o + 5] += N[a + 2] * d; continue; }
      if (p.kind === 'mud') { const sp = this.speed(i); if (sp > p.maxSpeed) { const m = Math.max(p.maxSpeed / sp, 1 - (p.accel * DT) / sp); s[o + 3] *= m; s[o + 4] *= m; s[o + 5] *= m; } continue; }
      const v = s[o + 3] * T[a] + s[o + 4] * T[a + 1] + s[o + 5] * T[a + 2]; if (v < p.maxSpeed) { const d = p.accel * DT; s[o + 3] += T[a] * d; s[o + 4] += T[a + 1] * d; s[o + 5] += T[a + 2] * d; }
      if (this.tick % 30 === 0) this.ev('pad', i, k, 1); }
  }
  /** Touching a ribbon surface at progress p after `air` seconds without contact. */
  private arrive(i: number, seg: number, p: number, air: number) {
    const s = this.s, o = i * STRIDE; if (s[o + F.STATUS] === STATUS.FINISHED) { s[o + F.SEG] = seg; return; }
    const skip = p - s[o + F.PROG]; if (p > this.track.length + PAST) { this.lose(i); return; }
    if (s[o + F.LOST] > 0) { s[o + F.LOST] = 0; s[o + F.STATUS] = STATUS.RACING; } // written off too early: it did land
    if (skip > 12 && air > 0.15 && skip > 6 + 1.6 * air * this.speed(i)) this.ev('shortcut', i, -1, skip);
    s[o + F.PROG] = p; s[o + F.SEG] = seg;
    if (p >= this.track.length) this.finish(i);
  }
  private finish(i: number) { const s = this.s, o = i * STRIDE; s[o + F.STATUS] = STATUS.FINISHED; s[o + F.FINISH] = this.tick - this.startTick; s[o + F.LOST] = 0; this.ev('finish', i, -1, this.tick - this.startTick); }
  private lose(i: number) { const s = this.s, o = i * STRIDE; if (s[o + F.LOST] > 0) return; s[o + F.LOST] = DT; s[o + F.STATUS] = STATUS.FALLING; this.ev('fall', i, -1, 1); }
  private bookkeep(i: number) {
    const s = this.s, o = i * STRIDE; if (s[o + F.GHOST] > 0) s[o + F.GHOST] = Math.max(0, s[o + F.GHOST] - DT);
    if (s[o + F.STATUS] === STATUS.FINISHED) { if (s[o + 1] < this.track.killY || s[o + F.AIR] > TUNE.maxAir) this.setAt(i, this.prep.finishSeg[0] - 4 - 2 * (i % 5)); return; }
    if (this.crossed(i)) { s[o + F.PROG] = this.track.length; this.finish(i); return; }
    if (s[o + F.AGAIN] > 0) s[o + F.AGAIN] = Math.max(0, s[o + F.AGAIN] - DT); else if ((this.inputs[i] & IN_RESET) === IN_RESET) { this.respawn(i); return; }
    if (s[o + F.LOST] > 0) {
      s[o + F.LOST] += DT; if (this.speed(i) < TUNE.stuckSpeed) s[o + F.STUCK] += DT; else s[o + F.STUCK] = 0;
      if (s[o + 1] < this.track.killY || s[o + F.STUCK] > TUNE.stuckTime || !this.land(i)) this.respawn(i); return;
    }
    const air = s[o + F.AIR];
    if (air > 0.25 && (s[o + 1] < this.track.killY || air > TUNE.maxAir || ((this.tick + i) % 12 === 0 &&
      flight(this.track, this.index, s[o], s[o + 1], s[o + 2], s[o + 3], s[o + 4], s[o + 5], this.track.length + PAST) < 0))) { this.lose(i); return; }
    // progress watch: a marble rocking in a dip or a failed loop gets nowhere without ever standing still
    const p = s[o + F.PROG], up = p - s[o + F.HIGH];
    if (up < -30) s[o + F.HIGH] = p; else if (up > 2) { s[o + F.TRY] = Math.max(0, s[o + F.TRY] - Math.min(up, 20) / 40); s[o + F.HIGH] = p; s[o + F.STALL] = Math.max(0, s[o + F.STALL] - 1); }
    else { s[o + F.STALL] += up < -10 ? 3 * DT : DT; if (s[o + F.STALL] > 2 && s[o + F.BOOST] < 0.5) s[o + F.BOOST] = 0.5; if (s[o + F.STALL] > TUNE.stallTime) { this.respawn(i, true); return; } }
    if (this.speed(i) < TUNE.stuckSpeed) { s[o + F.STUCK] += DT; if (s[o + F.STUCK] > 0.6 && s[o + F.BOOST] < 0.5) s[o + F.BOOST] = 0.5; if (s[o + F.STUCK] > TUNE.stuckTime) this.respawn(i, true); } else if (s[o + F.STUCK] > 0) s[o + F.STUCK] = Math.max(0, s[o + F.STUCK] - DT * 0.5);
  }
  /** Off the track the land is solid: bounce, then roll downhill, perhaps onto a lower stretch. False if the marble is deep inside it. */
  private land(i: number): boolean {
    const s = this.s, o = i * STRIDE, G = this.prep.ground, x = s[o], z = s[o + 2], R = this.rad[i], y = G(x, z), under = y + R - s[o + 1]; if (under <= 0 || s[o + F.AIR] === 0) return true; if (under > 4) return false;
    const e = 0.5, gx = (G(x - e, z) - G(x + e, z)) / (2 * e), gz = (G(x, z - e) - G(x, z + e)) / (2 * e), l = 1 / sqrt(gx * gx + gz * gz + 1);
    const hit = this.contact(i, gx * l, l, gz * l, under * l, 0.4, 0.3), sp = this.speed(i); if (hit > 3) this.ev('land', i, -1, hit);
    const m = Math.max(0, 1 - (TUNE.dirt * DT) / Math.max(sp, 1e-6)); s[o + 3] *= m; s[o + 4] *= m; s[o + 5] *= m; return true;
  }
  /** Did the marble pass through the finish gate this tick, on the ground or flying? */
  private crossed(i: number): boolean {
    const f = this.prep.finish, s = this.s, o = i * STRIDE, p = this.prev, q = i * 3, x = s[o], y = s[o + 1], z = s[o + 2];
    for (let k = 0; k < f.length; k += 10) {
      const d = (x - f[k]) * f[k + 3] + (y - f[k + 1]) * f[k + 4] + (z - f[k + 2]) * f[k + 5]; if (d < 0) continue;
      if ((p[q] - f[k]) * f[k + 3] + (p[q + 1] - f[k + 1]) * f[k + 4] + (p[q + 2] - f[k + 2]) * f[k + 5] >= 0) continue;
      const side = (x - f[k]) * f[k + 6] + (z - f[k + 2]) * f[k + 7], h = y - f[k + 1]; if (Math.abs(side) < f[k + 8] && h > -1 && h < 14 + f[k + 9]) return true;
    }
    return false;
  }
  /** Back onto the track a little before the last safe spot, with a W-boost allowance. ahead: skip past whatever is holding it up. Quick resets do not count as tries, or tapping the key would carry a marble forward. */
  respawn(i: number, ahead = false) {
    const s = this.s, o = i * STRIDE, ix = this.index, tr = s[o + F.TRY], real = ahead || s[o + F.LOST] >= TUNE.fallDelay || s[o + F.AIR] > TUNE.maxAir; let g = this.prep.spot[s[o + F.SAFE]];
    if (ahead || (real && tr >= 1.5)) { // the usual spot is not working out
      const r0 = this.track.ribbons[ix.segRibbon[g]], at = r0.prog[ix.segI[g]], high = s[o + F.HIGH], want = (high > at && high < at + 60 ? high : at) + 10 + 14 * Math.floor(tr); let e = ix.segI[g], r = r0;
      if (want < r.prog[r.n - 1]) while (e < r.n - 2 && r.prog[e] < want) e++;
      else for (const c of this.track.ribbons) if (c.prog[0] <= want + 25 && c.prog[c.n - 1] > want) { r = c; e = 0; while (e < r.n - 2 && r.prog[e] < want) e++; break; }
      if (r.prog[e] < this.track.length - 3) g = this.prep.spot[Math.min(ix.base[r.id] + r.n - 2, ix.base[r.id] + e + BACK)];
    }
    this.setAt(i, g);
    s[o + F.PROG] = s[o + F.HIGH] = this.track.ribbons[ix.segRibbon[g]].prog[ix.segI[g]]; s[o + F.SAFE] = g; s[o + F.LOST] = 0; s[o + F.STUCK] = 0; s[o + F.STALL] = 0; s[o + F.TRY] = tr + (real ? 1 : 0); s[o + F.AGAIN] = TUNE.resetEvery; s[o + F.DX] = s[o + F.DY] = s[o + F.DZ] = 0;
    s[o + F.BOOST] = TUNE.boostTime; s[o + F.STATUS] = STATUS.RACING; s[o + F.FALLS]++;
    this.ev('respawn', i, -1, 1);
  }
  /** Set marble i rolling gently at the start of segment g, on the lowest part of the section. */
  private setAt(i: number, g: number) {
    const Rm = this.rad[i];
    const s = this.s, o = i * STRIDE, ix = this.index, r = this.track.ribbons[ix.segRibbon[g]], e = ix.segI[g], a = 3 * e, h = Rm + 0.2, v = TUNE.respawnSpeed;
    const ph = Math.max(-r.aL[e] * 0.6, Math.min(r.aR[e] * 0.6, Math.atan2(-r.N[a + 1], r.U[a + 1]) + (((i * 5) % 12) - 5.5) * 0.12 / r.R[e])), up = r.R[e] - (r.R[e] - h) * Math.cos(ph), rt = (r.R[e] - h) * Math.sin(ph);
    for (let k = 0; k < 3; k++) { s[o + k] = r.P[a + k] + r.U[a + k] * up + r.N[a + k] * rt; s[o + 3 + k] = r.T[a + k] * v; s[o + 6 + k] = r.N[a + k] * (-v / Rm); this.prev[i * 3 + k] = s[o + k]; }
    s[o + F.SEG] = g; s[o + F.AIR] = 0; s[o + F.GHOST] = TUNE.ghostTime;
  }
  /** Race order: finished first by time, then by progress. Fills `out` with marble indices. */
  order(out: number[]): number[] {
    const s = this.s; out.length = this.n; for (let i = 0; i < this.n; i++) out[i] = i;
    const key = (i: number) => { const o = i * STRIDE; return s[o + F.STATUS] === STATUS.FINISHED ? 1e9 - s[o + F.FINISH] : s[o + F.PROG]; };
    return out.sort((a, b) => key(b) - key(a));
  }
  /** Copy synced state from another world or a network buffer (length n*STRIDE). */
  load(s: ArrayLike<number>, tick: number) { this.s.set(s); this.tick = tick; for (let i = 0; i < this.n; i++) this.grounded[i] = this.s[i * STRIDE + F.AIR] === 0 ? 1 : 0; }
}
export const secs = (ticks: number) => ticks / TICK_RATE;

const inArc = (x: number, y: number, aL: number, aR: number) => { const p = Math.atan2(x, -y); return p >= -aL && p <= aR; };

/** Follow a free fall and return the segment it comes down on (inside the channel, progress at most maxProg), or -1. Air time so far in FLIGHT.t. */
const FLIGHT = { t: 0 };
function flight(track: Track, ix: TrackIndex, x: number, y: number, z: number, vx: number, vy: number, vz: number, maxProg: number, from = -1, slack = 0): number {
  const h = 0.07;
  for (let t = h; t < 6; t += h) {
    x += vx * h; z += vz * h; vy -= TUNE.gravity * h; y += (vy + TUNE.gravity * h * 0.5) * h; if (y < track.killY) return -1;
    const drop = Math.max(1, -vy * h + 1), list = ix.column(x, z);
    for (let c = 0; c < list.length; c++) {
      const g = list[c]; if (y > ix.segYMax[g] + 1 || y < ix.segYMin[g] - drop) continue;
      const r = track.ribbons[ix.segRibbon[g]], e = ix.segI[g], a = 3 * e; if (r.prog[e] > maxProg || (r.id === from && t < 0.3)) continue;
      const px = x - r.P[a], py = y - r.P[a + 1], pz = z - r.P[a + 2], f = px * r.T[a] + py * r.T[a + 1] + pz * r.T[a + 2]; if (f < -1 || f > 2) continue;
      const lx = px * r.N[a] + py * r.N[a + 1] + pz * r.N[a + 2], R = r.R[e], reach = (an: number) => R * (an > 1.57 ? 1 : Math.sin(an)) + 0.4 + slack;
      if (r.aL[e] + r.aR[e] > 5.6) { const ly = px * r.U[a] + py * r.U[a + 1] + pz * r.U[a + 2] - R; if (lx * lx + ly * ly < R * R) { FLIGHT.t = t; return g; } } // inside a closed tube there is nowhere to fall
      if (lx > reach(r.aR[e]) || lx < -reach(r.aL[e])) continue;
      const vu = vx * r.U[a] + vy * r.U[a + 1] + vz * r.U[a + 2], up = px * r.U[a] + py * r.U[a + 1] + pz * r.U[a + 2] - (R - sqrt(Math.max(0, R * R - lx * lx)));
      if (vu < 1 + slack && up < 0.7 + slack && up - vu * h > -0.3) { FLIGHT.t = t; return g; }
    }
  }
  return -1;
}

const NONE = new Int32Array(0);
const PAST = 120; // metres beyond the finish line. Ribbons with more progress than this are scenery; landing anywhere else counts, however far ahead
const BACK = 5; // samples (about metres) between the last safe spot and where a marble is put back
function prepare(track: Track, ix: TrackIndex): Prep {
  const dP = track.ribbons.map((r) => { const D = Float32Array.from(r.T); for (let i = 1; i < r.n - 1; i++) for (let k = 0; k < 3; k++) D[3 * i + k] = (r.P[3 * i + 3 + k] - r.P[3 * i - 3 + k]) / (r.S[i + 1] - r.S[i - 1]); return D; });
  const total = ix.segI.length, spot = new Int32Array(total), obs = new Float64Array(track.obstacles.length * 4), finish: number[] = [], finishSeg: number[] = [], cells = new Map<number, number[]>();
  track.obstacles.forEach((b, k) => { const reach = b.r + b.len + b.h + R_MAX; obs.set([...b.pos, reach * reach], 4 * k);
    const C = TrackIndex.CELL, m = reach + 0.01; for (let cx = Math.floor((b.pos[0] - m) / C); cx <= Math.floor((b.pos[0] + m) / C); cx++) for (let cz = Math.floor((b.pos[2] - m) / C); cz <= Math.floor((b.pos[2] + m) / C); cz++) { const key = cx * 65536 + cz; let l = cells.get(key); if (!l) cells.set(key, (l = [])); l.push(k); } });
  const obsCells = new Map<number, Int32Array>(); for (const [k, l] of cells) obsCells.set(k, Int32Array.from(l));
  const lists: number[][] = Array.from({ length: total }, () => []);
  track.pads.forEach((p, k) => { const r = track.ribbons[p.ribbon]; for (let e = 0; e < r.n - 1; e++) if (r.S[e + 1] > p.s0 - 0.01 && r.S[e] < p.s1 + 0.01) lists[ix.base[r.id] + e].push(k); });
  const pads = lists.map((l) => (l.length ? Int32Array.from(l) : null)), traps = lists.map((l) => { const q = l.map((k) => track.pads[k]).filter((p) => p.kind === 'trap'); return q.length ? q : null; });
  for (const r of track.ribbons) if (r.prog[r.n - 1] >= track.length && r.prog[0] <= track.length) {
    let e = 0; while (e < r.n - 2 && r.prog[e + 1] < track.length) e++; const u = (track.length - r.prog[e]) / Math.max(1e-6, r.prog[e + 1] - r.prog[e]), a = 3 * e, b = a + 3, w = 1 - u;
    const tx = w * r.T[a] + u * r.T[b], tz = w * r.T[a + 2] + u * r.T[b + 2], l = Math.hypot(tx, tz) || 1, half = r.R[e] * Math.sin(Math.min(1.57, Math.max(r.aL[e], r.aR[e]))) + 4;
    finish.push(w * r.P[a] + u * r.P[b], w * r.P[a + 1] + u * r.P[b + 1], w * r.P[a + 2] + u * r.P[b + 2], tx / l, 0, tz / l, -tz / l, tx / l, half, 0); finishSeg.push(ix.base[r.id] + r.n - 2);
  }
  /** Can a slow marble be set down at sample e of r and roll on from there? */
  const good = (r: Ribbon, e: number) => {
    if (e < 0 || e > r.n - 3) return false;
    for (let j = e; j < Math.min(r.n, e + 7); j++) {
      const a = 3 * j, low = Math.atan2(-r.N[a + 1], r.U[a + 1]), hole = traps[ix.base[r.id] + Math.min(j, r.n - 2)]; if (r.U[a + 1] < 0.5) return false;
      if (hole && j < e + 4) for (const p of hole) { const x = Math.max(-r.aL[j] * 0.6, Math.min(r.aR[j] * 0.6, low)) * r.R[j]; if (x > p.x0 - 1.2 && x < p.x1 + 1.2) return false; } // over a trapdoor
      if ((low > r.aR[j] * 0.75 && r.railR[j] < 0.4) || (low < -r.aL[j] * 0.75 && r.railL[j] < 0.4)) return false; // leans so far that it would slide off
      if (j < e + 4) for (const b of track.obstacles) if (Math.hypot(b.pos[0] - r.P[a], b.pos[1] - r.P[a + 1], b.pos[2] - r.P[a + 2]) < b.r + b.len + 1.1) return false;
    }
    return true;
  };
  for (const r of track.ribbons) {
    const base = ix.base[r.id], last = r.n - 1, z = 3 * last;
    // over the gap at the end of this ribbon, for marbles that cannot get up to jumping speed again
    let over = -1; if (r.prog[last] < track.length) for (const v of [14, 20, 26, 9]) {
      const g = flight(track, ix, r.P[z] + r.U[z] * Rm, r.P[z + 1] + r.U[z + 1] * Rm, r.P[z + 2] + r.U[z + 2] * Rm, r.T[z] * v, r.T[z + 1] * v, r.T[z + 2] * v, r.prog[last] + 150, r.id);
      if (g < 0) continue; const to = track.ribbons[ix.segRibbon[g]]; if (to.prog[ix.segI[g]] < r.prog[last] - 5) continue;
      if (FLIGHT.t > 0.16) over = g; break;
    }
    const beyond = new Int32Array(r.n).fill(-1); // sample after a loop, for spots inside it or on the run-up
    for (let e = 0; e < r.n; e++) if (r.U[3 * e + 1] < 0) { let a = e, b = e; while (b < last && r.U[3 * b + 1] < 0.95) b++; while (a > 0 && r.U[3 * a + 1] < 0.95) a--; beyond.fill(b + 1, Math.max(0, a - 16), b + 1); e = b; }
    for (let i = 0; i < last; i++) {
      let e = Math.max(Math.min(1, last - 1), i - BACK), rr = r;
      if (beyond[i] >= 0) e = Math.min(last - 1, beyond[i]);
      if (over >= 0 && r.S[last] - r.S[Math.max(i, e)] < 14) { rr = track.ribbons[ix.segRibbon[over]]; e = Math.min(rr.n - 2, ix.segI[over] + 2); }
      let k = e; if (rr === r && beyond[i] < 0) { while (k > 0 && !good(rr, k) && e - k < 60) k--; if (beyond[k] >= 0) k = beyond[k]; }
      if (!good(rr, k)) { k = e; while (k < rr.n - 2 && !good(rr, k) && k - e < 40) k++; if (!good(rr, k) && rr === r && over >= 0 && k > last - 14) { rr = track.ribbons[ix.segRibbon[over]]; k = ix.segI[over] + 2; } else if (!good(rr, k)) k = e; }
      spot[base + i] = ix.base[rr.id] + Math.min(rr.n - 2, k);
    }
  }
  const lip = Uint8Array.from(track.ribbons, (r) => { // does any road go on from its end? Hoops, forks and joins start or run past close to it
    const z = 3 * (r.n - 1), x = r.P[z], y = r.P[z + 1], h = r.P[z + 2]; if (r.prog[r.n - 1] >= track.length) return 0;
    return track.ribbons.some((q) => { if (q !== r) for (let a = 0; a < 3 * q.n; a += 3) if (Math.abs(q.P[a] - x) < 2 && Math.abs(q.P[a + 1] - y) < 2 && Math.abs(q.P[a + 2] - h) < 2) return true; return false; }) ? 0 : 1;
  });
  const coil = track.ribbons.map((r) => {
    const C = new Float32Array(r.n), bend = (e: number) => { const a = 3 * e; return ((r.T[a + 3] - r.T[a]) * r.N[a] + (r.T[a + 4] - r.T[a + 1]) * r.N[a + 1] + (r.T[a + 5] - r.T[a + 2]) * r.N[a + 2]) / (r.S[e + 1] - r.S[e]); };
    for (let e = 0; e < r.n - 1;) {
      const way = Math.sign(bend(e)); let z = e, turn = 0; while (z < r.n - 1 && bend(z) * way > TUNE.coilBend) { turn += bend(z) * way * (r.S[z + 1] - r.S[z]); z++; }
      const m = Math.max(0, Math.min(1, (turn - TUNE.coilFrom) / (TUNE.coilFull - TUNE.coilFrom))); if (m > 0) for (let q = e; q < z; q++) C[q] = bend(q) * m; e = Math.max(z, e + 1);
    }
    return C;
  });
  return { dP, coil, lip, spot, finish: Float64Array.from(finish), finishSeg: Int32Array.from(finishSeg), obs, obsCells, pads, traps, ground: groundHeight(track, track.theme) };
}
