import { Run } from './lib/run.ts';

/** Tunnels under a hill: level below level below level, with traffic. */
export function anthill() {
  return new Run({ id: 'anthill', name: 'Middle Management', blurb: 'Four thousand workers, one queen, and somehow still nobody has fixed the lift.', theme: 'jungle', parTime: 100, way: 'LRRLRL', nerve: 0, safe: { sweep12: 0.4 } })
    .discs({ n: 3, r: 5, half: 7.5, slope: 11 })
    .sieve({ len: 68, rows: 5, half: 7, slope: 9 }, (t) => t.peg(54, -4, 0.8).peg(54, 4, 0.8).peg(40, 0, 0.8).pad(20, 8, -3, 3, 22, 26))
    .terraces(4, { half: 7, len: 46, slope: 11, }, (t, i) => { if (i % 2) t.slider(30, 0, 1, 4, 1.7); else t.belt(36, 16, -6, 0, 28).belt(36, 16, 0, 6, 9); t.pad(10, 8, -3, 3, 18, 22); })
    .tube(110, 38, (t) => t.pad(100, 10, -3, 3, 24, 29).peg(66, 0, 0.6).pad(40, 10, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .tee({ down: 8 }, (t) => t.piston(16, -3, 0.9, 1.4, 2).piston(16, 3, 0.9, 1.4, 2, 2))
    .tower(23, 2, { slope: 9.5, style: 'wood' }, (road, floor) => { road.pad(230, 9, -2, 2, 20, 25).slider(170, 0, 0.9, 2.6, 1.8).pad(110, 9, -2, 2, 20, 25).hammer(50, 0, 0.9, 3.2, 1.9); floor.slider(30, 0, 1.4, 8, 1.7).peg(16, -5, 1).peg(16, 5, 1); })
    .crossing({ n: 4, half: 7.5, slope: 11 })
    .sweep(140, 40, 53, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 22, 27).hammer(56, 0, 0.9, 3.2, 1.8))
    .loop(6)
    .pins(6, 8, { slope: 13 })
    .finish([{ ribbon: 'tower9', side: -1, s0: 14, s1: 186 }, { ribbon: 'tower9', side: -1, s0: -1, s1: 186 }]);
}
