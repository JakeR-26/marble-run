import { Run } from './lib/run.ts';

/** A proper hill on an improper sledge: bumps, a hedge, more bumps and a road. */
export function toboggan() {
  return new Run({ id: 'toboggan', name: 'Tea Tray', blurb: 'Nobody owns a sledge. Everybody owns a tray.', theme: 'snow', parTime: 78, way: 'lLLLL', nerve: 3, safe: { sweep2: 0.4, lap8: 0.4 } })
    .humps(80, 14, 4, (t) => t.pad(74, 8, -3, 3, 22, 27).peg(34, -3, 0.6).peg(34, 3, 0.6), { left: 7, right: 7, slope: 10 })
    .sweep(150, 44, 55, { slope: 11 }, (t) => t.pad(110, 9, -2, 2, 22, 28).slider(60, 0, 0.9, 2.8, 1.9))
    .belts({ swaps: 1, half: 7, slope: 10.5 })
    .bridge(66, 5.5, 11, (t) => t.pad(54, 8, -2, 2, 22, 27).hammer(28, 0, 0.9, 3.6, 1.8), { waves: 2, slope: 10 })
    .forest(50, 8, 4, { slope: 13, r: 0.55 })
    .jump(29, 10, { half: 11 }, (t) => t.bounce(20, 4, -10, -2, 7).peg(18, 5, 0.8).peg(8, 0, 0.8))
    .lap(23, 56, { slope: 10.5, out: 50 }, (t, under) => { t.peg(26, -4, 1).peg(26, 4, 1).peg(14, 0, 1); under.pad(80, 9, -2, 2, 22, 27).slider(40, 0, 0.9, 2.6, 1.8); })
    .zigzag(4, { slope: 11 }, (t, i) => { if (i % 2) t.bumper(8, 0, 1); else t.pad(14, 7, -2, 2, 20, 25); })
    .trough(80, 34, (t) => t.pad(70, 8, -2, 2, 24, 30).peg(42, 1.5, 0.6).pad(20, 8, -3, 3, 24, 30), { slope: 12.5 })
    .finish([{ ribbon: 'lap8', side: 1, s0: 30, s1: 38 }, { ribbon: 'lap8', side: 1, s0: -1, s1: 38 }]);
}
