import { Run } from './lib/run.ts';

/** A mountainside giving way: steeper and steeper, into a crater and out underneath. */
export function ashfall() {
  return new Run({ id: 'ashfall', name: 'Ash Wednesday', blurb: 'The whole mountain came down on a Wednesday. Bins are still Thursday.', theme: 'volcano', parTime: 140, way: 'RLlRRRLr', nerve: 6, safe: { comeback13: 0.4, board14: 0.4, sweep18: 0.4 } })
    .humps(60, 11, 3, (t) => t.pad(54, 8, -3, 3, 22, 26))
    .hammers({ n: 4, half: 6, slope: 11, r: 1.2 })
    .sweep(140, 42, 56, { slope: 10 }, (t) => t.mud(100, 12, -3.6, 0, 12).pad(64, 9, -2, 2, 20, 26).slider(30, 0, 0.9, 2.6, 1.8))
    .plunge(38, 22, (t) => t.pad(14, 9, -3, 3, 26, 31))
    .river(130, { slope: 11, bend: 26, lumps: 4 })
    .sink(36, 30, 60, { swirl: 1.5 })
    .forest(66, 8.5, 4, { slope: 12, r: 0.7, seed: 4 })
    .lap(26, 57, { slope: 10, out: 56 }, (t, under) => { t.slider(36, 0, 1.3, 6, 1.6).slider(18, 0, 1.3, 6, -1.6); under.pad(110, 9, -2, 2, 22, 27).hammer(64, 0, 1, 3, 1.8); })
    .plunge(50, 26, (t) => t.pad(14, 9, -3, 3, 26, 33))
    .jump(30, 11, { half: 11, run: 44 }, (t) => t.bumper(28, -5, 1.4).bumper(28, 5, 1.4).bumper(14, 0, 1.5))
    .comeback(22, 10.5, (t) => t.pad(130, 9, -2, 2, 20, 26).hammer(84, 0, 0.9, 3, 1.9).pad(40, 9, -2, 2, 20, 26))
    .flags(3, 7, 2.8, { slope: 9.5 })
    .trough(110, 34, (t) => t.pad(96, 8, -2, 2, 22, 28).peg(66, 2.4, 0.8).peg(44, -2.4, 0.8).pad(26, 8, -3, 3, 22, 28), { waves: 2, slope: 12 })
    .tolls({ slope: 10 })
    .loop(6.5)
    .sweep(90, 40, 55, { slope: 10 }, (t) => t.hammer(44, 0, 0.9, 3.4, 2))
    .finish([{ ribbon: 'lap9', side: -1, s0: 25, s1: 45 }, { ribbon: 'rim6', side: -1, s0: -1, s1: 105 }, { ribbon: 'lap9', side: -1, s0: -1, s1: 45 }]);
}
