import { Run } from './lib/run.ts';

/** Rows of dominoes that rise and fall in a wave, on every kind of floor there is. */
export function dominoes() {
  return new Run({ id: 'dominoes', name: 'Domino Effect', blurb: 'Four hundred dominoes, six hours to set up, one marble to ruin it.', theme: 'toybox', parTime: 50, way: 'RRRR', nerve: 0, safe: { sweep2: 1.6 } })
    .piano({ rows: 6, keys: 5, half: 7.5, r: 0.8, slope: 10 })
    .sweep(130, 38, 54, { slope: 9 }, (t) => t.pad(60, 8, -2, 2, 20, 25).piston(24, -1.5, 0.8, 1.4, 2.4).piston(24, 1.5, 0.8, 1.4, 2.4, 2))
    .tee({ down: 7 }, (t) => t.piston(16, -3, 0.9, 1.4, 2).piston(16, 0, 0.9, 1.4, 2, 1).piston(16, 3, 0.9, 1.4, 2, 2))
    .loop(5.5)
    .lap(24, 57, { slope: 9, out: 50 }, (t, under) => { t.piston(30, -5, 0.9, 1.4, 2.2).piston(30, 0, 0.9, 1.4, 2.2, 1).piston(30, 5, 0.9, 1.4, 2.2, 2); under.pad(80, 9, -2, 2, 22, 26).hammer(40, 0, 0.9, 3, 1.9); })
    .jump(27, 6, { half: 10 }, (t) => t.peg(20, -4, 0.5).peg(20, 4, 0.5).peg(12, 0, 0.5))
    .piano({ rows: 5, keys: 3, half: 6, speed: 2.6, r: 1.1, slope: 11, style: 'alt' })
    .finish([{ ribbon: 'lap5', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap5', side: -1, s0: -1, s1: 41 }]);
}
