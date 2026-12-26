import type { Pad } from '../types.ts';
/** How moving gadgets move: pure functions of time, shared by the physics and the drawing. `an` = phase + speed * time unless said otherwise. */
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** Piston: 0 = flush with the floor, 1 = fully up. Spends about a third of the time at each end. */
export const pistonUp = (an: number) => clamp(0.5 + 1.1 * Math.sin(an));
/** Pinball flipper: rests at angle `phase` (0 = along right, + towards forward) and flicks through FLICK radians, |speed| / 2pi times a second. The sign of speed is the direction. */
export const FLICK = 1.1;
export function flipperAngle(phase: number, speed: number, time: number) { const k = Math.sin(Math.abs(speed) * time); return phase + (k > 0 ? Math.sign(speed) * FLICK * k * k * k : 0); }
export function flipperRate(speed: number, time: number) { const a = Math.abs(speed), k = Math.sin(a * time); return k > 0 ? Math.sign(speed) * FLICK * 3 * k * k * Math.cos(a * time) * a : 0; }
const frac = (p: Pad, time: number) => { const f = time / (p.period || 1) + (p.phase || 0); return f - Math.floor(f); };
/** Trapdoor: shut for the first 60 % of each period, then open. */
export const trapOpen = (p: Pad, time: number) => frac(p, time) > 0.6;
