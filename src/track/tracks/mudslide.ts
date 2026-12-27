import { Run } from './lib/run.ts';

/** A hillside on the move, with trees in it. */
export function mudslide() {
  return new Run({ id: 'mudslide', name: 'Mudslide', blurb: 'The road is closed. The road is, in fact, over there now.', theme: 'jungle', parTime: 57, way: 'LRR', nerve: 0 })
    .board(48, 8, 13, (t) => t.mud(40, 14, -8, -1, 12).peg(24, 3, 0.8).mud(18, 12, 1, 8, 12).peg(8, -3, 0.8))
    .river(120, { slope: 12, bend: 30, lumps: 4 })
    .sweep(130, 40, 57, { slope: 10.5 }, (t) => t.mud(90, 14, -3.6, 0, 13).pad(56, 9, -2, 2, 22, 27).slider(26, 0, 0.9, 2.8, 1.9))
    .plunge(40, 22, (t) => t.pad(14, 9, -3, 3, 26, 32))
    .forest(60, 8.5, 4, { slope: 13, r: 0.8, seed: 5 })
    .lap(24, 57, { slope: 10.5, out: 52 }, (t, under) => { t.slider(34, 0, 1.6, 6, 1.6).slider(16, 0, 1.6, 6, -1.6); under.pad(90, 9, -2, 2, 22, 27).mud(50, 14, -3, 0, 13); })
    .humps(56, 13, 3, (t) => t.pad(50, 8, -3, 3, 24, 28), { left: 7.5, right: 7.5, slope: 11 })
    .finish([{ ribbon: 'lap6', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap6', side: -1, s0: -1, s1: 41 }]);
}
