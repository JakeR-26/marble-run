import { Run } from './lib/run.ts';

/** Through a reef: caves, holes, and a current that has its own ideas. */
export function coral() {
  return new Run({ id: 'coral', name: 'Do Not Feed The Fish', blurb: 'The fish have eaten. The fish are fine. The fish are liars.', theme: 'beach', parTime: 91, way: 'lLLLLR', nerve: 0 })
    .river(110, { slope: 11.5, bend: 28, lumps: 4 })
    .holes(4, { half: 7, slope: 9, low: 'glass' }, (up) => up.pad(60, 8, -3, 3, 20, 25).pad(8, 7, -3, 3, 22, 26))
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .pins(6, 8, { slope: 13, step: 3.6 })
    .tube(120, 40, (t) => t.pad(110, 10, -3, 3, 22, 28).peg(74, 0, 0.6).pad(46, 10, -3, 3, 22, 28), { waves: 2, slope: 12, r: 2.6 })
    .sink(36, 30, 70, { swirl: 1.5 })
    .sweep(150, 44, 56, { slope: 10.5 }, (t) => t.pad(110, 9, -2, 2, 22, 27).hammer(64, 0, 0.9, 3.4, 1.8).pad(30, 8, -2, 2, 22, 27))
    .stones(6, { half: 4, slope: 8 }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .gusts({ n: 4, half: 7.5, slope: 11.5, push: 4.5 })
    .finish([{ ribbon: 'rim6', side: -1, s0: -1, s1: 105 }]);
}
