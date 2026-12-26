import { TrackBuilder } from '../builder.ts';
import { GUTTER, section } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';
import { openBend, runout, spiral, wide } from './lib/shore.ts';

/** Round and round the tower, every lap tighter, steeper and faster than the one before; then once round the foot of it and into the sea. */
export function lighthouse() {
  const b = new TrackBuilder({ id: 'lighthouse', name: 'Lights Out', blurb: 'One lighthouse, five laps, no brakes. The keeper has asked for a transfer.', theme: 'beach', parTime: 58 });
  let t = b.start({ slope: 14, left: 6, right: 6 }, 220).straight(20, { slope: 13 }).pad(12, 8, -4.5, -1.5).pad(12, 8, 1.5, 4.5);
  t = t.straight(14, { slope: 2 }).gap(9, 3, 'gallery', { slope: 13, shape: wide(7, 1.6) }).straight(20, { slope: 9 }).bumper(10, -3.4, 1, 1.4).bumper(10, 3.4, 1, 1.4);

  // first floor: broad and nearly friendly. The beam sweeps it twice
  t = spiral(section(t, 'keeper'), 90, 34, 33, { ...openBend(1, 57, { wide: 6, inner: 4, rail: 1.3 }), slope: 8 });
  spiral(t, 270, 33, 29, { railL: 0 });
  t.spinner(150, 0.6, 3.2, 1.9).mud(100, 10, 0.8, 4, 12).pad(100, 8, -4.6, -1.8, 20, 26).spinner(40, 0.6, 3.2, -1.9);
  // second floor
  t = spiral(section(t, 'lamp', 'alt'), 360, 29, 23, { ...openBend(1, 52.5, { wide: 5, inner: 3.6 }), slope: 9 });
  t.hammer(112, 0, 0.8, 4, 2.3).hammer(46, 0, 0.8, 4, -2.6, 1);
  // third floor: a gutter leaning right over
  t = spiral(section(t, 'landing', 'metal'), 360, 23, 16.5, { ...openBend(1, 70, { wide: 5, inner: 4 }), slope: 10 });
  t.pad(60, 7, -4, -1, 20, 25);
  // fourth and a bit: the plughole
  t = spiral(section(t, 'plughole', 'glass'), 450, 16.5, 9.5, { R: 2.6, left: 8.2, right: 8.2, railL: 0, railR: 0, bank: 0, slope: 15 });

  // out of the door, and once round the foot of the tower
  t = section(t, 'door', 'metal').straight(14, { ...GUTTER, left: 4.4, right: 4.4, slope: 9 });
  spiral(t, 90, 15, 32, { ...openBend(1, 60, { wide: 5, rail: 1.4 }), slope: 9 });
  t = section(t, 'rocks', 'wood').turn(215, 42, { R: 24, left: 9, right: 7, railL: 1.8, railR: 1.4, bank: 14, slope: 8 }, { blend: 0.02 });
  for (const [s, x] of [[118, -3], [100, 2], [82, -4], [64, 0], [46, -5], [28, 1]]) t.peg(s, x, 0.8, 1.8);

  // overboard
  t = section(t, 'overboard', 'metal').straight(44, { ...wide(5), R: 12, slope: 32 }, 16).straight(14, { slope: -4 });
  t = t.gap(16, 4, 'sea', { slope: 16, style: 'alt', shape: { ...wide(8, 2), R: 20 } }).straight(26, { slope: 10 }).peg(12, -3, 0.7, 1.8).peg(12, 3, 0.7, 1.8).windmill(1, 0, 4, 2.4);
  t = runout(t, 'slip', 5.5, 5);
  return withShortcuts(b.finish(t, 50), [{ ribbon: 'landing', side: -1, s0: 54, s1: 76 }]);
}
