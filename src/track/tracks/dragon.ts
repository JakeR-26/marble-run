import type { Turtle } from '../builder.ts';
import { TrackBuilder } from '../builder.ts';
import { fork, section, sweep } from './parts.ts';
import { between, flat, funnel, join, mortar, pipe, posts, stairs } from './lib/t6.ts';
import { withShortcuts } from './shortcuts.ts';

/**
 * Down through a castle, catapulted on to a dragon, and then all of it: hips to head along the top of its back (spine, wings as two
 * lanes, neck, jaws), down its throat, back through the ribs and the guts underneath, and out of the tail. Seen from above it is a dragon.
 */
export function dragon() {
  const b = new TrackBuilder({ id: 'dragon', name: 'Here Be Dragons', blurb: 'In at the sharp end, out at the other. Nobody has asked the dragon.', theme: 'castle', parTime: 196 });
  // ---- the castle
  let t = b.start(flat(6, 14), 590);
  t = section(t, 'drawbridge').straight(66, flat(6, 11));
  for (let i = 0; i < 4; i++) t.trap(50 - i * 12, 7, i % 2 ? 1 : -6, i % 2 ? 6 : -1, 3, 0.3 + i * 0.3);
  t.swing(3, 6, 1.7);
  t = sweep(t, 'barbican', 90, 34, 58, { slope: 10 }).bounce(48, 5, -3, 2, 6);
  t = section(t, 'battlements').straight(14, flat(6.5, 9, 1.6));
  for (let i = 0; i < 5; i++) { t.straight(8, { railL: 0, railR: 0 }, 1).straight(8, { railL: 1.8, railR: 1.8 }, 1).peg(8, i % 2 ? 2.4 : -2.4, 0.5, 1.8).peg(1, i % 2 ? -3.4 : 3.4, 0.5, 1.8); }
  t = funnel(section(t, 'keep').straight(12, pipe(6, 7, 9)), 1, 17, 13, 2.25, { slope: 11, R: 5.5, wall: 8, inner: 4, bank: 18 }).hammer(150, 0, 1.1, 3.6, 1.8).bounce(80, 5, -3, 3, 7);
  t = section(t, 'landing').straight(16, flat(6, 6));
  t = stairs(t, 'step', 7, 9, 1.5, flat(6, 6, 1.8), { gap: 0.8, each: (s, i) => { if (i % 2) s.hammer(4, 0, 1.2, 4.2, 1.7, i); } });
  t = section(t, 'yard').straight(16, flat(7, 8)).turn(90, 34, { bank: 10 }).belt(60, 55, -7, -1, 24, 10).mud(40, 24, 1, 7, 8, 9).straight(16, { bank: 0 });
  t = mortar(t, 'hips', { fwd: 27, up: 15, down: 14, len: 40, half: 9, before: 5 }).turntable(14, 5, -3.5, 5).bounce(14, 6, 2, 8, 8);
  // ---- along its back
  t = section(t, 'rump').turn(90, 34, { ...flat(8, 8, 1.6), bank: 12 }).bounce(30, 6, -6, 0, 7);
  t = section(t, 'spine').straight(16, flat(7, 9, 1.2)).bumps(136, 9.5, 4, flat(6, 11, 1.2));
  posts(t, 136, 5, 8, 0.9, (f) => 3 + 4 * Math.sin(f * 3)); for (let i = 1; i < 6; i++) t.peg(122 - i * 22, i % 2 ? 4.4 : -4.4, 0.4, 1.8);
  t = section(t, 'shoulders').straight(28, flat(7, 10)).swing(13, 7, 1.7);
  const wings = fork(t, ['left-wing', 'right-wing'], 7, ['wood', 'alt']), wing = (w: Turtle, k: 1 | -1, open: number) => {
    const out = k > 0 ? 'railL' : 'railR', inn = k > 0 ? 'railR' : 'railL', sh = pipe(6.5, 5, 7, 1);
    const L = open < 1;
    w.turn(k * 112, 27, { ...sh, bank: k * 16 }).straight(56, { bank: 0, [out]: open, slope: 8 });
    if (L) w.pad(50, 8, -2.5, 2.5, 22, 27).wind(30, 26, -5); else w.piston(44, -2.4, 0.8, 1.4, 1.6).piston(34, 2.4, 0.8, 1.4, 1.6, 2).piston(24, -2.4, 0.8, 1.4, 1.6, 4);
    w.turn(k * -42, 40, { bank: k * -8 }).straight(34, { bank: 0, slope: 9 });
    if (L) w.wind(30, 26, 5); else w.hammer(18, 0, 1.1, 3.4, 1.8);
    w.turn(k * -158, 20, { bank: k * -24, left: 6, right: 6, slope: 8, [out]: 0.4, [inn]: 0.4 }).straight(12, { bank: 0, left: 5, right: 5 });
    w.turntable(58, 4, 0, k * 6); if (L) w.pad(10, 7, -2.5, 2.5, 22, 25); else w.mud(10, 8, -5, 0, 10);
    for (let i = 0; i < 2; i++) { w.turn(k * 62, 24, { bank: k * 10, slope: 7 }).turn(k * -62, 24, { bank: k * -10 }); if (L) w.pad(8, 7, -2.5, 2.5, 20, 24); else w.turntable(8, 3.4, 0, i ? 6 : -6); }
    w.bounce(26, 5, -3, 3, 7);
    return w.turn(k * 88, 24, { bank: k * 14, slope: 7, [out]: 1, [inn]: 1 }).straight(6, { bank: 0 });
  };
  wing(wings[0], -1, 0); wing(wings[1], 1, 1.2);
  t = join(wings, between(wings[0], wings[1], 0, 34, 4.2, 7), 'withers', 7, 'alt').straight(20, flat(7, 9));
  t = section(t, 'neck').wiggle(74, 40, pipe(6, 6, 10, 0.6), 1, 14).turn(110, 30, { bank: 18 }).hammer(50, 0, 1.1, 3.6, 1.8).bounce(136, 5, -3, 3, 7).wind(105, 30, 5).straight(14, { bank: 0 });
  t = section(t, 'brow').straight(20, flat(10, 11, 1.6)).straight(34).bumper(22, -5.8, 1.3, 1.8).bumper(22, 5.8, 1.3, 1.8);
  t.straight(24, flat(7, 14, 1.6)); posts(t, 44, 6, 11.2, 0.7, (f) => 3 + 2 * f); t.swing(3, 7, 1.5);
  // ---- inside
  t = section(t, 'throat', 'metal').straight(16, { R: 4, left: 7, right: 7, slope: 24, railL: 0, railR: 0 }).straight(20, { R: 3.4, left: 10.7, right: 10.7, slope: 34 }).turn(430, 22, { slope: 17 }).piston(100, 0, 1, 1.6, 2.4).piston(40, 0, 1, 1.6, 2.4).straight(24, { slope: 12 }).straight(14, { R: 4, left: 7, right: 7, slope: 8 });
  t = section(t, 'stomach', 'main').straight(20, flat(12, 6, 2.4)).straight(60).mud(52, 48, -12, -0.5, 10, 12).mud(16, 14, -0.5, 12, 14, 12).bounce(50, 8, 0, 6, 8).bounce(34, 8, 5, 11, 9).bounce(18, 8, -2, 4, 8);
  t = section(t, 'ribs').straight(96, flat(9, 10, 2));
  for (let i = 0; i < 4; i++) for (const k of [-1, 1]) t.piston(88 - i * 24, k * 6.4, 1.1, 2.6, 2, i * 0.8).piston(76 - i * 24, k * 3.2, 0.7, 1.4, 1.5, i * 0.8 + 1.6);
  t = section(t, 'guts').straight(14, pipe(5, 6.4, 8));
  for (let i = 0; i < 3; i++) t.turn(i % 2 ? -180 : 180, 19, { bank: i % 2 ? -22 : 22, slope: 7 }).straight(44, { bank: 0, slope: 9 }).slider(24, 0, 0.7, 2.8, 1.8, i).pad(8, 7, -2.5, 2.5, 20, 22).bounce(63, 3, -3, 3, 6);
  // ---- and out
  t = section(t, 'tail', 'alt').turn(-180, 24, { R: 3.2, left: 10.1, right: 10.1, slope: 9 }).straight(50, { slope: 20 }).straight(16, { slope: 8 });
  t = section(t, 'scales').straight(80, flat(8, 10)); t.bumper(60, 3.6, 1).bumper(42, -3.6, 1).bumper(22, 3, 1); t.bounce(48, 6, -8, -1, 8).bounce(30, 6, 1, 8, 8);
  // the tail curls outwards: over the edge of one ring is the next one
  t = funnel(section(t, 'curl').straight(20, pipe(6, 6, 9)).pad(18, 7, -4, 4, 14, 22).turn(70, 24, { R: 7, left: 8, right: 4, railR: 1, bank: 20, slope: 7.5 }, { blend: 0.1 }), 1, 23, 52, 1.45, { slope: 7.5, R: 7, wall: 5.4, inner: 4, bank: 14, innerRail: 1 });
  for (const back of [270, 180, 80]) t.pad(back, 9, -3, 2.5, 22, 24); t.bounce(345, 5, -2, 2, 5).hammer(240, 0, 1.1, 3.4, 1.9).bounce(140, 5, -2, 3, 7).hammer(40, 0, 1.1, 3.4, 1.7);
  t = mortar(section(t, 'tip').straight(20, flat(6, 6)), 'flick', { fwd: 25, up: 13, down: 12, before: 5 }).bounce(20, 6, -9, -1, 8).turntable(14, 4, 4, 5);
  t = section(t, 'end').straight(50, flat(8, 11)).flipper(28, -7.4, 5.2, 25, 5).flipper(18, 7.4, 5.2, 155, -5).straight(56, { slope: -1 });
  return withShortcuts(b.finish(t, 46), [{ ribbon: 'curl', side: -1, s0: 20, s1: 125 }]);
}
