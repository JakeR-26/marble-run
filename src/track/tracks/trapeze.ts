import { Run } from './lib/run.ts';

/** Thrown and caught, thrown and caught, thrown. */
export function trapeze() {
  return new Run({ id: 'trapeze', name: 'No Net', blurb: 'There was a net. It is being washed.', theme: 'sky', parTime: 78, way: 'RRLLR', nerve: 6, safe: { lap5: 0.4, sweep6: 0.4, lap10: 0.4, sweep12: 0.4, ledge13: 0.4 } })
    .jump(27, 8, { half: 11 }, (t) => t.swing(14, 9, 1.7))
    .fling(18, 9, { half: 11, boost: 27 }, (t) => t.hammer(13, 0, 1.1, 6, 1.8))
    .lap(24, 56, { slope: 10.5, out: 50 }, (t, under) => { t.swing(26, 9, 1.7); under.pad(80, 9, -2, 2, 22, 27).hammer(40, 0, 0.9, 3, 1.8); })
    .sweep(150, 44, 54, { slope: 11 }, (t) => t.pad(110, 9, -2, 2, 22, 28).swing(60, 5, 1.8))
    .cannon(28, 20, 16, { half: 12, len: 52 }, (t) => t.bumper(16, -4, 1.3).bumper(16, 4, 1.3))
    .stones(6, { half: 3.8, slope: 8 }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .lap(23, 55, { slope: 10.5, out: 48 }, (t, under) => { t.piston(24, 0, 1.2, 1.4, 2); under.pad(80, 9, -2, 2, 22, 27).slider(40, 0, 0.9, 2.6, 1.8); })
    .hops(3, { half: 7.5, up: 10, across: 11, down: 3.5, slope: 10.5 })
    .sweep(170, 40, 47, { slope: 11.5 }, (t) => t.pad(130, 9, -2, 2, 24, 30).peg(84, 0, 0.6).pad(60, 9, -2, 2, 24, 30))
    .esses(40, 38, 48, 11, (t) => t.pad(100, 8, -1.5, 1.5, 22, 27).peg(56, 1, 0.6))
    .finish([{ ribbon: 'lap5', side: -1, s0: 29, s1: 37 }, { ribbon: 'lap10', side: 1, s0: 30, s1: 38 }, { ribbon: 'lap5', side: -1, s0: -1, s1: 37 }, { ribbon: 'lap10', side: 1, s0: -1, s1: 38 }]);
}
