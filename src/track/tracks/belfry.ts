import { Run } from './lib/run.ts';

/** Down the inside of a bell tower at noon, with every bell going. */
export function belfry() {
  return new Run({ id: 'belfry', name: 'Ask Not', blurb: 'It tolls every quarter of an hour. You will be there for most of them.', theme: 'castle', parTime: 70, way: 'LRLR', nerve: 0 })
    .board(56, 7.5, 12, (t) => t.swing(44, 7.5, 1.7).swing(28, 7.5, 1.7, 1.5).swing(12, 7.5, 1.7, 3))
    .winding(12, 24, { each: 38 }, (t, i) => { if (i % 4 === 1) t.pad(12, 7, -2, 2, 20, 24); if (i % 4 === 3) t.hammer(6, 0, 0.8, 3.4, 1.8); })
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .bridge(70, 5.5, 11, (t) => t.pad(56, 8, -2, 2, 20, 26).slider(28, 0, 0.9, 3.4, 1.8), { waves: 2, slope: 10 })
    .tower(25, 2.25, { slope: 9.5, style: 'wood' }, (road, floor) => { road.pad(300, 9, -2, 2, 20, 26).hammer(240, 0, 0.9, 3.2, 1.8).pad(170, 9, -2, 2, 20, 26).hammer(110, 0, 0.9, 3.2, -1.8).pad(50, 9, -2, 2, 20, 26); floor.swing(34, 12, 1.6).swing(18, 12, 1.6, 2); })
    .sieve({ len: 64, rows: 5, half: 7, slope: 9 }, (t) => t.bumper(46, 0, 1.3).pad(14, 8, -4, 4, 22, 27))
    .trough(80, 34, (t) => t.pad(70, 8, -2, 2, 24, 29).piston(42, 0, 0.9, 1.3, 2).pad(20, 8, -3, 3, 24, 29), { slope: 12 })
    .discs({ n: 3, r: 5.5, half: 8, slope: 10.5 })
    .finish([{ ribbon: 'tower5', side: -1, s0: 10, s1: 118 }, { ribbon: 'tower5', side: -1, s0: 210, s1: 242 }, { ribbon: 'tower5', side: -1, s0: 182, s1: 202 }, { ribbon: 'winding2_1', side: -1, s0: 2, s1: 10 }]);
}
