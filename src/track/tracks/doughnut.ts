import { Run } from './lib/run.ts';

/** A ring doughnut: round the outside, and then the middle. */
export function doughnut() {
  return new Run({ id: 'doughnut', name: 'Hole In One', blurb: 'Jam at one end, regret at the other.', theme: 'candy', parTime: 80, way: 'LLlLr', nerve: 6, safe: { sweep6: 0.4, ledge7: 0.4, lap8Under: 1.6 } })
    .discs({ n: 2, r: 5.5, half: 8, slope: 12, spin: 2.2 })
    .funnel(32, 32, 1, { slope: 10, R: 8 }, (t) => t.pad(150, 9, -3, 3, 22, 27).bumper(100, 0, 1.1).pad(50, 9, -3, 3, 22, 27))
    .sink(34, 28, 60, { swirl: 1.5 })
    .holes(3, { half: 7, slope: 9 }, (up) => up.pad(8, 7, -3, 3, 22, 26))
    .sweep(170, 40, 47, { slope: 11.5 }, (t) => t.pad(130, 9, -2, 2, 24, 30).peg(84, 0, 0.6).pad(60, 9, -2, 2, 24, 30))
    .esses(36, 40, 50, 11, (t) => t.pad(90, 8, -1.5, 1.5, 20, 26).peg(50, 1, 0.5))
    .lap(23, 56, { slope: 10.5, out: 48 }, (t, under) => { t.bumper(26, -4, 1.4).bumper(26, 4, 1.4); under.pad(80, 9, -2, 2, 22, 26).slider(40, 0, 0.9, 2.6, 1.8); })
    .finish([{ ribbon: 'funnel2', side: -1, s0: 10, s1: 77 }, { ribbon: 'funnel2', side: 1, s0: 21, s1: 85 }, { ribbon: 'funnel2', side: 1, s0: 255, s1: 271 }, { ribbon: 'funnel2', side: -1, s0: 247, s1: 271 }]);
}
