import { Run } from './lib/run.ts';

/** Down between the marked runs: gates, bumps, a frozen stream and the bit under the lifts. */
export function skilift() {
  return new Run({ id: 'skilift', name: 'Experts Only', blurb: 'There was a sign up here. An expert has since gone through it.', theme: 'snow', parTime: 92, way: 'RrLrR', nerve: 6, safe: { lap10: 0.4 } })
    .slalom(5, 26, { slope: 12 })
    .humps(66, 12, 3, (t) => t.peg(46, -3, 0.6).peg(46, 3, 0.6).pad(20, 8, -3, 3, 22, 26), { left: 7.5, right: 7.5 })
    .sweep(140, 42, 56, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 20, 26).hammer(56, 0, 0.9, 3.4, 1.8))
    .terraces(3, { half: 7, slope: 11 }, (t, i) => { if (i) t.bumper(30, 0, 1.2).pad(12, 8, -3, 3, 18, 22); else t.slider(28, 0, 1, 4, 1.7); })
    .river(120, { slope: 11, bend: 28, lumps: 4 })
    .fling(20, 10, { half: 11, boost: 28 }, (t) => t.peg(16, -5, 0.8).peg(16, 5, 0.8).peg(6, 0, 0.8))
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.swing(40, 9, 1.6).swing(18, 9, 1.6, 2); under.pad(100, 9, -2, 2, 22, 27).slider(50, 0, 0.9, 2.6, 1.9); })
    .forest(66, 8, 4, { slope: 13, r: 0.6 })
    .stairs(5, { half: 7, tread: 12, down: 2.6 })
    .loop(6)
    .finish([{ ribbon: 'sweep3', side: -1, s0: 13, s1: 25 }, { ribbon: 'sweep3', side: -1, s0: -1, s1: 25 }]);
}
