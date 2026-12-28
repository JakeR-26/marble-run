import { World, STRIDE, F, TUNE } from './world.ts';
import { IN_BOOST, IN_BRAKE, IN_DASH, IN_LEFT, IN_RESET, IN_RIGHT, STATUS } from '../types.ts';

/** Repeatable 0..1 noise from two small integers. */
const noise = (a: number, b: number) => { let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

/**
 * What a bot presses, from the state alone (no memory, no allocation). skill 0..1.
 * Each bot picks its own lane on every stretch of track, feels for the lane with a reaction delay, judges how fast the next
 * open bend can be taken (well or badly, by skill) and now and then simply goes for it.
 */
export function botInput(w: World, i: number, skill: number): number {
  const s = w.s, o = i * STRIDE, st = s[o + F.STATUS]; if (st !== STATUS.RACING && st !== STATUS.FALLING) return 0;
  if (s[o + F.LOST] > 0 || s[o + F.AIR] > TUNE.maxAir) return w.hopeless(i) ? IN_RESET : 0;
  const seg = s[o + F.SEG], r = w.track.ribbons[w.index.segRibbon[seg]], e = w.index.segI[seg], a = 3 * e, last = r.n - 1, sp = w.speed(i), T = r.T, N = r.N, U = r.U, P = r.P;
  const mood = noise(i, r.id * 16 + (s[o + F.FALLS] & 15)), daring = mood > 0.93 - 0.08 * (1 - skill) && s[o + F.TRY] < 1; // a different idea on every stretch
  let bits = s[o + F.BOOST] > 0 && s[o + F.AIR] < 0.5 && sp < TUNE.boostMaxSpeed ? IN_BOOST : 0;

  // the bends ahead: fastest speed at which the marble still sits inside the edge, against what it will be doing by then
  // (0.7: a marble swings well past its balance point when it enters a bend)
  let danger = 0, side = 0; const nerve = (daring ? 1.5 : 1.12 - 0.17 * skill) + (noise(i, r.id + 99) - 0.5) * 0.3 * (1 - skill * 0.7);
  if (sp > 9) for (let k = 0, d = 3; k < 4; k++, d += 5 + k * 4) {
    const f = Math.min(last - 5, e + d); if (f < e) break; const b = 3 * f, c = b + 15, ds = r.S[f + 5] - r.S[f];
    const bend = ((T[c] - T[b]) * N[b] + (T[c + 1] - T[b + 1]) * N[b + 1] + (T[c + 2] - T[b + 2]) * N[b + 2]) / ds, k2 = Math.abs(bend); if (k2 < 0.008) continue;
    const right = bend > 0, rail = right ? r.railL[f + 2] : r.railR[f + 2]; if (rail > 0.5) continue; // thrown to the outside: left in a right turn
    const low = Math.atan2(-N[b + 1], U[b + 1]), room = (right ? r.aL[f + 2] + low : r.aR[f + 2] - low) + rail; if (room > 1.45) continue;
    const safe = Math.sqrt((TUNE.gravity * Math.tan(Math.max(0.05, room * 0.7))) / k2) * nerve, over = sp / Math.max(safe, 8); if (over > danger) { danger = over; side = right ? 1 : -1; }
  }
  if (danger > 1 && sp > 10) bits |= IN_BRAKE;

  // lane: anywhere in the middle part, the outside edge when daring, the inside of a bend that looks too fast
  const l = Math.min(last, e + 2 + Math.round(sp * 0.3)), m = 3 * l, half = Math.min(Math.min(r.aL[l], r.aR[l], 1.2) * r.R[l], 8);
  let lane = (noise(i, r.id + 31) * 2 - 1) * (daring ? 0.75 : 0.42) * half; if (danger > 0.9 && !daring) lane = side * 0.35 * half;
  else if (noise(i, (w.tick >> 8) + 500) > 0.45) { // feeling rowdy: lean on whoever is alongside
    let best = 25; for (let j = 0; j < w.n; j++) { const q = j * STRIDE; if (j === i || s[q + F.STATUS] !== STATUS.RACING) continue;
      const dx = s[q] - s[o], dy = s[q + 1] - s[o + 1], dz = s[q + 2] - s[o + 2], d = dx * dx + dy * dy + dz * dz; if (d >= best) continue; best = d;
      lane = Math.max(-0.6 * half, Math.min(0.6 * half, (s[q] - P[a]) * N[a] + (s[q + 1] - P[a + 1]) * N[a + 1] + (s[q + 2] - P[a + 2]) * N[a + 2])); }
  }
  const loop = s[o + F.AIR] === 0 && w.pressed(o) > 0, look = 0.35, x = (s[o] - P[a]) * N[a] + (s[o + 1] - P[a + 1]) * N[a + 1] + (s[o + 2] - P[a + 2]) * N[a + 2];
  const vx = s[o + 3] * N[a] + s[o + 4] * N[a + 1] + s[o + 5] * N[a + 2], drift = (P[m] - P[a]) * N[a] + (P[m + 1] - P[a + 1]) * N[a + 1] + (P[m + 2] - P[a + 2]) * N[a + 2];
  const err = x + vx * look - lane - drift * 0.5, slack = (loop ? 1.3 : 0.35) + 0.8 * (1 - skill); // steering bites hard in a loop: only use it to come off the side
  if (((w.tick >> 3) + i * 5) % 6 < 2 + 4 * skill && (err > slack || err < -slack)) {
    const back = s[o + 3] * T[a] + (loop ? s[o + 4] * T[a + 1] : 0) + s[o + 5] * T[a + 2] < -1.5; // left and right follow the direction of travel
    bits |= err > 0 !== back ? IN_LEFT : IN_RIGHT;
  }
  // a dash: out of a bend that is going wrong, or, when in the mood, into somebody alongside. Never one that ends beyond the edge
  if (s[o + F.DASH] === 0 && w.recharge > 0 && s[o + F.AIR] === 0 && half > 2.2 && s[o + F.TRY] < 1) {
    let to = danger > 1.15 && !daring ? side : 0;
    if (to === 0 && noise(i, (w.tick >> 7) + 900) > 0.86 - 0.2 * skill) for (let j = 0; j < w.n; j++) {
      const q = j * STRIDE; if (j === i || s[q + F.STATUS] !== STATUS.RACING || s[q + F.AIR] > 0) continue; const dx = s[q] - s[o], dy = s[q + 1] - s[o + 1], dz = s[q + 2] - s[o + 2]; if (dx * dx + dy * dy + dz * dz > 9) continue;
      const ahead = dx * T[a] + dy * T[a + 1] + dz * T[a + 2], over = dx * N[a] + dy * N[a + 1] + dz * N[a + 2]; if (Math.abs(ahead) > 0.9 || Math.abs(over) < 1.1) continue; to = over > 0 ? 1 : -1; break;
    }
    if (to !== 0 && (x + vx * 0.3) * to < half - 2.4) { const back = s[o + 3] * T[a] + s[o + 4] * T[a + 1] + s[o + 5] * T[a + 2] < -1.5; bits = (bits & ~(IN_LEFT | IN_RIGHT)) | IN_DASH | (to > 0 !== back ? IN_RIGHT : IN_LEFT); }
  }
  return bits;
}
