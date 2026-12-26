import { TrackBuilder } from '../builder.ts';
import { esses, fork, lap, merge, section, sweep } from './parts.ts';
import { flat, pipe, trough, volley, vortex } from './lib/t2.ts';
import { withShortcuts } from './shortcuts.ts';

const LIP = 54;
/** Down one flank, round and round into a crater, straight back up out of it by cannon, down the other flank, and one more bang before the line. */
export function eruption() {
  const b = new TrackBuilder({ id: 'eruption', name: 'Bit Warm', blurb: 'The volcano is dormant between twenty past and half past.', theme: 'volcano', parTime: 96 });
  let t = b.start({ slope: 12 }, 330);
  t = sweep(t, 'rim', 100, 40, 56, { slope: 9, wide: 5, lead: 8 }).bounce(84, 5, 0, 4, 6);
  // scree: rocks, with a hot line on the right and sticky ash on the left
  t = section(t, 'scree').straight(56, flat(7, 15), 12);
  for (let i = 0; i < 3; i++) for (const x of i % 2 ? [-5.2, -1.4, 2.4] : [-3.4, 0.6, 4.6]) t.peg(40 - i * 11, x, 0.38, 1.4);
  t.mud(10, 9, -7, -1).pad(10, 9, 3.4, 6.6, 22, 28);
  // geysers
  t = section(t, 'geysers').straight(72, flat(7, 13));
  for (const [back, x] of [[62, -7], [62, 2.4], [48, -2.3], [34, -7], [34, 2.4], [18, -2.3]] as const) t.bounce(back, 5, x, x + 4.6, 9);
  t = section(t, 'gully', 'alt').wiggle(60, 34, trough(6, 7, 11), 1).slider(24, 0, 1, 3, 1.8);
  t = section(t, 'lavaTube', 'glass').straight(24, { ...pipe(2.8), slope: 16 }).turn(90, 26, { slope: 12 }).pad(30, 8, -3, 3, 20, 28).straight(12, { slope: 6 });
  // the crater: all the way round the wall, then in
  t = vortex(t, 'crater', 270, 40, 30, { R: 13, left: 8, right: 4.5, railL: 1.4, railR: 0.8, bank: 16, slope: 4.4 }, 'alt').pad(160, 9, -3, 1, 18, 24).hammer(60, -2, 1.1, 3.6, 1.7).pad(30, 9, -7.5, -4, 22, 27);
  t = section(t, 'inner', 'alt').straight(17, { bank: 0, railR: 1.2 }).pad(14, 8, 0, 4, 18, 24);
  t = vortex(t, 'pit', 180, 25, 18, { left: 8, right: 6, bank: 16, slope: 6.5 }, 'alt').slider(34, -2, 1, 2.6, 1.9);
  t = section(t, 'throat').straight(12, flat(6, 8));
  t = volley(t, 'ashfall', { fwd: 25, up: 40, down: 22, slope: 15, half: 13, len: 50, style: 'main' });
  // down the far side
  t = section(t, 'dive').straight(56, { R: 5, left: 4.6, right: 4.6, railL: 0.3, railR: 0.3, slope: 27 }, 16).straight(20, { slope: 0, R: 3, left: 4, right: 4 });
  t = section(t, 'ring', 'glass').loop(5.6, 5).straight(10, { slope: 6 });
  t = section(t, 'saddle').straight(8, flat(5, 9)).turn(56, 36, { bank: 12, railL: 2 }).turn(-13, 50, { bank: 2, railR: 2 }).straight(8, { bank: 0, railL: 1.3, railR: 1.3 });
  const [l, r] = fork(t, ['crust', 'seam'], 5, ['wood', 'metal']);
  esses(l, -34, 36, 38, 10); l.trap(74, 6, -3.3, -0.3, 2.8).trap(50, 6, 0.3, 3.3, 2.8, 0.5);
  r.turn(46, 26, { ...pipe(2.6), slope: 9 }).straight(20).turn(-92, 26).straight(20).pad(14, 8, -3, 3, 22, 28).turn(46, 26);
  t = merge(l, r, -1, 'join').straight(20, { slope: 10 }).windmill(6, 0, 4, 1.6);
  // the lower cone: a whole lap round, or straight over the side of it
  t = lap(t, 'cone', 1, 24, LIP, { slope: 9, exit: 11, out: 36, lead: 4 });
  const under = b.turtles.at(-2)!; under.pad(116, 8, -5, -1, 18, 25).piston(80, 0, 1, 1.4, 2.1).piston(72, -3.4, 1, 1.4, 2.1, 2).windmill(38, -1, 3.2, 1.5); t.mud(34, 12, 1, 7).pad(34, 9, -6, -2, 22, 28);
  // one more bang
  t = section(t, 'vent').straight(26, flat(6, 13)).hammer(16, 0, 1.2, 4.4, 2);
  t = volley(t, 'bombs', { fwd: 30, up: 16, down: 18, slope: 13, half: 11, len: 70, style: 'main' }).pad(66, 7, -9, -5, 18, 26).pad(66, 7, 5, 9, 18, 26);
  for (const [back, x] of [[44, -4], [44, 4.6], [32, 0.8], [20, -6], [20, 5.4]] as const) t.bumper(back, x, 1.1, 1.4);
  t = section(t, 'end').straight(34, flat(8, 8)).straight(40, { slope: 0 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'cone', side: -1, s0: 20, s1: 32 }]);
}
