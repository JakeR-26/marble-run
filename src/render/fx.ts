import type { MarbleLook, SimEvent } from '../types.ts';
import { hexRgb } from './skins.ts';

/** Metres between puffs. */
const GAP: Partial<Record<MarbleLook['trail'], number>> = { smoke: 0.95, sparkle: 0.6, bubbles: 1.1, twin: 0.32, helix: 0.3, comet: 0.36, fire: 0.42, confetti: 0.8, snow: 0.65, slime: 0.5, coins: 1.3, stardust: 0.42,
  dotted: 1.1, racing: 0.18, leaves: 0.75, petals: 0.6, zigzag: 0.3, ink: 0.5, embers: 0.45, fireflies: 0.9, popcorn: 0.75, toxic: 0.5, echo: 1.2, sparks: 0.36, rings: 3.4, aurora: 0.3, dna: 0.24, fireworks: 5 };
const LIME = [0.72, 0.98, 0.3], SLIME = [0.36, 0.82, 0.18];
const SLOTS = 32; // marbles we keep trail state for
/** Extra numbers per particle: velocity, age, life, start size, growth per life, start alpha, gravity, drag, kind (1 = trail) */
const X = 11;
const PI2 = Math.PI * 2;
const SMOKE = [0.82, 0.8, 0.78], SOOT = [0.42, 0.4, 0.42], HOT = [1, 0.93, 0.6], WHITE = [1, 1, 1], GOLD = [1, 0.8, 0.22], DUST = [0.93, 0.87, 0.77], FIRE = [1, 0.62, 0.15], AQUA = [0.55, 0.95, 1];
const LEAVES = [[0.88, 0.32, 0.12], [0.96, 0.6, 0.14], [0.72, 0.2, 0.1], [0.98, 0.78, 0.25]], PETALS = [[1, 0.66, 0.8], [1, 0.84, 0.91], [1, 0.97, 0.98]], INKY = [0.09, 0.08, 0.2], VIOLET = [0.5, 0.26, 0.78], CORN = [1, 0.95, 0.78], GLOW = [0.85, 1, 0.42], SPARK = [0.75, 0.88, 1];
const CONFETTI = [[0.95, 0.27, 0.2], [1, 0.8, 0.2], [0.17, 0.6, 0.93], [0.25, 0.75, 0.42], [1, 0.45, 0.7], [1, 0.97, 0.88]];

/**
 * Small camera-facing discs. `particles[0 .. count*8]` is in the Frame.particles format; size is the disc's radius.
 * Call trail() for every visible marble each frame, also those with trail 'none': it is how pad streaks know which way a marble moves.
 */
export class Fx {
  readonly max: number; particles: Float32Array; count = 0;
  private x: Float32Array; private last = new Float32Array(SLOTS * 7); // x,y,z, vx,vy,vz, distance carried
  private seen = new Uint8Array(SLOTS); private walk = new Uint32Array(SLOTS); private seed = 1;
  private colours = new WeakMap<MarbleLook, number[][]>();

  constructor(max = 600) { this.max = max; this.particles = new Float32Array(max * 8); this.x = new Float32Array(max * X); }
  clear() { this.count = 0; this.seen.fill(0); }

  private rnd() { let s = this.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s; return (s >>> 0) / 4294967296; }
  private cols(l: MarbleLook) { let c = this.colours.get(l); if (!c) this.colours.set(l, (c = [l.a, l.b, l.c].map((h) => hexRgb(h).map((v) => v / 255)))); return c; }

  private add(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: ArrayLike<number>, size: number, grow: number, alpha: number, life: number, grav: number, drag: number, trail: number) {
    let i = this.count;
    if (trail && i > this.max * 0.72) return; // leave room for events
    if (i >= this.max) i = Math.floor(this.rnd() * this.max); else this.count++;
    const p = this.particles, o = i * 8, e = this.x, q = i * X;
    p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = size; p[o + 4] = c[0]; p[o + 5] = c[1]; p[o + 6] = c[2]; p[o + 7] = alpha;
    e[q] = vx; e[q + 1] = vy; e[q + 2] = vz; e[q + 3] = 0; e[q + 4] = life; e[q + 5] = size; e[q + 6] = grow; e[q + 7] = alpha; e[q + 8] = grav; e[q + 9] = drag; e[q + 10] = trail;
  }
  /** Ball of n particles flying out. up: extra upward speed; flat: squash of the vertical spread. */
  private burst(n: number, x: number, y: number, z: number, speed: number, up: number, flat: number, c: ArrayLike<number>, size: number, grow: number, alpha: number, life: number, grav: number, drag: number, r = 0.3) {
    for (let k = 0; k < n; k++) {
      const a = this.rnd() * PI2, h = this.rnd() * 2 - 1, w = Math.sqrt(1 - h * h), dx = Math.cos(a) * w, dy = h * flat, dz = Math.sin(a) * w, s = speed * (0.55 + 0.6 * this.rnd());
      this.add(x + dx * r, y + dy * r, z + dz * r, dx * s, dy * s + up, dz * s, c, size * (0.7 + 0.6 * this.rnd()), grow, alpha, life * (0.7 + 0.5 * this.rnd()), grav, drag, 0);
    }
  }

  event(e: SimEvent, look: MarbleLook) {
    const { x, y, z } = e, c = this.cols(look), k = Math.min(1, Math.max(0, e.strength / 14)), i = e.i & (SLOTS - 1);
    switch (e.type) {
      case 'hit': {
        this.burst(3 + Math.round(9 * k), x, y + 0.1, z, 3 + 7 * k, 1.5, 0.8, k > 0.45 ? GOLD : WHITE, 0.06 + 0.05 * k, -0.7, 1, 0.3 + 0.15 * k, 9, 1.5, 0.45);
        if (k > 0.25) this.burst(4, x, y, z, 5 + 5 * k, 1, 0.8, c[1], 0.09, -0.6, 1, 0.45, 12, 1, 0.45);
        if (k > 0.5) { this.burst(Math.round(16 * k), x, y + 0.1, z, 9 + 9 * k, 3, 0.7, FIRE, 0.05, -0.6, 1, 0.5, 16, 0.8, 0.45); this.add(x, y + 0.2, z, 0, 0, 0, HOT, 0.22 + 0.25 * k, 0.8, 0.8, 0.1, 0, 0, 0); } break;
      }
      case 'wall': this.burst(2 + Math.round(6 * k), x, y - 0.1, z, 2.5 + 5 * k, 1.2, 0.6, k > 0.5 ? GOLD : DUST, 0.06 + 0.04 * k, k > 0.5 ? -0.7 : 0.8, 0.9, 0.35, 5, 2, 0.45); break;
      case 'peg': this.burst(4 + Math.round(6 * k), x, y, z, 4 + 5 * k, 1.5, 0.7, WHITE, 0.08, -0.6, 1, 0.35, 8, 1.5, 0.5); break;
      case 'bumper':
        if (e.j === -2) { this.cannon(i, x, y, z); break; }
        for (let q = 0; q < 12; q++) { const a = (q / 12) * PI2; this.add(x + Math.cos(a) * 0.5, y + 0.1, z + Math.sin(a) * 0.5, Math.cos(a) * 9, 0.6, Math.sin(a) * 9, q & 1 ? GOLD : WHITE, 0.16, -0.5, 1, 0.35, 0, 4, 0); }
        this.burst(6, x, y + 0.2, z, 6, 4, 1, c[1], 0.1, -0.5, 1, 0.55, 16, 1); break;
      case 'hop': if (e.j === -2) this.burst(8, x, y - 0.3, z, 4, 1.5, 0.7, GOLD, 0.08, -0.5, 1, 0.4, 4, 2, 0.45); for (let q = 0; q < 6; q++) { const a = ((q + this.rnd()) / 6) * PI2; this.add(x + Math.cos(a) * 0.3, y - 0.42, z + Math.sin(a) * 0.3, Math.cos(a) * 2, 0.4, Math.sin(a) * 2, WHITE, 0.1, 0.8, 0.5, 0.28, 0, 3, 0); } break;
      case 'land': {
        const n = 4 + Math.round(10 * k);
        for (let q = 0; q < n; q++) { const a = ((q + this.rnd() * 0.6) / n) * PI2, s = 2.5 + 5 * k; this.add(x + Math.cos(a) * 0.4, y - 0.4, z + Math.sin(a) * 0.4, Math.cos(a) * s, 0.7 + this.rnd(), Math.sin(a) * s, DUST, 0.12 + 0.08 * k, 1.1, 0.6, 0.45, -0.5, 4, 0); } break;
      }
      case 'dash': for (let q = 0; q < 12; q++) { const a = (q + this.rnd()) / 12 * PI2, v = 2.5 + 2 * this.rnd(); this.add(x + Math.cos(a) * 0.4, y - 0.3 + 0.5 * this.rnd(), z + Math.sin(a) * 0.4, Math.cos(a) * v, 0.6, Math.sin(a) * v, WHITE, 0.14, 1.1, 0.6, 0.34, 0, 3, 0); } break;
      case 'pad': {
        const l = this.last, o = i * 7, s = Math.hypot(l[o + 3], l[o + 4], l[o + 5]) || 1, dx = l[o + 3] / s, dy = l[o + 4] / s, dz = l[o + 5] / s;
        for (let q = 0; q < 14; q++) { const a = (q / 14) * PI2, sx = -dz * Math.cos(a) * 0.6, sy = Math.abs(Math.sin(a)) * 0.6 - 0.25, sz = dx * Math.cos(a) * 0.6, b = this.rnd() * 1.6, v = s * (0.25 + 0.35 * this.rnd()); this.add(x + sx - dx * b, y + sy - dy * b, z + sz - dz * b, dx * v, dy * v, dz * v, q % 3 ? FIRE : AQUA, 0.09, -0.6, 1, 0.4, 0, 1, 0); } break;
      }
      case 'fall': this.burst(6, x, y + 0.3, z, 2, 2, 0.4, WHITE, 0.1, 0.6, 0.7, 0.5, 2, 2); break;
      case 'respawn':
        this.burst(12, x, y - 0.1, z, 7, 0.4, 0.6, WHITE, 0.14, 0.9, 0.6, 0.45, -1, 5, 0.6); this.burst(8, x, y, z, 6, 2.5, 1, c[0], 0.1, -0.6, 1, 0.55, 9, 1.5); break;
      case 'shortcut': this.burst(18, x, y + 0.4, z, 6, 5, 1, GOLD, 0.11, -0.4, 1, 0.8, 11, 1); this.burst(8, x, y + 0.4, z, 5, 5, 1, c[1], 0.11, -0.4, 1, 0.8, 11, 1); break;
      case 'finish':
        for (let q = 0; q < 54; q++) { const a = this.rnd() * PI2, s = 2 + 5 * this.rnd(); this.add(x, y + 0.6, z, Math.cos(a) * s, 8 + 7 * this.rnd(), Math.sin(a) * s, q % 5 ? CONFETTI[q % 6] : c[q % 3], 0.08 + 0.06 * this.rnd(), 0, 1, 1.5 + 0.9 * this.rnd(), 9, 1.4, 0); } break;
      case 'go': break;
    }
  }

  /** Muzzle flash and a cloud that is left hanging where the marble was. */
  private cannon(i: number, x: number, y: number, z: number) {
    this.add(x, y, z, 0, 0, 0, HOT, 0.8, 1, 0.9, 0.12, 0, 0, 0); this.burst(10, x, y, z, 12, 3, 0.7, FIRE, 0.12, -0.7, 1, 0.45, 8, 1.5);
    this.burst(9, x, y, z, 4.5, 2, 0.6, SMOKE, 0.5, 1.6, 0.6, 1.1, -1.5, 2.6, 0.5); this.burst(4, x, y - 0.2, z, 3, 1, 0.5, SOOT, 0.4, 1.4, 0.5, 0.8, -1.2, 2.5, 0.4);
  }
  /** The start gate slaps down on (x,y,z): a line of dust, 2 * half wide, along the unit vector (rx, rz). */
  gate(x: number, y: number, z: number, rx: number, rz: number, half: number) {
    for (let q = 0; q < 40; q++) { const w = (this.rnd() * 2 - 1) * half, s = this.rnd() < 0.5 ? -1 : 1, v = 1.5 + 2.5 * this.rnd(); this.add(x + rx * w, y + 0.1, z + rz * w, -rz * s * v, 0.8 + this.rnd(), rx * s * v, DUST, 0.16, 1.4, 0.65, 0.6, -0.4, 3, 0); }
  }
  /** One popper of paper, thrown up and out. */
  confetti(x: number, y: number, z: number, n = 14) { for (let q = 0; q < n; q++) { const a = this.rnd() * PI2, s = 1 + 6 * this.rnd(); this.add(x, y + 0.6, z, Math.cos(a) * s, 9 + 7 * this.rnd(), Math.sin(a) * s, CONFETTI[q % 6], 0.08 + 0.07 * this.rnd(), 0, 1, 1.6 + 0.9 * this.rnd(), 8, 1.4, 0); } }
  private blow = 0;
  /**
   * Dashes of air standing still in the world, so that speed makes them fly past. (x,y,z,vx,vy,vz): the marble the camera follows.
   * wind 0..1: far out round the view, from sheer speed. tow 0..1: tight round the marble, from a slipstream.
   */
  streaks(x: number, y: number, z: number, vx: number, vy: number, vz: number, wind: number, tow: number, dt: number) {
    const sp = Math.hypot(vx, vy, vz), h = Math.hypot(vx, vz); if (sp < 6 || h < 1) return; this.blow += dt * (26 * wind + 30 * tow); let n = Math.min(4, Math.floor(this.blow)); this.blow -= Math.floor(this.blow);
    const ux = vx / sp, uy = vy / sp, uz = vz / sp, rx = -vz / h, rz = vx / h;
    for (; n > 0; n--) {
      const near = this.rnd() * (30 * tow + 26 * wind) < 30 * tow, a = this.rnd() * PI2, r = near ? 0.75 + 0.45 * this.rnd() : 3.2 + 3.5 * this.rnd(), on = near ? 1.5 + 4 * this.rnd() : 10 + 16 * this.rnd(), up = Math.sin(a) * r, sd = Math.cos(a) * r;
      if (up < (near ? -0.3 : 0.3)) continue; // not through the floor
      const drag = near ? 0.35 : 0, sx = x + rx * sd + ux * on, sy = y + up + uy * on, sz = z + rz * sd + uz * on, gap = near ? 0.26 : 0.4;
      for (let q = 0; q < 5; q++) this.add(sx + ux * gap * q, sy + uy * gap * q, sz + uz * gap * q, vx * drag, vy * drag, vz * drag, near ? AQUA : WHITE, near ? 0.055 : 0.06, 0, (near ? 0.75 : 0.5) * (0.4 + 0.15 * q), near ? 0.34 : 0.75, 0, 0, 1);
    }
  }

  /** Feed marble i's drawn pose once per frame. Emission goes by distance, so it looks the same at any frame rate. */
  trail(i: number, look: MarbleLook, x: number, y: number, z: number, vx: number, vy: number, vz: number, dt: number) {
    if (i < 0 || i >= SLOTS) return;
    const l = this.last, o = i * 7, px = l[o], py = l[o + 1], pz = l[o + 2], d = Math.hypot(x - px, y - py, z - pz), sp = Math.hypot(vx, vy, vz), known = this.seen[i];
    l[o] = x; l[o + 1] = y; l[o + 2] = z; l[o + 3] = vx; l[o + 4] = vy; l[o + 5] = vz; this.seen[i] = 1;
    if (look.trail === 'none' || !known || dt <= 0) return;
    if (d > 3 + sp * dt * 3) { l[o + 6] = 0; return; } // teleported
    if (sp < 2.5) return;
    const t = look.trail, gap = GAP[t] ?? 0.45, c = this.cols(look), ux = vx / sp, uy = vy / sp, uz = vz / sp;
    let at = gap - l[o + 6], n = 0; // metres along this frame's step to the next puff
    for (; at <= d && n < 12; at += gap, n++) {
      const f = at / d, qx = px + (x - px) * f - ux * 0.42, qy = py + (y - py) * f - uy * 0.42, qz = pz + (z - pz) * f - uz * 0.42, w = this.walk[i]++, fade = Math.min(1, (sp - 2.5) / 6);
      if (t === 'ribbon') this.add(qx, qy, qz, 0, 0, 0, c[w % 12 < 6 ? 0 : 1], 0.27, -0.85, 0.62 * fade, 0.42, 0, 0, 1);
      else if (t === 'rainbow') { const h = (w % 14) / 14; this.hue(h); this.add(qx, qy, qz, 0, 0.2, 0, this.tmp, 0.27, -0.7, 0.8 * fade, 0.46, 0, 0, 1); }
      else if (t === 'smoke') this.add(qx, qy - 0.15, qz, vx * 0.08 + (this.rnd() - 0.5), 0.9, vz * 0.08 + (this.rnd() - 0.5), w & 1 ? WHITE : DUST, 0.15, 1.5, 0.42 * fade, 0.6, -0.6, 1.5, 1);
      else if (t === 'twin') { const k = w & 1 ? 0.27 : -0.27, l2 = Math.hypot(ux, uz) || 1; this.add(qx + (uz / l2) * k, qy - 0.05, qz - (ux / l2) * k, 0, 0, 0, c[w & 1], 0.15, -0.8, 0.85 * fade, 0.5, 0, 0, 1); }
      else if (t === 'helix') { const a = w * 0.62 + (w & 1 ? Math.PI : 0), l2 = Math.hypot(ux, uz) || 1, s = Math.cos(a) * 0.42; this.add(qx + (uz / l2) * s, qy + Math.sin(a) * 0.42, qz - (ux / l2) * s, 0, 0, 0, c[w & 1], 0.13, -0.6, 0.95 * fade, 0.6, 0, 0, 1); }
      else if (t === 'comet') { this.add(qx, qy, qz, 0, 0, 0, w & 1 ? c[0] : HOT, w & 1 ? 0.42 : 0.24, -0.95, (w & 1 ? 0.4 : 0.85) * fade, w & 1 ? 0.62 : 0.3, 0, 0, 1); }
      else if (t === 'fire') { const k = w % 3; this.add(qx + (this.rnd() - 0.5) * 0.3, qy + (this.rnd() - 0.5) * 0.3, qz + (this.rnd() - 0.5) * 0.3, vx * 0.15, 1.2 + this.rnd(), vz * 0.15, k === 0 ? HOT : k === 1 ? GOLD : FIRE, 0.3 - 0.05 * k, -0.85, 0.75 * fade, 0.32 + 0.1 * k, -5, 0.5, 1); }
      else if (t === 'bubbles') { const s = 0.07 + 0.11 * this.rnd(), a = (this.rnd() - 0.5) * 0.7, b = (this.rnd() - 0.5) * 0.7, bx = vx * 0.1, bz = vz * 0.1; this.add(qx + a, qy, qz + b, bx, 0.9, bz, AQUA, s, 0.25, 0.45 * fade, 0.8, -1, 1, 1); this.add(qx + a - s * 0.3, qy + s * 0.4, qz + b, bx, 0.9, bz, WHITE, s * 0.3, 0.25, 0.9 * fade, 0.8, -1, 1, 1); }
      else if (t === 'confetti') { this.hue(this.rnd()); this.add(qx, qy + 0.2, qz, vx * 0.25 + (this.rnd() - 0.5) * 4, 2 + 2.5 * this.rnd(), vz * 0.25 + (this.rnd() - 0.5) * 4, this.tmp, 0.1, -0.4, fade, 0.75, 9, 1.6, 1); }
      else if (t === 'snow') this.add(qx + (this.rnd() - 0.5) * 0.9, qy + 0.1 + 0.7 * this.rnd(), qz + (this.rnd() - 0.5) * 0.9, vx * 0.1, 0.3, vz * 0.1, w % 3 ? WHITE : AQUA, 0.06 + 0.05 * this.rnd(), 0, fade, 0.8, 1.4, 1, 1);
      else if (t === 'slime') { const big = w % 3 === 0; this.add(qx + (this.rnd() - 0.5) * 0.3, qy - 0.25, qz + (this.rnd() - 0.5) * 0.3, 0, big ? 0.3 : 1.6, 0, big ? SLIME : LIME, big ? 0.3 : 0.12, big ? 0.35 : -0.5, 0.75 * fade, big ? 0.7 : 0.45, big ? 0.2 : 9, 0, 1); }
      else if (t === 'coins') this.add(qx, qy + 0.15, qz, vx * 0.3 + (this.rnd() - 0.5) * 2.4, 2.6 + 1.5 * this.rnd(), vz * 0.3 + (this.rnd() - 0.5) * 2.4, w % 3 ? GOLD : HOT, 0.13, -0.15, fade, 0.65, 13, 0.6, 1);
      else if (t === 'stardust') { const a = this.rnd() * PI2, r = 0.5 * Math.sqrt(this.rnd()), k = w % 4; this.hue(0.55 + 0.35 * this.rnd()); this.add(qx - uz * Math.cos(a) * r, qy + Math.sin(a) * r, qz + ux * Math.cos(a) * r, vx * 0.04, 0.2, vz * 0.04, k === 0 ? WHITE : this.tmp, k === 0 ? 0.06 : k === 1 ? 0.26 : 0.1, -0.6, (k === 1 ? 0.3 : 1) * fade, 0.95, 0, 0, 1); }
      else if (t === 'dotted') this.add(qx, qy, qz, 0, 0, 0, c[w % 3], 0.2, -0.35, 0.95 * fade, 0.75, 0, 0, 1);
      else if (t === 'racing') { const k = (w % 3) - 1, l2 = Math.hypot(ux, uz) || 1; this.add(qx + (uz / l2) * k * 0.26, qy - 0.1, qz - (ux / l2) * k * 0.26, 0, 0, 0, k ? c[0] : c[1], 0.14, -0.5, 0.9 * fade, 0.36, 0, 0, 1); }
      else if (t === 'leaves' || t === 'petals') { const leaf = t === 'leaves', a = w * 2.4, s = leaf ? 0.12 : 0.085; this.add(qx + Math.cos(a) * 0.35, qy + 0.15 + 0.3 * this.rnd(), qz + Math.sin(a) * 0.35, vx * 0.12 + Math.cos(a) * 1.6, 1.2 + this.rnd(), vz * 0.12 + Math.sin(a) * 1.6, leaf ? LEAVES[w & 3] : PETALS[w % 3], s * (0.8 + 0.5 * this.rnd()), -0.2, fade, leaf ? 0.95 : 1.05, leaf ? 3.2 : 2, 1.8, 1); }
      else if (t === 'zigzag') { const q = (w % 12) / 6, k = (q < 1 ? q * 2 - 1 : 3 - q * 2) * 0.45, l2 = Math.hypot(ux, uz) || 1; this.add(qx + (uz / l2) * k, qy, qz - (ux / l2) * k, 0, 0, 0, w % 12 < 6 ? c[1] : c[2], 0.15, -0.6, 0.95 * fade, 0.55, 0, 0, 1); }
      else if (t === 'ink') { const big = w % 3 === 0; this.add(qx + (this.rnd() - 0.5) * 0.4, qy - 0.1, qz + (this.rnd() - 0.5) * 0.4, vx * 0.05, big ? 0.2 : 1.4, vz * 0.05, big ? INKY : VIOLET, big ? 0.24 : 0.08, big ? 0.9 : -0.3, (big ? 0.7 : 0.9) * fade, big ? 0.75 : 0.5, big ? -0.3 : 7, 1, 1); }
      else if (t === 'embers') this.add(qx + (this.rnd() - 0.5) * 0.6, qy + (this.rnd() - 0.5) * 0.4, qz + (this.rnd() - 0.5) * 0.6, vx * 0.1 + (this.rnd() - 0.5) * 1.5, 0.8 + 1.6 * this.rnd(), vz * 0.1 + (this.rnd() - 0.5) * 1.5, w % 3 === 0 ? HOT : w % 3 === 1 ? FIRE : LEAVES[0], 0.045 + 0.05 * this.rnd(), -0.6, fade, 0.95, -2.2, 1, 1);
      else if (t === 'fireflies') { const a = this.rnd() * PI2, r = 0.35 + 0.5 * this.rnd(), X1 = qx + Math.cos(a) * r, Y1 = qy + 0.1 + 0.6 * this.rnd(), Z1 = qz + Math.sin(a) * r, p = this.rnd() - 0.5, s = this.rnd() - 0.5; this.add(X1, Y1, Z1, p, 0.3, s, GLOW, 0.2, 0.3, 0.32 * fade, 1.1, 0, 0, 1); this.add(X1, Y1, Z1, p, 0.3, s, w & 1 ? HOT : GLOW, 0.07, 0, fade, 1.1, 0, 0, 1); }
      else if (t === 'popcorn') { const a = this.rnd() * PI2, p = Math.cos(a) * 1.8 + vx * 0.3, s = Math.sin(a) * 1.8 + vz * 0.3, u = 3 + 1.8 * this.rnd(); this.add(qx, qy + 0.1, qz, p, u, s, WHITE, 0.12, 0, fade, 0.7, 12, 0.5, 1); this.add(qx + 0.09, qy + 0.05, qz + 0.06, p, u, s, w & 1 ? CORN : GOLD, 0.09, 0, fade, 0.7, 12, 0.5, 1); }
      else if (t === 'toxic') { const drop = w % 4 === 3; this.add(qx + (this.rnd() - 0.5) * 0.35, qy, qz + (this.rnd() - 0.5) * 0.35, vx * 0.08, drop ? 1.5 : 0.5, vz * 0.08, drop ? LIME : w & 1 ? SLIME : VIOLET, drop ? 0.08 : 0.2, drop ? 0 : 1.3, (drop ? 1 : 0.42) * fade, drop ? 0.7 : 0.8, drop ? -1 : -0.8, 1.2, 1); }
      else if (t === 'echo') { this.add(qx, qy, qz, 0, 0, 0, c[0], 0.46, -0.45, 0.4 * fade, 0.6, 0, 0, 1); this.add(qx, qy, qz, 0, 0, 0, c[1], 0.24, -0.45, 0.45 * fade, 0.6, 0, 0, 1); }
      else if (t === 'sparks') { const a = this.rnd() * PI2, s = 2 + 3 * this.rnd(); this.add(qx, qy - 0.3, qz, vx * 0.35 + Math.cos(a) * s, 1.5 + 3 * this.rnd(), vz * 0.35 + Math.sin(a) * s, w % 3 === 0 ? SPARK : w % 3 === 1 ? HOT : GOLD, 0.055, -0.6, fade, 0.55, 14, 0.6, 1); }
      else if (t === 'rings') { const l2 = Math.hypot(ux, uz) || 1, sx = uz / l2, sz = -ux / l2; for (let q = 0; q < 12; q++) { const a = (q / 12) * PI2, C = Math.cos(a), S = Math.sin(a); this.add(qx + sx * C * 0.34, qy + S * 0.34, qz + sz * C * 0.34, sx * C * 1.3, S * 1.3, sz * C * 1.3, q % 3 ? WHITE : c[0], 0.13, 0.5, 0.6 * fade, 0.75, 0, 0.8, 1); } }
      else if (t === 'aurora') { const k = w % 3, h = w * 0.045; this.hue(0.38 + 0.2 * Math.sin(h * 2) + k * 0.13); this.add(qx + uz * 0.25 * Math.sin(w * 0.21), qy - 0.05 + k * 0.3, qz - ux * 0.25 * Math.sin(w * 0.21), 0, 0.5, 0, this.tmp, 0.24, -0.3, (0.62 - k * 0.14) * fade, 0.62, 0, 0, 1); }
      else if (t === 'dna') { const k = Math.floor(w / 5) * 0.5, m = w % 5, l2 = Math.hypot(ux, uz) || 1, r = m === 0 ? 0.44 : m === 1 ? -0.44 : (m - 3) * 0.2, on = m < 2 || Math.floor(w / 5) % 2 === 0; if (on) { const s = Math.cos(k) * r; this.add(qx + (uz / l2) * s, qy + Math.sin(k) * r, qz - (ux / l2) * s, 0, 0, 0, m === 0 ? c[0] : m === 1 ? c[1] : c[2], m < 2 ? 0.17 : 0.075, -0.4, fade, 0.7, 0, 0, 1); } }
      else if (t === 'fireworks') { this.hue(this.rnd()); const a0 = this.rnd() * PI2; for (let q = 0; q < 14; q++) { const h = 1 - (2 * q + 1) / 14, r = Math.sqrt(1 - h * h), a = a0 + q * 2.4; this.add(qx, qy + 1, qz, vx * 0.3 + Math.cos(a) * r * 4, 1.2 + h * 4, vz * 0.3 + Math.sin(a) * r * 4, q % 4 ? this.tmp : HOT, 0.085, -0.4, fade, 0.7, 5, 2.2, 1); } }
      else { const a = this.rnd() * PI2, r = 0.2 + 0.3 * this.rnd(); this.add(qx - uz * Math.cos(a) * r, qy + Math.sin(a) * r, qz + ux * Math.cos(a) * r, vx * 0.12, 0.6, vz * 0.12, w % 3 === 0 ? WHITE : w % 3 === 1 ? c[1] : GOLD, 0.085, -0.7, fade, 0.6, 2, 1, 1); }
    }
    l[o + 6] = n >= 12 ? 0 : d - (at - gap);
  }
  private tmp = new Float32Array(3);
  private hue(h: number) { for (let k = 0; k < 3; k++) { const q = Math.abs((((h + 1 - k / 3) % 1) + 1) % 1 - 0.5) * 6 - 1; this.tmp[k] = 0.18 + 0.82 * Math.max(0, Math.min(1, q)); } }

  update(dt: number) {
    const p = this.particles, e = this.x; dt = Math.min(dt, 0.1);
    for (let i = 0; i < this.count; ) {
      const o = i * 8, q = i * X, age = (e[q + 3] += dt), life = e[q + 4];
      if (age >= life) { // swap in the last one
        const m = --this.count; if (m !== i) { p.copyWithin(o, m * 8, m * 8 + 8); e.copyWithin(q, m * X, m * X + X); } continue;
      }
      const t = age / life, dr = Math.exp(-e[q + 9] * dt);
      e[q + 1] -= e[q + 8] * dt; e[q] *= dr; e[q + 1] *= dr; e[q + 2] *= dr;
      p[o] += e[q] * dt; p[o + 1] += e[q + 1] * dt; p[o + 2] += e[q + 2] * dt;
      p[o + 3] = e[q + 5] * (1 + e[q + 6] * t); p[o + 7] = e[q + 7] * (t < 0.5 ? 1 : (1 - t) * 2); i++;
    }
  }
}
