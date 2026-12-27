import { Run } from './lib/run.ts';

/** A sorting office in the clouds: conveyors, chutes, stamps, and thrown the rest of the way. */
export function airmail() {
  return new Run({ id: 'airmail', name: 'Air Mail', blurb: 'Fragile, this way up, do not bend. Three things about to happen to you.', theme: 'sky', parTime: 85, way: 'RRRLL', nerve: 0, safe: { sweep5: 0.4 } })
    .belts({ swaps: 2, half: 7, slope: 9 })
    .piano({ rows: 4, keys: 4, half: 7, slope: 10, r: 1.1 })
    .fling(17, 8, { half: 10 }, (t) => t.peg(12, -5, 0.6).peg(12, 5, 0.6))
    .sweep(130, 42, 56, { slope: 10 }, (t) => t.belt(100, 14, 0, 4, 28).belt(100, 14, -4, 0, 10).pad(40, 8, -2, 2, 20, 26))
    .braid([{ style: 'metal' }, { style: 'main' }, { style: 'glass' }], { len: 200, down: 34 }, ([a, c, e], hub) => { a.pad(110, 10, -3, 3, 22, 28); c.piston(130, -1, 0.8, 1.3, 2).piston(80, 1, 0.8, 1.3, 2, 2); e.pad(130, 9, -2, 2, 22, 27); hub.piston(12, -5, 1, 1.4, 2).piston(12, 0, 1, 1.4, 2, 1).piston(12, 5, 1, 1.4, 2, 2); })
    .bend(130, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .cannon(29, 19, 18, { half: 11 }, (t) => t.bounce(18, 4, -10, -2, 8))
    .tube(110, 36, (t) => t.pad(100, 10, -3, 3, 22, 28).pad(44, 10, -3, 3, 22, 28), { waves: 2, slope: 12 })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.belt(44, 30, -9, 0, 28).belt(44, 30, 0, 9, 8); under.pad(100, 9, -2, 2, 22, 27).hammer(50, 0, 0.9, 3, 1.8); })
    .jump(30, 10, { half: 11 }, (t) => t.swing(12, 9, 1.7))
    .crossing({ n: 3, half: 7, slope: 11 })
    .finish([{ ribbon: 'lap13', side: 1, s0: 29, s1: 41 }, { ribbon: 'lap13', side: 1, s0: -1, s1: 41 }]);
}
