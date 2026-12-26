import { TrackBuilder } from '../builder.ts';
import { BOARD, GUTTER, fork, lap, merge, section, sweep } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';

/** Short: along a desk, round the lamp, down a ruler that flicks everyone onto a rubber and off the end of the desk, then home by the waste-paper basket. */
export function desktop() {
  const b = new TrackBuilder({ id: 'desktop', name: 'Homework Avoidance', blurb: 'Off the end of the desk by way of a ruler and a rubber. The dog may eat you.', theme: 'toybox', parTime: 61 });
  let t = b.start({ slope: 12, left: 6.5, right: 6.5 }, 230, 'wood').straight(6);
  // pencils stood in rows, then the keyboard: keys go down one after the other
  t = section(t, 'pencils', 'wood').straight(40, { ...BOARD, left: 7, right: 7, slope: 14 });
  for (const [d, x] of [[30, -3.6], [30, 3.6], [18, 0], [18, -5.6], [18, 5.6], [6, -3], [6, 3]]) t.peg(d, x, 0.4, 2.4);
  t = section(t, 'keys', 'metal').straight(40, { slope: 15 });
  for (let i = 0; i < 4; i++) for (let k = -1; k <= 1; k++) t.piston(32 - i * 8, k * 4.4 + (i % 2 ? 1.1 : -1.1), 0.75, 1.1, 3.4, k * 1.2 + i * 1.6);
  t = lap(t, 'lamp', -1, 22, 53, { slope: 8, exit: 12, out: 30, lead: 8 });
  const under = b.turtles.at(-2)!; under.mud(84, 14, -4.5, 0.4, 12).pad(50, 9, -1, 3.5, 24, 27);
  // the ruler, hanging over the edge of the desk; the rubber is a trampoline, and it is a long way to the carpet
  t = section(t, 'ruler', 'wood').straight(34, { R: 16, left: 4, right: 4, slope: 31, railL: 0.8, railR: 0.8 }, 16).straight(22, { slope: -14 }, 22);
  t = t.gap(21, 3.6, 'rubber', { slope: 9, style: 'alt', shape: { R: 24, left: 8, right: 8, railL: 1.4, railR: 1.4 } }).straight(28).bounce(20, 14, -8, 8, 13).pad(6, 6, -8, 8, 55, 24);
  t = t.gap(12, 21, 'carpet', { slope: 15, style: 'main', shape: { R: 18, left: 11, right: 11, railL: 2, railR: 2 } }).straight(66).turntable(29, 5, -4.5, 2.4).turntable(13, 5, 4.5, -2.4).straight(16, { R: 4, left: 4, right: 4, slope: 0, railL: 0.6, railR: 0.6 });
  // a mug handle to go round, then the waste-paper basket: tighter and tighter
  t.pad(12, 9, -2, 2, 30, 30).loop(5.5, 8).straight(16, { R: 8, left: 5, right: 5, slope: 11, railL: 1.4, railR: 1.4 }, 5);
  t = sweep(t, 'chair', 110, 36, 53, { slope: 10, lead: 4 }).pad(74, 8, -3.6, -0.6, 22, 28);
  // over the rim and into the bin, among the balls of paper
  t = t.gap(5, 5, 'basket', { slope: 12, style: 'metal' }).straight(26, { ...BOARD, left: 7, right: 7 }).bumper(12, -3.4, 1, 1.2).bumper(6, 2.6, 1, 1.2);
  t.turn(330, 18, { R: 7, left: 6, right: 4, railL: 1, railR: 0.6, bank: 20, slope: 12 }, { blend: 0.08 }).mud(62, 12, -2.5, 4).pad(28, 10, -4, -0.5, 22, 27);
  t = section(t, 'choice').straight(34, { ...BOARD, slope: 13, bank: 3 }).spinner(18, 0, 1.8, 1.6);
  const [r, l] = fork(t, ['art', 'sums']);
  l.straight(56, { slope: 11 }).hammer(34, 0, 0.9, 2.6, 1.9).hammer(14, 0, 0.9, 2.6, 1.9, 1.6);
  r.wiggle(44, -20, { R: 4, slope: 11 }).pad(30, 8, -2, 2, 24, 28);
  t = merge(l, r, 1, 'home').straight(16, { left: 6, right: 6 }).swing(4, 6, 1.9);
  t.straight(30, { slope: 20 }).pad(20, 8, -5, -1, 24, 28).mud(20, 8, 1, 5, 10).straight(38, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'lamp', side: 1, s0: 10, s1: 30 }]);
}
