import { Run } from './lib/run.ts';

/** Under the chapel, under the floor under the chapel, and under that. */
export function crypt() {
  return new Run({ id: 'crypt', name: 'Rest In Pieces', blurb: 'Six hundred years of peace and quiet, and then you lot.', theme: 'castle', parTime: 109, way: 'LLLrRl', nerve: 6, safe: { sweep6: 0.4 } })
    .stairs(6, { half: 6.5, tread: 11, down: 2.4 }, (t) => t.hammer(5, 0, 0.9, 4.5, 1.8))
    .holes(4, { half: 7, slope: 8.5, style: 'wood' }, (up, low) => { up.pad(60, 8, -3, 3, 20, 25).pad(8, 7, -3, 3, 22, 26); low.slider(50, 0, 1, 5, 1.7); })
    .zigzag(5, { slope: 10.5 }, (t, i) => { if (i % 2) t.piston(8, 0, 0.9, 1.3, 2); else t.pad(14, 7, -2, 2, 18, 24); })
    .flags(4, 7.5, 2.8, { slope: 9.5 })
    .screw(440, 21, { slope: 11.5, pads: 3 })
    .sweep(140, 44, 57, { slope: 10.5 }, (t) => t.pad(100, 9, -2, 2, 22, 27).peg(60, -1, 0.6).pad(30, 8, -2, 2, 22, 27))
    .sieve({ len: 72, rows: 5, half: 7, slope: 8.5, under: 'metal' }, (t) => t.spinner(50, 0, 5, 1.6).pad(14, 8, -4, 4, 22, 26))
    .sink(36, 30, 70, { swirl: 1.5 })
    .crossing({ n: 4, half: 7, slope: 11.5 })
    .stones(7, { half: 3.8, slope: 8, style: 'metal' }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.peg(38, -4, 1).peg(30, 4, 1).peg(22, -4, 1).peg(14, 4, 1); under.pad(100, 9, -2, 2, 22, 27).hammer(50, 0, 0.9, 3, 1.8); })
    .loop(6)
    .finish([{ ribbon: 'zigzag3_1', side: 1, s0: 18, s1: 42 }, { ribbon: 'zigzag3_2', side: -1, s0: 10, s1: 22 }, { ribbon: 'lap12', side: -1, s0: 29, s1: 41 }, { ribbon: 'zigzag3_0', side: -1, s0: -1, s1: 17 }]);
}
