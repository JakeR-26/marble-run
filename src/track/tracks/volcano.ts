import { TrackBuilder } from '../builder.ts';
import { BOARD, GUTTER, esses, fork, lap, merge, section, sweep } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';
import { on, crossing, geysers, hammers, river, trapBridge, twoWays } from './lib/originals.ts';

/** Outer-edge angles of the open turns, tuned with bot races. */
export const LIP = { cone: 52.1, flank: 58.3, ledge: 39.7, shoulder: 41, coil: 69.8, last: 53.9 };

export function volcano(lip: Record<keyof typeof LIP, number> = LIP) {
  const b = new TrackBuilder({ id: 'volcano', name: 'Mount Oops', blurb: 'Down the outside of a live volcano. The guard rail budget went on lava.', theme: 'volcano', parTime: 112 });
  let t = b.start({ slope: 13 }, 420).straight(24, { slope: 12 });
  t = crossing(t, 'boulders', { half: 6, n: 3, r: 1.2, slope: 10 });
  t.straight(26, { ...GUTTER, slope: 11 });
  // round the crater and a bit more: go over the edge early in the first lap and you land on the apron below, lined up with the vent
  t = lap(t, 'cone', 1, 24, lip.cone, { exit: 11, out: 48, lead: 12 });
  on(t, 'cone').mud(24, 11, -4.2, -0.6, 14, 14);
  on(t, 'coneUnder').pad(116, 9, -2.5, 0.5, 14, 23).pad(90, 9, -2.5, 0.5, 14, 23).piston(62, 0.6, 0.8, 1.1, 1.7).pad(30, 9, -2.5, 0.5, 14, 23);
  t.windmill(12, 0, 4.4, 1.3);
  t = section(t, 'vent').straight(44, { ...GUTTER, slope: 33 }, 18).straight(12, { ...BOARD, slope: 22, left: 4, right: 4 });
  t = t.gap(5, 5, 'landing', { slope: 14 }).straight(36, { slope: 9 }).swing(3, 5, 1.5);
  // the bridge the lava has been at, with last year's flow underneath
  t = trapBridge(t, ['bridge', 'flow'], { half: 5, len: 60, rows: 5, style: 'wood', down: 7 });
  t = sweep(t, 'flank', 120, 55, lip.flank, { slope: 8 }).pad(118, 9, 0, 2.8, 12, 25).pad(62, 9, 0, 2.8, 12, 25);
  // ash field: slow and lumpy
  t = section(t, 'ash').straight(20, { ...BOARD, slope: 7 }).straight(34, { slope: 12.5 });
  for (let i = 0; i < 4; i++) for (const x of i % 2 ? [-2, 2] : [-3.6, 0, 3.6]) t.peg(31 - i * 8, x, 0.4, 1.3);
  t.straight(22, { bank: -5 }, 10).spinner(12, 0.4, 2.8, 1.5);
  const [l, r] = fork(t, ['ledge', 'tube'], 5, ['alt', 'metal']);
  esses(l, -34, 34, lip.ledge, 11); // the short way: a skinny ledge with nothing beside it
  r.turn(44, 26, { R: 2.4, left: 5, right: 5, railL: 0, railR: 0 }).straight(20).turn(-88, 26).straight(20).pad(14, 8, -2, 2, 22, 26).turn(44, 26);
  t = merge(l, r, -1, 'saddle').straight(12);
  t = geysers(t, 'geysers', { slope: 8 }).straight(8);
  t = sweep(t, 'shoulder', 110, 50, lip.shoulder, { slope: 9 }).mud(106, 10, -4, 0, 12, 12).pad(46, 9, 0, 2.8, 12, 20);
  t = river(t, 'river', 84, { slope: 7, style: 'glass' });
  t = section(t, 'chute').straight(26, { ...GUTTER, slope: 11 }).pad(12, 8, -2, 2, 20, 24);
  // the spire: a tight coil that points you out along the way you came in
  t = section(t, 'spire').straight(14, { slope: 9 }).turn(385, 22, { R: 5, left: 6, right: 3.5, bank: 15, railR: 1 }, { blend: 0.05 }).pad(128, 9, -3, 0, 14, 23).hammer(92, 0.5, 0.9, 3, 1.6).pad(54, 9, -3, 0, 14, 23).piston(22, 0.4, 0.8, 1.1, 1.8);
  t = lap(t, 'coil', 1, 22, lip.coil, { slope: 8.5, exit: 8, out: 70, lead: 2 });
  on(t, 'coilUnder').pad(96, 9, -2.5, 0.5, 14, 23).piston(58, 0.6, 0.8, 1.1, 1.7).pad(26, 9, -2.5, 0.5, 14, 24);
  t.bumper(44, -4.5).bumper(44, 4.5).turntable(26, 5, -4, 2.4).mud(20, 12, 3, 9.8, 10, 12);
  t = hammers(t, 'forge', { n: 4, slope: 8 }).swing(2, 5.6, 1.5);
  t = sweep(t, 'last', 90, 34, lip.last).pad(46, 9, 0, 2.8, 12, 22);
  // two ways off the mountain: quick with a hole in it, or slow and solid
  t = twoWays(section(t, 'fork').straight(18, { ...BOARD, left: 6.6, right: 6.6, slope: 7 }).slider(3, 0, 1.2, 3.6, 1.5), ['crack', 'track', 'foot'], 92, 14, { x: -15, down: 7.5, shape: { left: 3.8, right: 3.8, railL: 0.6, railR: 0.6 }, after: (l) => l.trap(34, 8, -3.8, 0.4, 2.6).trap(20, 8, -0.4, 3.8, 2.6, 0.5) }, { x: 17, down: 6, shape: { left: 3.8, right: 3.8, railL: 0.6, railR: 0.6 }, fn: (r) => r.slider(16, 0, 0.7, 1.6, 1.8), after: (r) => r.pad(30, 9, -2, 2, 18, 27) });
  t = section(t, 'end').straight(30, { ...BOARD, slope: 6 }).straight(38, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'cone', side: -1, s0: 23, s1: 41 }, { ribbon: 'coil', side: -1, s0: 17, s1: 24 }]);
}
