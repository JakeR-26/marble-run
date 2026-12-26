import { TrackBuilder } from '../builder.ts';
import { withShortcuts } from './shortcuts.ts';
import { belts, crossing, geysers, on, pinball, tolls } from './lib/originals.ts';
import { BOARD, esses, fork, lap, merge, section, sweep } from './parts.ts';

/** Outer-edge angles of the open turns, tuned with bot races. */
export const LIP = { boulevard: 26, uturn: 69, garage: 63.8, roofs: 38, alley: 60, flyover: 63.1, skyline: 49.5 };
const PIPE = { R: 2, left: 7, right: 7, railL: 0, railR: 0, bank: 0 };

export function neon(lip: Record<keyof typeof LIP, number> = LIP) {
  const b = new TrackBuilder({ id: 'neon', name: 'Turbo Boulevard', blurb: 'Rush hour in a toy city: three loops, no speed limit and a car park you can jump out of.', theme: 'neon', parTime: 122 });
  let t = b.start({ slope: 12 }, 380).straight(14, { slope: 9 });
  t = belts(t, 'bus-lane', { half: 6, swaps: 1, each: 22, slope: 6, fast: 25, slow: 7, style: 'metal' });
  t = sweep(t, 'boulevard', 100, 48, lip.boulevard, { slope: 8, wide: 5 }).pad(112, 9, 0, 2.8, 12, 23).mud(70, 9, -5, -1, 13, 11).pad(44, 8, 0, 2.8, 12, 20);
  // subway: closed tube, tight pack
  t = section(t, 'subway', 'glass').straight(26, { ...PIPE, slope: 10 }, 26).wiggle(70, 24, { slope: 10 }).piston(46, 0, 0.7, 1, 1.9).pad(20, 9, -2, 2, 14, 24).straight(16, { slope: 0 }).pad(14, 14, -4, 4, 30, 28);
  t = section(t, 'loop', 'glass').loop(6.5, 5.2).pad(40, 24, -4, 4, 36, 27);
  t = section(t, 'offramp').straight(16, { R: 2.4, left: 3.2, right: 3.2, slope: 9 }, 10).straight(26, { ...BOARD, left: 4, right: 4 });
  // rush hour: cars crossing
  t = crossing(t, 'rush-hour', { half: 7, n: 4, r: 1.1, step: 12, slope: 8, speed: 1.5 }).straight(6);
  t = sweep(t, 'uturn', 150, 34, lip.uturn, { slope: 8 }).pad(116, 9, 0, 2.8, 12, 23).slider(74, 0, 0.8, 1.9, 1.6).pad(40, 9, 0, 2.8, 12, 22);
  t = section(t, 'junction').straight(36, { ...BOARD, slope: 7, bank: -8 }, 10).turntable(15, 4.2, 0, 3); // the roundabout
  const [l, r] = fork(t, ['pipe', 'roofs'], 5, ['glass', 'alt']);
  l.turn(-36, 26, { ...PIPE, left: 4, right: 2.6, slope: 9 }).straight(18, PIPE).turn(72, 26).straight(18).turn(-36, 26);
  esses(r, 30, 40, lip.roofs, 9);
  l.pad(82, 9, -2, 2, 14, 24).pad(24, 9, -2, 2, 14, 24); r.mud(134, 8, -3.4, 0, 13, 10).pad(74, 8, 0, 2.6, 12, 21).pad(26, 8, -2.4, 0.6, 12, 21);
  t = merge(r, l, 1, 'lights').straight(20, { slope: 8 });
  t.swing(4, 5.2, 1.7);
  t = lap(t, 'garage', -1, 22, lip.garage, { slope: 8.5, exit: 9 });
  on(t, 'garageUnder').pad(100, 9, -0.5, 2.5, 14, 23).piston(66, -0.6, 0.8, 1.1, 1.7).pad(34, 9, -0.5, 2.5, 14, 23);
  t.hammer(20, -4, 1.1, 4.4, 1.6).hammer(20, 5, 1.1, 3.6, -1.6, 0.6);
  // the amusement arcade
  t = pinball(t, 'arcade', { pairs: 3, style: 'glass' }).straight(8, { left: 6, right: 6 });
  t = sweep(t, 'alley', -130, 30, lip.alley, { slope: 7 }).pad(88, 9, -2.8, 0, 12, 21).mud(56, 9, 0.8, 4.2, 13, 10);
  t = section(t, 'works').straight(50, { ...BOARD, slope: 8 }).hammer(36, 0, 0.9, 3.8, 1.8).hammer(14, 0, 0.9, 3.8, -2.1, 1);
  t = geysers(t, 'hydrants', { half: 7, len: 50, up: 7.5, slope: 9, spots: [[3, 3, 2], [12, -3.4, 2.4], [22, 1.5, 2.2], [32, -2, 2.2], [35, 5, 1.8]] });
  t = section(t, 'overpass').straight(16, { ...BOARD, slope: 16, left: 4, right: 4 });
  t = t.gap(5, 4, 'touchdown', { slope: 12 }).straight(36, { slope: 9 });
  t = lap(t, 'flyover', -1, 24, lip.flyover, { exit: 9 });
  on(t, 'flyover').mud(16, 9, 0.6, 4.2, 14, 14);
  on(t, 'flyoverUnder').pad(108, 9, -0.5, 2.5, 14, 23).slider(72, 0, 0.8, 1.8, 1.6).pad(38, 9, -0.5, 2.5, 14, 24);
  t.mud(38, 10, -9.8, -2, 11, 12).pad(38, 8, 2, 7, 18, 26);
  // spaghetti junction: two loops on the trot
  t = section(t, 'slip-road', 'glass').straight(40, { ...PIPE, slope: 17 }, 22).straight(16, { slope: 0 }).pad(14, 13, -4, 4, 34, 30);
  t = section(t, 'spaghetti', 'glass').loop(6, 5).pad(34, 18, -4, 4, 36, 27).straight(14).pad(13, 12, -4, 4, 34, 29);
  t = section(t, 'junction-9', 'glass').loop(6, 5).pad(34, 18, -4, 4, 36, 26).straight(12, { R: 3, left: 4.2, right: 4.2, slope: 8 }, 10).straight(20, { ...BOARD, left: 5, right: 5 }).swing(3, 5, 1.6);
  t = sweep(t, 'skyline', -110, 38, lip.skyline, { slope: 7.5 }).pad(94, 9, -2.8, 0, 12, 21).mud(60, 9, 0.8, 4.2, 13, 10).piston(28, -0.4, 0.8, 1.1, 1.8).pad(12, 8, 0.4, 3, 12, 20);
  t = tolls(t, 'toll-booths');
  t = section(t, 'end').straight(24, { ...BOARD, slope: 7 }).pad(16, 8, -2, 2).straight(40, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 46), [{ ribbon: 'garage', side: 1, s0: 22, s1: 36 }, { ribbon: 'flyover', side: 1, s0: 22, s1: 39 }]);
}
