import { Run } from './lib/run.ts';

/** An airport: walkways, queues, a corridor that never ends and a take-off at the last moment. */
export function runway() {
  return new Run({ id: 'runway', name: 'Final Boarding Call', blurb: 'The gate has changed. The gate was always going to change.', theme: 'sky', parTime: 88, way: 'RrLLRRL', nerve: 0 })
    .lanes(3, 76, { w: 3.6, slope: 9.5 }, (t, i) => { t.belt(70, 30, -3.4, 3.4, [28, 10, 17][i], 14).belt(34, 28, -3.4, 3.4, [10, 28, 17][i], 14); })
    .tolls({ slope: 11 })
    .bend(170, 32, { half: 6 }, (t) => t.pad(60, 8, -2, 2, 20, 26).peg(28, 0, 0.7))
    .zigzag(6, { slope: 10.5, leg: 20, radius: 12 }, (t, i) => { if (i % 3 === 1) t.piston(8, 0, 0.9, 1.3, 2); if (i % 3 === 2) t.pad(14, 7, -2, 2, 18, 24); })
    .trough(90, 32, (t) => t.pad(80, 8, -2, 2, 22, 28).slider(50, 0, 1, 3.2, 1.8).pad(24, 8, -3, 3, 22, 28), { waves: 2, slope: 11.5 })
    .belts({ swaps: 3, half: 7.5, slope: 10, each: 17 })
    .bend(170, 32, { half: 6 }, (t) => t.pad(60, 8, -2, 2, 20, 26).hammer(28, 0, 0.8, 3.6, 1.8))
    .sweep(140, 44, 57, { slope: 10.5 }, (t) => t.pad(100, 9, -2, 2, 22, 27).hammer(60, 0, 0.9, 3.4, 1.8).pad(30, 8, -2, 2, 22, 27))
    .lap(25, 57, { slope: 10, out: 52 }, (t, under) => { t.belt(44, 30, -9, 0, 9).belt(44, 30, 0, 9, 28); under.pad(100, 9, -2, 2, 22, 27).slider(50, 0, 0.9, 2.8, 1.8); })
    .plunge(36, 26, (t) => t.pad(14, 9, -3, 3, 26, 32))
    .fling(24, 11, { half: 13, boost: 31, len: 40 }, (t) => t.peg(26, -5, 0.9).peg(26, 5, 0.9).peg(14, 0, 0.9))
    .finish([{ ribbon: 'sweep8', side: -1, s0: 137, s1: 149 }, { ribbon: 'lap9', side: 1, s0: 29, s1: 41 }, { ribbon: 'trough5', side: -1, s0: -1, s1: 94 }, { ribbon: 'lap9', side: 1, s0: -1, s1: 41 }]);
}
