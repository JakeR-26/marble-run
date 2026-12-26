import { TrackBuilder } from '../builder.ts';
import { withShortcuts } from './shortcuts.ts';
import { BOARD, GUTTER, cannonShot, lap, merge, section, sweep } from './parts.ts';
import { bowl, crossing, gusts, hops, mills, on, piano, stairs } from './lib/originals.ts';

/** Outer-edge angles of the open turns, tuned with bot races. */
export const LIP = { sunrise: 50, swirl: 46, drift: 54, thermal: 43, ess: 60, bend: 46 };
/** A shallow open dish: nothing at the sides but air. */
const DISH = { R: 9, left: 3.6, right: 3.6, railL: 0, railR: 0, bank: 0 };

export function sky(lip: Record<keyof typeof LIP, number> = LIP) {
  const b = new TrackBuilder({ id: 'sky', name: 'Cloud Nein', blurb: 'Someone built a road in the sky and forgot the sides. Bring a spare marble.', theme: 'sky', parTime: 126 });
  let t = b.start({ slope: 13 }, 430).straight(14, { slope: 10 });
  t = stairs(t, 'cirrus', 5, { half: 5.5, down: 1.7, tread: 13 }).mud(12, 7, -5.5, 5.5, 8, 26).swing(3, 5.6, 1.9);
  t.straight(20, { ...GUTTER, slope: 7 });
  t = sweep(t, 'sunrise', -100, 38, lip.sunrise, { slope: 6.5, rail: 0.35 }).pad(92, 8, -2.6, 0, 12, 19).mud(68, 9, 0.6, 4.2, 13, 11).pad(28, 8, -2.6, -0.4, 12, 20);
  t = lap(t, 'swirl', 1, 24, lip.swirl, { exit: 11 });
  on(t, 'swirl').mud(16, 9, -4.2, -0.6, 14, 10);
  on(t, 'swirlUnder').pad(114, 9, -2.5, 0.5, 14, 23).piston(70, 0.6, 0.8, 1.1, 1.7).wind(44, 20, 5);
  // the leap: catch the boost pad on the right and you reach the high road, miss it and you drop onto the low road underneath
  t = section(t, 'leap').straight(26, { ...DISH, slope: 10 }).straight(16, { slope: -6 }).pad(20, 8, 0.2, 3.4, 26, 30);
  const low = b.ribbon('low', { ...t.offset(-3, 0, 9, { slope: 6, shape: { ...BOARD, left: 4, right: 4 } }), prog: t.prog - 3 }, 'alt');
  const high = t.gap(15, 2.7, 'high', { slope: 12, shape: { ...DISH, R: 12, left: 4.5, right: 4.5 } });
  high.straight(50, { slope: 10 }).turn(30, 50, { bank: 12 }).straight(24, { bank: 0 });
  low.straight(14).turn(-50, 26, { ...GUTTER, left: 5.2, right: 5.2 }).turn(100, 26).turn(-20, 26);
  high.wind(62, 24, -4); low.slider(70, 0, 0.8, 2, 1.7).pad(34, 8, -2, 1, 14, 22);
  t = merge(high, low, 1, 'gather').straight(14, { slope: 8 });
  t = gusts(t, 'crosswind', { n: 4, push: 4.5, style: 'alt' }).straight(12, { ...BOARD, slope: 7 });
  t = sweep(t, 'drift', -130, 38, lip.drift, { slope: 7 }).mud(112, 9, 0, 4.2, 14, 10).pad(84, 8, -2.8, -0.4, 12, 18).wind(70, 26, -6);
  t = section(t, 'windmill').straight(34, { ...BOARD, slope: 8 }).spinner(16, 0.8, 2.8, -1.6);
  t = mills(t, 'vanes', { n: 3, step: 15, slope: 8 }).swing(3, 6.6, 1.5);
  t = sweep(t, 'thermal', -110, 32, lip.thermal, { slope: 8 }).pad(66, 9, -2.8, 0, 12, 18).piston(26, 0.4, 0.8, 1.1, 1.8);
  // the plank: air on the right, but the road comes back round underneath on the left. Falling off is only bad on one side
  t = section(t, 'plank', 'wood').straight(54, { ...DISH, slope: 8 }, 10).hammer(10, 0, 0.8, 4.2, 1.7);
  t = section(t, 'eddy').straight(10, { ...GUTTER, R: 5, left: 3.5, right: 5.5, railL: 1, railR: 1, bank: -14 }).turn(-180, 21.5, { slope: 8.5 }, { blend: 0.05 }).straight(24).turn(-180, 19, {}, { blend: 0.05 }).pad(150, 9, -0.4, 2.6, 14, 23).piston(112, -0.4, 0.8, 1.1, 1.8).slider(66, 0, 0.8, 1.8, 1.7).pad(34, 9, -0.4, 2.6, 14, 23);
  t = section(t, 'eddyExit', 'alt').straight(56, { R: 14, left: 9, right: 7, railL: 1.6, railR: 1.6, bank: 0, slope: 9 }, 8);
  // round the plug of a small cyclone, then the long glide: out of a cannon and forty metres down to the next cloud
  t = bowl(t, 'cyclone', -630, 13, { style: 'glass', things: 6 }).straight(10);
  t = cannonShot(t, 'glide', { fwd: 28, up: 16, down: 36, half: 11, len: 50, slope: 14 });
  t = piano(t, 'thunder', { rows: 4, keys: 4, r: 0.85, h: 1.2, speed: 2.5, slope: 11 }).straight(6);
  t = sweep(t, 'ess', 90, 30, lip.ess, { slope: 8 }).pad(44, 9, 0, 2.8, 12, 21);
  t = sweep(t, 'bend', -190, 34, lip.bend, { slope: 7 }).pad(118, 9, -2.8, 0, 12, 18).mud(88, 9, 0.6, 4.2, 13, 10).piston(56, -0.8, 0.8, 1.1, 1.8).pad(34, 8, -2.8, 0, 12, 19).straight(16, { ...BOARD, slope: 12 });
  // two clouds that throw you up and one that gets in the way
  t = hops(t, ['puff1', 'puff2', 'puff3'], { half: 6.5, up: 9.5, across: 9, down: 3, len: 26, slope: 8 });
  t = crossing(t, 'geese', { half: 6.5, n: 3, r: 0.8, step: 10, slope: 11, speed: 1.7 }).swing(1, 6.6, 1.7);
  t = section(t, 'end').straight(30, { ...BOARD, slope: 6 }).pad(18, 8, -4, 4, 16, 24).straight(38, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'swirl', side: -1, s0: 28, s1: 41 }, { ribbon: 'plank', side: -1, s0: 12, s1: 24 }]);
}
