import { Run } from './lib/run.ts';

/** Down the seafront arcade: pinball, coin pushers, a crane, a hammer and the last machine nobody has ever beaten. */
export function twopence() {
  return new Run({ id: 'twopence', name: 'Two Pence A Go', blurb: 'Any minute now the whole lot is coming over the edge. Any minute now.', theme: 'beach', parTime: 127, way: 'lLLLLRLL', nerve: 0, safe: { sweep3: 0.4 } })
    .pinball({ pairs: 2, half: 8, slope: 12 })
    .belts({ swaps: 2, half: 7, slope: 10 })
    .sweep(150, 42, 57, { slope: 10 }, (t) => t.pad(110, 9, -2, 2, 20, 26).piston(76, -1, 0.9, 1.4, 2).piston(60, 1, 0.9, 1.4, 2, 2).pad(28, 9, -2, 2, 22, 27))
    .sieve({ len: 74, rows: 5, half: 7.5, slope: 9, style: 'glass' }, (t) => t.slider(60, 0, 1.2, 6, 1.7).slider(42, 0, 1.2, 6, -1.7).pad(24, 8, -3, 3, 22, 27))
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .crossing({ n: 4, half: 7.5, slope: 11 })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.flipper(40, -9, 6, 30, 3).flipper(40, 9, 6, 150, -3).bumper(20, 0, 1.6); under.pad(100, 9, -2, 2, 22, 27).hammer(56, 0, 0.9, 3, 1.9); })
    .tower(23, 2, { slope: 10, style: 'metal' }, (road, floor) => { road.pad(230, 9, -2, 2, 20, 25).slider(180, 0, 0.9, 2.6, 1.8).piston(120, 1, 0.9, 1.4, 2).pad(70, 9, -2, 2, 20, 25); floor.bumper(30, -5, 1.5).bumper(30, 5, 1.5).turntable(18, 6, 0, 4); })
    .piano({ rows: 5, keys: 5, half: 8, slope: 11, r: 0.8 })
    .cannon(29, 19, 18, { half: 11, len: 50 }, (t) => t.bumper(28, -4.5, 1.4).bumper(28, 4.5, 1.4).turntable(12, 6, 0, 4))
    .tube(110, 36, (t) => t.pad(100, 10, -3, 3, 22, 28).pad(40, 10, -3, 3, 22, 28), { waves: 2, slope: 12 })
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .braid([{}, {}, {}], { len: 200, down: 34 }, ([a, c, e], hub) => { a.pad(110, 10, -3, 3, 22, 28); c.piston(130, -1, 0.8, 1.3, 2).piston(80, 1, 0.8, 1.3, 2, 2); e.pad(130, 9, -2, 2, 22, 27).bounce(70, 4, -3, 3, 6); hub.turntable(16, 5, -4, 4).turntable(16, 5, 4, -4); })
    .loop(6)
    .pinball({ pairs: 2, half: 8, slope: 12.5 })
    .finish([{ ribbon: 'sweep3', side: 1, s0: 61, s1: 85 }, { ribbon: 'tower8', side: -1, s0: 10, s1: 110 }, { ribbon: 'lap7', side: 1, s0: 29, s1: 57 }, { ribbon: 'tower8', side: -1, s0: 158, s1: 186 }]);
}
