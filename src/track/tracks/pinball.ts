import type { Turtle } from '../builder.ts';
import { TrackBuilder } from '../builder.ts';
import { BOARD, GUTTER, cannonShot, fork, merge, section } from './parts.ts';
import { comeback } from './lib/t1.ts';
import { withShortcuts } from './shortcuts.ts';

const W = 12.5, TABLE = { R: 90, left: W, right: W, railL: 2.4, railR: 2.4, bank: 0, slope: 17 };
/** The bottom of a table: two flippers that swat upwards, and between them a drain that opens and shuts. The outlanes past the flippers never close. */
function drain(t: Turtle, phase: number) {
  t.flipper(17, -9.4, 5.6, 28, -1.05).flipper(17, 9.4, 5.6, 152, 1.05);
  return t.trap(12, 8, -4, 4, 3.2, phase);
}

/**
 * Three pinball tables stacked under each other, each one running back the other way. The way from one to the next is a big
 * loop that ends underneath the drain it came from, so falling down the drain is quicker than going round.
 */
export function pinball() {
  const b = new TrackBuilder({ id: 'pinball', name: 'Tilt', blurb: 'Three pinball tables and one ball each. Losing it down the drain is allowed.', theme: 'toybox', parTime: 81 });
  let t = b.start({ slope: 11, left: 6, right: 6 }, 300, 'metal');
  // the plunger
  t = cannonShot(section(t, 'plunger', 'metal').straight(14, { slope: 8 }), 'table1', { fwd: 27, up: 10, down: 8, slope: 14, len: 22, half: W, style: 'main' });
  t.straight(76, TABLE, 10);
  t.bumper(68, -1.4, 1.8, 1.4).bumper(60, -5.5, 1.6, 1.4).bumper(60, 5.5, 1.6, 1.4).bumper(51, 1.4, 1.8, 1.4).bumper(43, -8, 1.3, 1.4).bumper(43, 8, 1.3, 1.4).bumper(34, -4, 1.3, 1.4).bumper(34, 4, 1.3, 1.4);
  drain(t, 0);
  t = section(t, 'orbit', 'alt').straight(10, { ...BOARD, left: 7, right: 7, slope: 18 });
  comeback(t, 1, 19, { R: 8, left: 6, right: 5, bank: 16, slope: 12, railL: 0.5 }, { left: 4.8, right: 5.4, bank: -18, slope: 10, railL: 1, railR: 0 }).pad(152, 8, -3, 1, 20, 24).windmill(84, 0.6, 3, 1.5).pad(50, 8, -3.5, 0, 22, 27);
  // second table: turntables and targets that pop up
  t = section(t, 'table2', 'wood').straight(38, { ...TABLE, slope: 28 }, 16).straight(66, { slope: 17 }, 24);
  t.turntable(74, 5.5, -5.8, 1.8).turntable(60, 5.5, 5.8, -1.8).bumper(66, 1.6, 1.4, 1.4);
  for (let k = -3; k <= 3; k++) t.piston(46, k * 3.4, 0.8, 1.5, 2.4, k * 0.9);
  t.bumper(33, -5, 1.4, 1.4).bumper(33, 5, 1.4, 1.4);
  drain(t, 0.4);
  // round through glass, with a push
  t = section(t, 'ramp', 'metal').straight(10, { ...BOARD, left: 7, right: 7, slope: 18 });
  comeback(t, -1, 19, { R: 3, left: 4, right: 4, railL: 0.6, railR: 0.6, slope: 12 }, { R: 2.8, left: 8.79, right: 8.79, railL: 0, railR: 0, slope: 9 }).pad(80, 8, -3, 3, 24, 30);
  // third table: everything at once
  t = section(t, 'table3').straight(38, { ...TABLE, slope: 28 }, 14).straight(72, { slope: 17 }, 24);
  t.bumper(78, -4.5, 1.5, 1.4).bumper(78, 4.5, 1.5, 1.4).flipper(68, -11.5, 5.5, 12, 1.8).flipper(68, 11.5, 5.5, 168, -1.8).bumper(58, 2.2, 2.2, 1.6).spinner(46, -6.2, 2.7, 1.5).spinner(46, 6.2, 2.7, -1.5).bumper(34, -1.6, 1.4, 1.4).bumper(34, -8, 1.3, 1.4).bumper(34, 7.5, 1.3, 1.4);
  drain(t, 0.7);
  t = section(t, 'bonus', 'alt').straight(10, { ...BOARD, left: 7, right: 7, slope: 18 });
  comeback(t, -1, 20, { R: 4.6, left: 6, right: 6, railL: 0.4, railR: 0.4, slope: 13 }, { slope: 10 }).slider(140, 0, 0.9, 2.2, 1.7).slider(100, 0, 0.9, 2.2, 1.7).slider(60, 0, 0.9, 2.2, 1.7, 1.6);
  // multiball: locked in until the next shot, then down past everything at once
  t = section(t, 'lock').straight(37, { ...TABLE, slope: 24 }, 12);
  t = cannonShot(t, 'score', { fwd: 25, up: 13, down: 9, slope: 14, len: 30, half: 10, style: 'metal' }).straight(40, { ...GUTTER, slope: 28, railL: 0.6, railR: 0.6 }, 20).straight(18, { slope: 0 });
  t.pad(14, 11, -3, 3, 34, 31).loop(5.5, 9).straight(16, { R: 8, left: 5, right: 5, slope: 11, railL: 1.4, railR: 1.4 }, 5);
  // two lanes home: one with a belt under it and targets on it, one with nothing at all
  t = section(t, 'match').straight(36, { ...BOARD, slope: 10, bank: -2.5 });
  const [l, q] = fork(t, ['belt', 'free'], 5, ['alt', 'metal']);
  l.straight(64, { slope: 9 }).belt(62, 58, -2.5, 2.5, 30, 14).piston(44, -1.2, 0.7, 1.4, 2.6).piston(30, 1.2, 0.7, 1.4, 2.6, 2).piston(16, -1.2, 0.7, 1.4, 2.6, 4);
  q.wiggle(54, 14, { R: 4, slope: 9 });
  t = merge(l, q, -1, 'home').straight(20).swing(8, 5, 2);
  t = section(t, 'end').straight(30, { ...BOARD, slope: 14 }).straight(38, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), (['table1', 'table2', 'table3'] as const).map((ribbon) => ({ ribbon, side: 1 as const, s0: ribbon === 'table1' ? 84 : ribbon === 'table2' ? 90 : 96, s1: ribbon === 'table1' ? 96 : ribbon === 'table2' ? 102 : 108 })));
}
