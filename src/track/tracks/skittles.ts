import { Run } from './lib/run.ts';

/** A bowling alley: lanes, pins, more pins and the ball return underneath. */
export function skittles() {
  return new Run({ id: 'skittles', name: 'Bowled Over', blurb: 'Hire shoes are compulsory. You do not have feet. Rules are rules.', theme: 'toybox', parTime: 58, way: 'LR', nerve: 0 })
    .lanes(3, 60, { w: 3.6, slope: 10 }, (t, i) => { for (let k = 0; k < 4; k++) for (let j = 0; j <= k; j++) t.peg(16 - k * 2.6, (j - k / 2) * 1.9, 0.3, 1.5); if (i !== 1) t.pad(48, 9, -2.5, 2.5, 20, 26); })
    .sweep(130, 42, 56, { slope: 10 }, (t) => t.pad(90, 9, -2, 2, 20, 26).slider(50, 0, 0.9, 2.8, 1.8))
    .pins(6, 8, { slope: 13, step: 3.4 })
    .lap(25, 57, { slope: 10.5, out: 56 }, (t, under) => { for (let k = 0; k < 4; k++) for (let j = 0; j <= k; j++) t.peg(24 - k * 3, (j - k / 2) * 3.4, 0.5, 1.8); under.pad(90, 9, -2, 2, 22, 27).hammer(44, 0, 1, 3, 1.9); })
    .stones(5, { half: 3.8 }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 20, 26); })
    .finish([{ ribbon: 'lap4', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap4', side: -1, s0: -1, s1: 41 }]);
}
