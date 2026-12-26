import { TrackBuilder } from '../builder.ts';
import { fork, lap, merge } from './parts.ts';
import { RIVER, at, on, river, rocks, runOut } from './lib/t7.ts';
import { withShortcuts } from './shortcuts.ts';

/** Outer-edge angles of the open turns, tuned with bot races. */
export const LIP = { oxbow: 45 };

export function rapids(lip: Record<keyof typeof LIP, number> = LIP) {
  const b = new TrackBuilder({ id: 'rapids', name: 'White Water', blurb: 'The river knows the quickest way down. It did not ask if you could swim.', theme: 'jungle', parTime: 102 });
  let t = b.start({ slope: 13 }, 350, 'alt').straight(16, { ...RIVER, slope: 9 });
  t = river(t, 'spring').wiggle(116, 32, { ...RIVER, slope: 11 }, 2);
  rocks(t, [[24, -4, 1.1], [42, 4.6, 1.2], [58, -4.5, 1.2], [76, 4, 1], [96, -5, 1.2]]);
  t = river(t, 'narrows').straight(20, { R: 4, left: 5, right: 5, slope: 16 }).bumps(52, 9, 3, { slope: 11 });
  t.pad(at(t, 12), 8, -2, 2, 22, 28);
  // currents: a quick one and an eddy side by side, and they swap banks
  t = river(t, 'currents').straight(112, { ...RIVER, slope: 9 }, 18);
  t.belt(at(t, 18), 26, -9, -2, 27).belt(at(t, 18), 26, 2, 9, 7, 7).belt(at(t, 52), 24, 2, 9, 28).belt(at(t, 52), 24, -9, -2, 7, 8).belt(at(t, 84), 22, -4, 4, 28).belt(at(t, 84), 22, 4.5, 9.5, -3, 8).belt(at(t, 84), 22, -9.5, -4.5, -3, 8);
  rocks(t, [[48, 0, 1.2], [80, 1, 1.1]]);
  t.straight(12, { slope: 24 });
  t = t.gap(9, 9, 'plunge', { slope: 9, style: 'alt', shape: { ...RIVER, R: 13, left: 10, right: 10, railL: 1.4, railR: 1.4 } }).straight(46, { slope: 6 });
  t.turntable(at(t, 30), 7, 0, 2.6);
  t = river(t, 'elbow').turn(90, 38, { ...RIVER, bank: 12, railL: 1.4, slope: 6 }, { blend: 0.3 }).straight(10, { bank: 0, slope: 3 }); rocks(t, [[34, -4.5, 1], [52, 4, 1]]).belt(at(t, 72), 20, -9, 9, 18, 9);
  t = lap(t, 'oxbow', 1, 26, lip.oxbow, { slope: 8.5, exit: 9, out: 44, lead: 8, style: 'alt' });
  { const u = on(t, 'oxbowUnder'), o = on(t, 'oxbow'); o.peg(at(o, 54), 0.5, 0.8, 1.6).belt(at(o, 40), 12, 0, 3, 24); rocks(u, [[66, -2.4, 0.8]]).belt(at(u, 34), 20, -4, 0, 25).slider(at(u, 96), 0, 1, 3, 1.6); rocks(t, [[18, 0, 0.9]]).straight(12, { R: 60, left: 6, right: 6, slope: 9 }); }
  // round the island: white water to the left, slack water to the right
  const [l, r] = fork(t, ['white', 'slack'], 6, ['alt', 'main']);
  l.turn(-38, 34, { R: 6, left: 5, right: 5, railL: 0.4, railR: 0.4, slope: 9 }).straight(18).turn(76, 34).straight(18).turn(-38, 34, { left: 4, right: 4 });
  r.turn(38, 34, { R: 8, left: 6, right: 6, railL: 1, railR: 1, slope: 9 }).straight(18).turn(-76, 34).straight(18).turn(38, 34, { left: 4, right: 4 });
  l.straight(10);
  rocks(l, [[40, -2.8, 0.9], [74, 2.6, 0.8], [104, -2.6, 0.8]]).bounce(at(l, 58), 4, -5, 5, 7).pad(at(l, 88), 8, -2, 2, 24, 30).bounce(at(l, 126), 4, -5, 5, 7);
  r.belt(at(r, 34), 20, -3, 1, 22).slider(at(r, 80), 0, 1, 2.6, 1.6).belt(at(r, 100), 20, -1, 3, 22);
  t = merge(l, r, -1, 'jam', 6).straight(14, { ...RIVER, R: 40, left: 8, right: 8, railL: 1.2, railR: 1.2, slope: 12 }).straight(66);
  // log jam
  for (let i = 0; i < 4; i++) t.slider(at(t, 20 + i * 15), i % 2 ? 3.5 : -3.5, 1.3, 3.4, i % 2 ? 1.4 : -1.2, i * 1.7);
  // the big falls
  t = river(t, 'brink').turn(90, 34, { ...RIVER, bank: 12, railL: 1.4, slope: 8 }, { blend: 0.3 }).straight(12, { bank: 0, slope: 7 }); rocks(t, [[30, -2.5, 1.1]]).belt(at(t, 44), 20, 1, 9, 24);
  t = river(t, 'falls').straight(42, { slope: 56, R: 12 }, 42).straight(54).straight(18, { slope: 14 }, 18);
  t = t.gap(16, 9, 'basin', { slope: 16, style: 'alt', shape: { ...RIVER, R: 13, left: 11, right: 11, railL: 2, railR: 2 } }).straight(56, { slope: 5 });
  t = river(t, 'gorge').wiggle(160, 28, { R: 7, left: 8.5, right: 8.5, railL: 0.1, railR: 0.1, slope: 8 }, 2, 0);
  t.bounce(at(t, 58), 4, -9, 9, 7).pad(at(t, 84), 8, -3, 3, 22, 30).hammer(at(t, 110), 0, 1, 4, -1.8, 1).pad(at(t, 140), 8, -4, 4, 22, 28);
  t = river(t, 'whirlpool').straight(10, { R: 9, left: 7, right: 7, slope: 8 }).turn(400, 15, { left: 9, right: 6, bank: 12, slope: 9 }, { blend: 0.07 });
  t.belt(at(t, 30), 24, -8, -2, 26).belt(at(t, 90), 24, -1, 5, 26); rocks(t, [[70, -1, 0.9]]);
  t = river(t, 'delta').straight(90, { ...RIVER, R: 40, left: 9, right: 9, railL: 1.2, railR: 1.2, slope: 8 });
  t.belt(at(t, 16), 24, -9, -3.5, 8, 8).belt(at(t, 16), 24, 3.5, 9, 26).belt(at(t, 50), 24, -9, -3.5, 27).belt(at(t, 50), 24, 3.5, 9, 8, 8);
  rocks(t, [[14, 0, 1.1], [45, -5, 1], [45, 1.5, 1], [79, -3, 1.1], [79, 4, 1.1]]);
  t = runOut(t, 7);
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'oxbow', side: -1, s0: 16, s1: 36 }]);
}
