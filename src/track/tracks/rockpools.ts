import { Run } from './lib/run.ts';

/** From pool to pool, each one a bowl with something living in it. */
export function rockpools() {
  return new Run({ id: 'rockpools', name: 'Rock Pools', blurb: 'Lift a stone. Put it back. That is somebody\'s house.', theme: 'beach', parTime: 105, way: 'lLLLLR', nerve: 0, safe: { comeback12: 0.4 } })
    .board(44, 7.5, 11, (t) => t.peg(32, -3, 0.8).peg(32, 3, 0.8).bumper(18, 0, 1.4))
    .dish(420, 20, { slope: 9.5, things: 5 })
    .river(100, { slope: 11, bend: 26, lumps: 4 })
    .sweep(130, 42, 57, { slope: 10 }, (t) => t.pad(90, 9, -2, 2, 20, 26).slider(50, 0, 0.9, 2.8, 1.8))
    .sink(34, 28, 60, { swirl: 1.5 })
    .stairs(5, { half: 7, tread: 11, down: 2.4 }, (t) => t.swing(5, 6))
    .jump(28, 8, { half: 10 }, (t) => t.peg(20, -4, 0.9).peg(20, 4, 0.9).peg(10, 0, 0.9))
    .funnel(36, 17, 1.4, { slope: 9, slope1: 11 }, (t) => t.pad(200, 9, -3, 3, 22, 27).bounce(140, 4, -3, 3, 6).hammer(90, 0, 1, 3.6, 1.8).pad(40, 9, -3, 3, 22, 27))
    .hops(2, { half: 7.5, up: 9, slope: 10 })
    .comeback(21, 10.5, (t) => t.pad(120, 9, -2, 2, 20, 26).hammer(70, 0, 0.9, 3, 1.9).pad(30, 9, -2, 2, 22, 27))
    .discs({ n: 3, r: 5.5, half: 8, slope: 11 })
    .finish([{ ribbon: 'funnel10', side: -1, s0: 271, s1: 287 }, { ribbon: 'funnel10', side: -1, s0: 110, s1: 130 }, { ribbon: 'funnel10', side: 1, s0: 134, s1: 147 }, { ribbon: 'rim5', side: -1, s0: -1, s1: 97 }]);
}
