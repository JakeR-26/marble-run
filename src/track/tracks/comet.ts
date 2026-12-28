import { Run } from './lib/run.ts';

/** One long fall with bits coming off it. */
export function comet() {
  return new Run({ id: 'comet', name: 'Tail End', blurb: 'Back in seventy-six years, if anybody would like to wait.', theme: 'space', parTime: 46, way: 'LRLRL', nerve: 6, safe: { sweep2: 0.4 } })
    .plunge(36, 22, (t) => t.pad(14, 9, -3, 3, 26, 32))
    .sweep(170, 46, 55, { slope: 11 }, (t) => t.pad(130, 9, -2, 2, 24, 30).slider(76, 0, 0.9, 2.8, 2).pad(30, 8, -2, 2, 24, 29))
    .islands(4, { half: 7, len: 20, gap: 6, side: 1.6, down: 2.6 }, (t, i) => { t.pad(15, 8, -3, 3, 22, 27); if (i % 2) t.peg(5, 0, 0.7); })
    .lap(25, 56, { slope: 11, out: 52 }, (t, under) => { t.bumper(30, -4, 1.4).bumper(20, 4, 1.4); under.pad(90, 9, -2, 2, 24, 28).hammer(46, 0, 0.9, 3, 2); })
    .loops(2, 6, 0.6)
    .board(56, 8, 12.5, (t) => { for (let i = 0; i < 4; i++) t.slider(46 - i * 12, i % 2 ? 3 : -3, 1.1, 3.5, i % 2 ? 2 : -2, i); })
    .finish([{ ribbon: 'lap5', side: 1, s0: 29, s1: 41 }, { ribbon: 'island4_3', side: -1, s0: 2, s1: 14 }, { ribbon: 'lap5', side: 1, s0: -1, s1: 41 }]);
}
