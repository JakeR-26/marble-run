import { Run } from './lib/run.ts';

/** In at the canopy, down past the falls, through the temple and out along the river, if there is one. */
export function explorers() {
  return new Run({ id: 'explorers', name: 'Lost Property', blurb: 'Several explorers went in looking for the city. Several umbrellas came out.', theme: 'jungle', parTime: 198, way: 'lLLLLRLLLRRrL', nerve: 6, safe: { comeback6: 0.4, sweep24: 0.4 } })
    .forest(66, 8, 4, { slope: 12, r: 0.7, seed: 8 })
    .bridge(90, 5.5, 10, (t) => t.swing(58, 5.5, 1.7).swing(28, 5.5, 1.7, 2), { waves: 2 })
    .sweep(140, 44, 57, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 20, 26).slider(56, 0, 0.9, 2.8, 1.8))
    .river(130, { slope: 11.5, bend: 30, lumps: 5 })
    .plunge(50, 26, (t) => t.pad(14, 9, -3, 3, 26, 33))
    .comeback(23, 10.5, (t) => t.pad(140, 9, -2, 2, 20, 26).hammer(90, 0, 0.9, 3, 1.9).pad(40, 9, -2, 2, 22, 27))
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .stairs(6, { half: 7, tread: 11, down: 2.3 }, (t) => t.swing(5, 6.5))
    .tower(25, 2.25, { slope: 9.5, style: 'wood' }, (road, floor) => { road.pad(300, 9, -2, 2, 20, 26).hammer(240, 0, 0.9, 3.4, 1.8).pad(180, 9, -2, 2, 20, 26).slider(110, 0, 0.9, 2.8, 1.8); floor.bumper(32, -5, 1.6).bumper(32, 5, 1.6).turntable(18, 6, 0, 4); })
    .hammers({ n: 5, half: 6.5, slope: 11.5 })
    .sieve({ len: 76, rows: 5, half: 7.5, slope: 9, style: 'wood' }, (t) => t.piston(62, -4, 1, 1.4, 2).piston(62, 4, 1, 1.4, 2, 2).pad(26, 8, -3, 3, 22, 27))
    .loop(7)
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .split(130, 20, { x: -18, down: 10, fn: (t) => { t.mud(24, 16, -3, 0, 12); } }, { x: 16, down: 11, shape: { R: 2.3, left: 7.2, right: 7.2 }, style: 'glass' })
    .lap(27, 58, { slope: 10, out: 58 }, (t, under) => { t.slider(42, 0, 1.6, 7, 1.6).peg(20, -5, 1.2).peg(20, 5, 1.2); under.pad(120, 9, -2, 2, 22, 27).hammer(66, 0, 1, 3, 1.8); })
    .funnel(40, 19, 1.4, { slope: 9, slope1: 11 }, (t) => t.pad(230, 9, -3, 3, 22, 28).bounce(160, 4, -3, 3, 6).pad(100, 9, -3, 3, 22, 28).slider(50, 0, 1, 3.2, 1.8))
    .fling(21, 11, { half: 12, boost: 28 }, (t) => t.bumper(14, -5, 1.4).bumper(14, 0, 1.4).bumper(14, 5, 1.4))
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .belts({ swaps: 2, half: 7, slope: 11 })
    .sweep(110, 44, 57, { slope: 10.5 }, (t) => t.pad(74, 9, -2, 2, 22, 27).spinner(40, 0, 2.8, 1.8))
    .tube(120, 38, (t) => t.pad(110, 10, -3, 3, 24, 29).pad(50, 10, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .jump(32, 13, { half: 12, run: 48 }, (t) => t.peg(32, -5, 1.2).peg(32, 5, 1.2).bumper(18, 0, 2))
    .pinball({ pairs: 2, half: 8, slope: 12 })
    .finish([{ ribbon: 'way15R', side: -1, s0: 22, s1: 58 }, { ribbon: 'tower9', side: -1, s0: 10, s1: 150 }, { ribbon: 'way15R', side: 1, s0: 34, s1: 46 }, { ribbon: 'way15R', side: -1, s0: 86, s1: 98 }]);
}
