import { TrackBuilder } from '../builder.ts';
import { cannonShot, lap, section } from './parts.ts';
import { PIPE, at, bend, board, on, runOut } from './lib/t7.ts';
import { withShortcuts } from './shortcuts.ts';

/** Outer-edge angles of the open turns, tuned with bot races. */
export const LIP = { orbit: 58 };

export function meteor(lip: Record<keyof typeof LIP, number> = LIP) {
  const b = new TrackBuilder({ id: 'meteor', name: 'Meteor Shower', blurb: 'Light drizzle, with a chance of enormous rocks.', theme: 'space', parTime: 52 });
  let t = b.start({ slope: 16, left: 5, right: 5 }, 240).straight(26, { slope: 24 }).straight(10, { slope: 6 });
  t = t.gap(12, 6, 'touchdown', { slope: 16 }).straight(30, { slope: 10, left: 7, right: 7 });
  t = board(t, 'belt', 44, 7, 11).bumper(26, -3.4, 1.2).bumper(26, 3.4, 1.2);
  t = lap(t, 'orbit', 1, 23, lip.orbit, { slope: 9.5, exit: 10, out: 40, lead: 4 });
  { const u = on(t, 'orbitUnder'); u.pad(at(u, 6), 8, -4, 0).hammer(at(u, 44), 0.5, 0.9, 3, 1.7).pad(at(u, 66), 8, -4, 0); t.windmill(at(t, 24), 0, 4, 1.3); }
  t = section(t, 'wormhole', 'glass').straight(20, { ...PIPE, slope: 16 }, 18).wiggle(50, 24, { slope: 13 }).straight(14, { slope: 0 }).pad(14, 14, -4, 4, 30, 30);
  t = section(t, 'loop', 'glass').loop(6.5, 5.2).pad(40, 22, -4, 4, 30, 28);
  t = section(t, 'hatch').straight(14, { R: 2.4, left: 3.2, right: 3.2, slope: 10 }, 10);
  t = bend(t, 'debris', -115, 44, 6, 9, { bank: 26 });
  t.pad(at(t, 38), 9, -5, -1, 24, 32).hammer(at(t, 82), 1.5, 1, 3, -1.8, 1);
  // the shower: a wide slope taken flat out while rocks the size of a car cross it
  t = board(t, 'shower', 226, 11, 14, { ease: 24, railL: 1.8, railR: 1.8 });
  [[24, -3, 1.7], [40, 3.5, 2.2], [54, 0, 1.5], [68, -2, 2.4]].forEach(([d, x, r], i) => t.hammer(at(t, d), x, r, 6.5, i % 2 ? 1.2 : -1.0, i * 2));
  for (const [d, x] of [[84, -6], [96, -1.5], [96, 7.5], [108, 2.5]]) t.piston(at(t, d), x, 1.4, 1.8, 2.2, d + x);
  t.pad(at(t, 112), 9, -10, -4, 30, 34).bounce(at(t, 128.5), 4, -11, 11, 8);
  for (let i = 0; i < 5; i++) t.hammer(at(t, 156 + i * 14), i % 2 ? 4 : -4, [1.5, 2.4, 1.8][i % 3], 5.6, (i % 2 ? 1 : -1) * (1 + i * 0.1), i * 1.7);
  t.pad(at(t, 143), 26, 3, 10, 14, 34).pad(at(t, 196), 9, -10, -3, 30, 34);
  t = cannonShot(t, 'splashdown', { fwd: 28, up: 12, down: 14, len: 48, half: 9 });
  t.pad(at(t, 18), 8, -3, 3, 20, 30).bumper(at(t, 34), -5, 1.1).bumper(at(t, 42), 5, 1.1);
  t = bend(t, 'reentry', 70, 40, 6.5, 9); t.pad(at(t, 30), 9, 1, 5, 24, 32);
  t = board(t, 'crater', 44, 7, 9); t.turntable(at(t, 14), 5, -1.5, 2).bumper(at(t, 15), -4, 1).turntable(at(t, 31), 5, 1.5, -2).bumper(at(t, 32), 4, 1);
  t = runOut(t);
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'orbit', side: -1, s0: 20, s1: 40 }]);
}
