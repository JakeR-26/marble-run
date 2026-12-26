import { TrackBuilder } from '../builder.ts';
import { GUTTER, fork, merge, section, sweep } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';
import { runout, stairs, wide } from './lib/shore.ts';
import { portcullis, resetWalls } from './lib/keep.ts';

/** Three flights of stairs: one to learn on, one winding down a well with nothing in the middle, and one far too grand for a dungeon. */
export function dungeon() {
  resetWalls();
  const b = new TrackBuilder({ id: 'dungeon', name: 'Downstairs', blurb: 'Fifty-five steps, one light bulb, and it has gone.', theme: 'castle', parTime: 95 });
  let t = b.start({ slope: 12, left: 6, right: 6 }, 330).straight(18, { slope: 8 });

  // cellar steps
  t = stairs(t, 'cellar', 9, { tread: 9.5, rise: 1.2, slope: 7, shape: { left: 6.5, right: 6.5, railL: 2, railR: 2 }, styles: ['main', 'metal'],
    each: (s, i) => { if (i % 3 === 0) s.peg(3, -3.6, 0.5, 1.8).peg(3, 3.6, 0.5, 1.8); if (i === 5 || i === 8) s.hammer(3, 0, 1, 5, 2, i); } });
  t = sweep(t, 'corner', -100, 40, 54, { slope: 8 }).pad(66, 7, 1.2, 3.6, 20, 25).hammer(26, 0, 0.8, 3.4, 1.7);

  // the corridor of poor maintenance
  t = section(t, 'corridor', 'wood').straight(16, { ...wide(5.5, 1.8), slope: 8 }).straight(76, { slope: 11 });
  for (let i = 0; i < 4; i++) t.trap(69 - i * 18, 5.5, i % 2 ? 0.8 : -5.5, i % 2 ? 5.5 : -0.8, 2.6, i * 0.3);
  for (let i = 0; i < 3; i++) t.hammer(58 - i * 18, 0, 1, 4.6, 1.8 + i * 0.25, i);
  // the drain
  t = section(t, 'drain', 'glass').straight(16, { R: 2.7, left: 8.5, right: 8.5, railL: 0, railR: 0, slope: 14 }).turn(-70, 24).turn(80, 24).straight(12, { slope: 4 });
  t.piston(50, 0, 0.8, 1, 2.4).pad(8, 7, -3, 3, 24, 26);
  // cells: through the gates or round the back
  t = section(t, 'cells').straight(26, { ...wide(5), slope: 8 }).swing(12, 5, 1.7, 1);
  const [l, r] = fork(t, ['locks', 'tunnel'], 5, ['main', 'glass']);
  l.turn(-36, 28, { R: 12, left: 3, right: 3, railL: 0.8, railR: 0.8, slope: 9 }).straight(17).swing(7, 3, 1.9).turn(72, 28).straight(17).swing(7, 3, 1.9, 2.5).turn(-36, 28);
  r.straight(8, { R: 2.6, left: 3.6, right: 3.6, railL: 1, railR: 1 }).turn(42, 26, { R: 2.4, left: 5.5, right: 5.5, railL: 0, railR: 0, slope: 9 }).straight(4).turn(-84, 26).pad(16, 8, -3, 3, 20, 24).straight(4).turn(42, 26);
  t = merge(l, r, -1, 'guardroom').straight(20, { slope: 9 });

  // the well: thirty-four steps winding down it, and half the banister
  t = section(t, 'wellhead', 'wood').straight(20, { ...wide(5, 2.4), slope: 6 });
  t = stairs(t, 'well', 34, { tread: 7.2, rise: 1.25, slope: 10, turnAt: (i) => (i > 31 ? 38 : 22), shape: { R: 30, left: 4.4, right: 4.2, railL: 3, railR: 1, bank: 9 }, shapeAt: (i) => (i % 11 > 3 && i % 11 < 7 ? { railR: 0 } : {}), styles: ['main', 'wood'],
    each: (s, i) => { if (i % 8 === 5) s.hammer(3.5, 0, 0.9, 3.8, 1.9, i); if (i % 8 === 2 && i > 2) s.trap(5.5, 4, i === 10 ? -4.4 : -1.4, i === 10 ? -1.4 : 3.2, 2.8, i * 0.13); } });
  t = section(t, 'cistern', 'metal').straight(40, { R: 20, left: 11, right: 11, railL: 1.8, railR: 1.8, bank: 0, slope: 9 }).turntable(10, 6, 0, 5);
  t = section(t, 'sluice', 'metal').straight(30, { ...GUTTER, left: 4.4, right: 4.4, slope: 22 }, 14).straight(12, { slope: 4 });
  t = sweep(t, 'crypt', 110, 38, 65, { slope: 8 }).mud(50, 8, 0.6, 3, 13).pad(72, 7, -3.8, -1.2, 18, 24).hammer(24, 0, 0.8, 3.8, 2);

  // the grand staircase
  t = portcullis(section(t, 'hall', 'main').straight(30, { ...wide(7, 2), slope: 8 }), 7, 1.7, 0, 8, 16, 2.8);
  t = stairs(t, 'grand', 12, { tread: 10.5, rise: 1.6, slope: 12, shape: { left: 9, right: 9, railL: 2.4, railR: 2.4 }, styles: ['alt', 'main'],
    each: (s, i) => { if (i === 1) s.peg(4, -4.5, 0.8, 2).peg(4, 4.5, 0.8, 2); if (i % 4 === 2) s.hammer(4, i % 8 === 2 ? -3 : 3, 1.3, 5, 1.8, i); if (i % 4 === 0) s.piston(4, -5.5, 1.1, 0.8, 2.2, i).piston(4, 0, 1.1, 0.8, 2.2, i + 2).piston(4, 5.5, 1.1, 0.8, 2.2, i + 4); if (i % 4 === 3) s.peg(4, i % 8 === 3 ? -4 : 4, 0.8, 2); } });
  t = runout(t, 'bottom', 6, 8);
  return withShortcuts(b.finish(t, 50), [{ ribbon: 'well5', side: 1, s0: 0, s1: 7 }]);
}
