import type { SessionLike, SimEvent, Track } from '../types.ts';
import { MAX_PLAYERS as N } from '../types.ts';
import { F, STRIDE } from '../sim/world.ts';
import type { World } from '../sim/world.ts';
import { isActive } from './session.ts';

/** One moment of a race as it was on this screen. `t` is the race clock, `clock` the one that drives the machinery. */
interface Shot { t: number; clock: number; pose: Float32Array; s: Float32Array; normal: Float32Array; grounded: Uint8Array; mask: number }
export interface Clip { slot: number; metres: number; at: number; shots: Shot[] }

const GAP = 1 / 40, KEEP = 12, LEAD = 2.2, TAIL = 1.6;

/**
 * Keeps the last few seconds of the race, and cuts out every marble's best shortcut. Each player's own machine does this for itself:
 * nothing but "whose shortcut to show" travels between them.
 */
export class Recorder {
  private shots: Shot[] = []; private due: { slot: number; metres: number; t: number }[] = []; readonly clips = new Map<number, Clip>();
  reset() { this.shots.length = this.due.length = 0; this.clips.clear(); }
  push(s: SessionLike, w: World, t: number) {
    const last = this.shots.at(-1); if (last && t - last.t < GAP && t >= last.t) return;
    const old = this.shots.length && t - this.shots[0].t > KEEP ? this.shots.shift()! : null, shot = old ?? { t: 0, clock: 0, pose: new Float32Array(N * 10), s: new Float32Array(N * STRIDE), normal: new Float32Array(N * 3), grounded: new Uint8Array(N), mask: 0 };
    const kept = old && [...this.clips.values()].some((c) => c.shots.includes(old)) ? { t: 0, clock: 0, pose: new Float32Array(N * 10), s: new Float32Array(N * STRIDE), normal: new Float32Array(N * 3), grounded: new Uint8Array(N), mask: 0 } : shot; // a frame that is part of a clip is not used again
    kept.t = t; kept.clock = t + w.startTick / 120; kept.mask = 0; kept.s.set(w.s); kept.normal.set(w.normal); kept.grounded.set(w.grounded);
    for (let i = 0; i < N; i++) if (isActive(s, i)) { kept.mask |= 1 << i; s.pose(i, kept.pose.subarray(i * 10, i * 10 + 10)); }
    this.shots.push(kept); if (this.due.length && t > this.due[0].t + TAIL) this.cut(this.due.shift()!);
  }
  event(e: SimEvent, t: number, big: number) { if (e.type === 'shortcut' && e.strength >= big && e.strength > (this.clips.get(e.i)?.metres ?? 0)) this.due.push({ slot: e.i, metres: e.strength, t }); }
  private cut(d: { slot: number; metres: number; t: number }) {
    const o = d.slot * STRIDE; let k = this.shots.length - 1; while (k > 0 && this.shots[k].t > d.t - 0.1) k--;
    while (k > 0 && (this.shots[k].s[o + F.LOST] > 0 || this.shots[k].s[o + F.AIR] > 0.1 || !this.shots[k].grounded[d.slot])) k--; // back to where it left the road
    const from = this.shots[k].t - LEAD; const shots = this.shots.filter((q) => q.t >= from && q.t <= d.t + TAIL); if (shots.length > 20) this.clips.set(d.slot, { slot: d.slot, metres: d.metres, at: this.shots[k].t, shots });
  }
  /** The race is over: finish what is still being recorded, and hand out the clip of this marble. */
  take(slot: number): Clip | null { for (const d of this.due.splice(0)) this.cut(d); return this.clips.get(slot) ?? null; }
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
    const { shots, slot, at } = this.clip, a = shots[this.k], air = this.t > at && (a.s[slot * STRIDE + F.LOST] > 0 || !a.grounded[slot]); this.t = Math.min(shots.at(-1)!.t, this.t + dt * (air ? 0.7 : 1));
    while (this.k < shots.length - 2 && shots[this.k + 1].t <= this.t) this.k++; const b = shots[this.k]; this.world.s.set(b.s); this.world.normal.set(b.normal); this.world.grounded.set(b.grounded);
  }
  pose(i: number, out: Float32Array) {
    const { shots } = this.clip, a = shots[this.k], b = shots[Math.min(shots.length - 1, this.k + 1)], o = i * 10, P = a.pose, q = b.pose, far = Math.hypot(P[o] - q[o], P[o + 1] - q[o + 1], P[o + 2] - q[o + 2]) > 4, w = far || b.t <= a.t ? 0 : Math.max(0, Math.min(1, (this.t - a.t) / (b.t - a.t)));
    const flip = P[o + 3] * q[o + 3] + P[o + 4] * q[o + 4] + P[o + 5] * q[o + 5] + P[o + 6] * q[o + 6] < 0 ? -1 : 1, r = this.pose10;
    for (let k = 0; k < 10; k++) r[k] = P[o + k] * (1 - w) + q[o + k] * w * (k > 2 && k < 7 ? flip : 1);
    const l = 1 / (Math.hypot(r[3], r[4], r[5], r[6]) || 1); for (let k = 3; k < 7; k++) r[k] *= l; out.set(r);
  }
}
