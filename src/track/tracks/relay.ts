import { Run } from './lib/run.ts';

/** Across the whole kingdom: castle, village, river, forest, mountain, and another castle. */
export function relay() {
  return new Run({ id: 'relay', name: 'The King\'s Post', blurb: 'Ride through the night, change horses at every inn, deliver one birthday card.', theme: 'castle', parTime: 194, way: 'LLRRrLlRLRL', nerve: 3 })
    .tower(25, 1.75, { slope: 10 }, (road, floor) => { road.pad(220, 9, -2, 2, 20, 26).hammer(160, 0, 0.9, 3.4, 1.8).pad(80, 9, -2, 2, 20, 26); floor.bumper(32, -5, 1.4).bumper(32, 5, 1.4).bumper(18, 0, 1.4); })
    .bridge(90, 5.5, 9, (t) => t.swing(58, 5.5, 1.7).swing(28, 5.5, 1.7, 2), { waves: 2 })
    .sweep(120, 42, 56, { slope: 10 }, (t) => t.pad(80, 9, -2, 2, 20, 26).slider(40, 0, 0.9, 2.8, 1.8))
    .tolls({ slope: 10 })
    .belts({ swaps: 2, half: 7, slope: 10 })
    .river(130, { slope: 11, bend: 28, lumps: 5 })
    .fling(19, 9, { half: 11, boost: 28 }, (t) => t.peg(14, -5, 0.8).peg(14, 5, 0.8).peg(6, 0, 0.8))
    .forest(72, 8.5, 4, { slope: 12.5, r: 0.7, seed: 3 })
    .lap(26, 58, { slope: 10, out: 56 }, (t, under) => { t.windmill(40, -4, 3.8, 1.7).windmill(40, 4, 3.8, -1.7); under.pad(110, 9, -2, 2, 22, 27).hammer(60, 0, 1, 3, 1.8); })
    .stairs(6, { half: 7, tread: 11, down: 2.3 }, (t) => t.swing(5, 6.5))
    .loops(2, 6, 1)
    .funnel(42, 20, 1.5, { slope: 9, slope1: 11 }, (t) => t.pad(260, 9, -3, 3, 22, 28).slider(190, 0, 1, 3.4, 1.7).pad(120, 9, -3, 3, 22, 28).bounce(60, 4, -3, 3, 6))
    .jump(31, 12, { half: 11, run: 44 }, (t) => t.bumper(28, 0, 1.6).bumper(14, -5, 1.4).bumper(14, 5, 1.4))
    .split(130, 20, { x: -18, down: 10, fn: (t) => { t.slider(24, 0, 0.8, 2.4, 1.8); } }, { x: 16, down: 11, shape: { R: 2.3, left: 7.2, right: 7.2 }, style: 'glass' })
    .sweep(180, 46, 58, { slope: 10.5 }, (t) => t.pad(140, 9, -2, 2, 22, 27).hammer(90, 0, 0.9, 3.4, 1.9).pad(44, 9, -2, 2, 22, 27))
    .sieve({ len: 76, rows: 5, half: 7.5, slope: 9 }, (t) => t.piston(62, -4, 1, 1.4, 2).piston(62, 4, 1, 1.4, 2, 2).pad(26, 8, -3, 3, 22, 27))
    .trough(100, 36, (t) => t.pad(90, 8, -2, 2, 24, 29).pad(30, 8, -3, 3, 24, 29).slider(58, 0, 0.9, 3, 1.8), { waves: 2, slope: 12 })
    .comeback(23, 10.5, (t) => t.pad(140, 9, -2, 2, 20, 26).hammer(90, 0, 0.9, 3, 1.9).pad(40, 9, -2, 2, 22, 27))
    .cannon(32, 22, 24, { half: 12, len: 54 }, (t) => t.piston(28, -6, 1.1, 1.5, 2).piston(28, 0, 1.1, 1.5, 2, 1).piston(28, 6, 1.1, 1.5, 2, 2))
    .pinball({ pairs: 2, half: 8, slope: 12 })
    .finish([{ ribbon: 'funnel15', side: -1, s0: 137, s1: 149 }, { ribbon: 'tower1', side: -1, s0: 130, s1: 166 }, { ribbon: 'funnel15', side: 1, s0: 153, s1: 178 }, { ribbon: 'sweep21', side: 1, s0: 174, s1: 182 }]);
}
