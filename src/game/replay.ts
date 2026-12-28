import type { SessionLike, Track } from '../types.ts';
import { MAX_PLAYERS as N } from '../types.ts';
import { F, STRIDE } from '../sim/world.ts';
import type { World } from '../sim/world.ts';
import { isActive } from './session.ts';
import type { Cut } from './protocol.ts';

/** One moment of a race as it was on this screen. `t` is the race clock, `clock` the one that drives the machinery. */
interface Shot { t: number; clock: number; pose: Float32Array; s: Float32Array; normal: Float32Array; grounded: Uint8Array; mask: number }
export interface Clip { cut: Cut; at: number; shots: Shot[] }
const key = (c: Cut) => `${c.slot} ${c.at}`;

const GAP = 1 / 40, KEEP = 16, LONG = 8, LEAD = 2.2, TAIL = 1.6;

/**
 * Keeps the last few seconds of the race, and cuts out the shortcuts that the host lists as the best so far. Each player's own machine does this for itself:
 * nothing but the list travels between them.
 */
export class Recorder {
  private shots: Shot[] = []; private due: Cut[] = []; readonly clips = new Map<string, Clip>();
  reset() { this.shots.length = this.due.length = 0; this.clips.clear(); }
  /** What the host has listed: new ones are cut out as soon as their end is recorded, those that have dropped off are forgotten. */
  want(list: Cut[]) {
    const ids = list.map(key); for (const id of this.clips.keys()) if (!ids.includes(id)) this.clips.delete(id);
    this.due = list.filter((c) => !this.clips.has(key(c)));
  }
  push(s: SessionLike, w: World, t: number) {
    const last = this.shots.at(-1); if (last && t - last.t < GAP && t >= last.t) return;
    const old = this.shots.length && t - this.shots[0].t > KEEP ? this.shots.shift()! : null, shot = old ?? { t: 0, clock: 0, pose: new Float32Array(N * 10), s: new Float32Array(N * STRIDE), normal: new Float32Array(N * 3), grounded: new Uint8Array(N), mask: 0 };
    const kept = old && [...this.clips.values()].some((c) => c.shots.includes(old)) ? { t: 0, clock: 0, pose: new Float32Array(N * 10), s: new Float32Array(N * STRIDE), normal: new Float32Array(N * 3), grounded: new Uint8Array(N), mask: 0 } : shot; // a frame that is part of a clip is not used again
    kept.t = t; kept.clock = t + w.startTick / 120; kept.mask = 0; kept.s.set(w.s); kept.normal.set(w.normal); kept.grounded.set(w.grounded);
    for (let i = 0; i < N; i++) if (isActive(s, i)) { kept.mask |= 1 << i; s.pose(i, kept.pose.subarray(i * 10, i * 10 + 10)); }
    this.shots.push(kept); for (const c of this.due) if (t > c.at / 1000 + TAIL) { this.due = this.due.filter((x) => x !== c); this.cut(c); }
  }
  private cut(c: Cut) {
    const o = c.slot * STRIDE, at = c.at / 1000; let k = this.shots.length - 1; while (k > 0 && this.shots[k].t > c.from / 1000 - 0.1) k--; if (k < 0) return;
    while (k > 0 && (this.shots[k].s[o + F.LOST] > 0 || this.shots[k].s[o + F.AIR] > 0.1 || !this.shots[k].grounded[c.slot])) k--; // back to where it left the road
    const from = Math.max(this.shots[k].t - LEAD, at - LONG), shots = this.shots.filter((q) => q.t >= from && q.t <= at + TAIL); if (shots.length > 20) this.clips.set(key(c), { cut: c, at: this.shots[k].t, shots });
  }
  /** The race is over: finish what is still being recorded, and hand out the clips, best first. */
  take(list: Cut[]): Clip[] { this.want(list); for (const c of this.due.splice(0)) this.cut(c); return list.flatMap((c) => this.clips.get(key(c)) ?? []); }
}

/** Plays a clip. Looks like a World to the camera and to whatever draws marbles. */
export class Replay {
  readonly world: World; readonly clip: Clip; readonly track: Track; t: number; private k = 0; private pose10 = new Float32Array(10);
  constructor(clip: Clip, w: World) {
    this.clip = clip; this.track = w.track; this.t = clip.shots[0].t; const a = clip.shots[0];
    this.world = Object.create(w, { s: { value: new Float64Array(a.s), writable: true }, normal: { value: new Float64Array(a.normal), writable: true }, grounded: { value: new Uint8Array(a.grounded), writable: true } }) as World;
  }
  get over() { return this.t >= this.clip.shots.at(-1)!.t; }
  get mask() { return this.clip.shots[this.k].mask; }
  get clock() { const { shots } = this.clip, a = shots[this.k]; return a.clock + (this.t - a.t); }
  /** Slower while it is in the air, because that is the part worth watching. */
  update(dt: number) {
    const { shots, at } = this.clip, slot = this.clip.cut.slot, a = shots[this.k], air = this.t > at && (a.s[slot * STRIDE + F.LOST] > 0 || !a.grounded[slot]); this.t = Math.min(shots.at(-1)!.t, this.t + dt * (air ? 0.7 : 1));
    while (this.k < shots.length - 2 && shots[this.k + 1].t <= this.t) this.k++; const b = shots[this.k]; this.world.s.set(b.s); this.world.normal.set(b.normal); this.world.grounded.set(b.grounded);
  }
  pose(i: number, out: Float32Array) {
    const { shots } = this.clip, a = shots[this.k], b = shots[Math.min(shots.length - 1, this.k + 1)], o = i * 10, P = a.pose, q = b.pose, far = Math.hypot(P[o] - q[o], P[o + 1] - q[o + 1], P[o + 2] - q[o + 2]) > 4, w = far || b.t <= a.t ? 0 : Math.max(0, Math.min(1, (this.t - a.t) / (b.t - a.t)));
    const flip = P[o + 3] * q[o + 3] + P[o + 4] * q[o + 4] + P[o + 5] * q[o + 5] + P[o + 6] * q[o + 6] < 0 ? -1 : 1, r = this.pose10;
    for (let k = 0; k < 10; k++) r[k] = P[o + k] * (1 - w) + q[o + k] * w * (k > 2 && k < 7 ? flip : 1);
    const l = 1 / (Math.hypot(r[3], r[4], r[5], r[6]) || 1); for (let k = 3; k < 7; k++) r[k] *= l; out.set(r);
  }
}
