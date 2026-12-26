import { TrackBuilder } from '../builder.ts';
/** Exercise of every builder feature. Not shipped. */
export function demo() {
  const b = new TrackBuilder({ id: 'demo', name: 'Demo', blurb: '', theme: 'toybox', parTime: 40 });
  let t = b.start().straight(30, { slope: 14 });
  t.straight(20, { R: 4, left: 4, right: 4, railL: 0, railR: 0, slope: 8 }).turn(90, 22, { bank: 25 }).straight(16, { bank: 0 }).turn(-180, 18, { bank: -30, left: 4, right: 5 }).straight(20, { bank: 0, slope: 25 });
  t.straight(12, { slope: 0, R: 3, left: 5, right: 5 }).loop(6, 5).straight(25, { slope: 8 });
  t.straight(20, { R: 40, left: 7, right: 7, railL: 1.2, railR: 1.2, slope: 12 }).straight(30);
  for (let i = 0; i < 4; i++) for (let k = -2; k <= 2; k++) t.peg(26 - i * 6, k * 2.6 + (i % 2) * 1.3);
  t.straight(30).spinner(15, 0, 4, 1.6).straight(20, { slope: 4 }).pad(15, 8, -2, 2);
  t = t.gap(6, 2.5, 'landing', { slope: 14 });
  t.straight(40, { slope: 8 }).straight(60, { slope: 4 });
  return b.finish(t, 30);
}
