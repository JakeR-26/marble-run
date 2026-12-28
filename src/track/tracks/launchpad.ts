import { Run } from './lib/run.ts';

/** Down the gantry, along the crawler and up, very briefly. */
export function launchpad() {
  return new Run({ id: 'launchpad', name: 'T Minus A Bit', blurb: 'There are ten steps in the countdown and we have lost four of them.', theme: 'space', parTime: 78, way: 'LLLrRl', nerve: 6, safe: { sweep5: 0.4 } })
    .winding(9, 23, { style: 'metal' }, (t, i) => { if (i % 3 === 1) t.pad(12, 7, -2, 2, 20, 24); if (i % 3 === 2) t.piston(6, 0, 0.9, 1.3, 2, i); })
    .belts({ swaps: 2, half: 7, slope: 10.5 })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .stones(6, { half: 3.8, slope: 8, style: 'metal' }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .sweep(150, 44, 56, { slope: 10.5 }, (t) => t.pad(110, 9, -2, 2, 22, 27).slider(64, 0, 0.9, 2.8, 1.8).pad(30, 8, -2, 2, 22, 27))
    .crossing({ n: 4, half: 7.5, slope: 11.5 })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.bumper(36, -5, 1.4).bumper(36, 5, 1.4).peg(22, 0, 1); under.pad(100, 9, -2, 2, 22, 27).hammer(50, 0, 0.9, 3, 1.8); })
    .loop(6)
    .cannon(36, 28, 30, { half: 13, len: 60 }, (t) => t.peg(38, -6, 1).peg(38, 6, 1).peg(26, 0, 1).pad(14, 8, -4, 4, 22, 28))
    .finish([{ ribbon: 'lap7', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap7', side: -1, s0: -1, s1: 41 }]);
}
