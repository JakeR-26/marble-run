import { Run } from './lib/run.ts';

/** Open boards in a crosswind, and leaps between them. */
export function kites() {
  return new Run({ id: 'kites', name: 'Go Fly A Kite', blurb: 'Moderate breeze, increasing strong. Hold on to your string.', theme: 'sky', parTime: 46, way: 'lLLLL', nerve: 0, safe: { sweep4: 0.4, lap7: 0.4 } })
    .gusts({ n: 4, half: 7, slope: 9, push: 5 })
    .fling(16, 7, { half: 10 }, (t) => t.bumper(12, -4, 1.2).bumper(12, 4, 1.2))
    .sweep(110, 40, 57, { slope: 10 }, (t) => t.wind(80, 40, 3).pad(50, 8, -2, 2, 20, 26))
    .jump(28, 9, { half: 10 }, (t) => t.wind(30, 24, 7).windmill(12, 0, 4.4, 1.7))
    .lap(24, 57, { slope: 10, out: 54, style: 'glass' }, (t, under) => { t.wind(46, 20, 8).wind(22, 20, -8); under.pad(90, 9, -2, 2, 22, 27).hammer(44, 0, 0.9, 3, 1.9); })
    .gusts({ n: 3, half: 6.5, slope: 10, push: 6 })
    .trough(90, 34, (t) => t.pad(80, 8, -2, 2, 22, 27).peg(50, 2, 0.7).peg(30, -2, 0.7), { waves: 2, slope: 11 })
    .fling(19, 9, { half: 11, boost: 28 }, (t) => t.piston(10, -4, 1, 1.4, 2).piston(10, 0, 1, 1.4, 2, 1).piston(10, 4, 1, 1.4, 2, 2))
    .finish([{ ribbon: 'lap7', side: 1, s0: 29, s1: 37 }, { ribbon: 'lap7', side: 1, s0: -1, s1: 37 }]);
}
