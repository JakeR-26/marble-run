import { Run } from './lib/run.ts';

/** Spun sugar: spirals winding in, spirals winding out, and a pair of threads that never quite touch. */
export function candyfloss() {
  return new Run({ id: 'candyfloss', name: 'Candy Floss', blurb: 'Nine parts air, one part regret, all of it on a stick.', theme: 'candy', parTime: 71, way: 'lLL', nerve: 0 })
    .belts({ swaps: 1, half: 6.5, slope: 10 })
    .funnel(44, 16, 1.7, { slope: 8, slope1: 11 }, (t, k) => t.pad(300, 9, -3, 3, 22, 27).hammer(240, 0, 1, 3.8, 1.9).pad(180, 9, -3, 3, 22, 27).bounce(120, 4, -3, 3, 6).slider(60, k, 0.9, 2.6, 1.9))
    .plunge(34, 14, (t) => t.pad(12, 9, -3, 3, 26, 30))
    .twins(24, 30, { slope: 10 }, (l, r) => { l.pad(120, 8, -2, 2, 22, 26).hammer(70, 0, 0.8, 2.6, 2); r.pad(150, 9, -3, 3, 22, 27).piston(80, 0, 0.8, 1.2, 2); })
    .mills({ n: 3, half: 7, slope: 11 })
    .funnel(16, 38, 1.4, { slope: 10, slope1: 8, wall: 7, dip: [9, 5] }, (t) => t.pad(200, 9, -3, 3, 22, 27).bounce(140, 4, -2, 4, 6).hammer(80, 0, 1, 3.6, -1.9))
    .fling(16, 7, { half: 10 }, (t) => t.bumper(14, -4, 1.2).bumper(14, 4, 1.2).bumper(5, 0, 1.2))
    .humps(60, 11, 3, (t) => t.pad(54, 8, -3, 3, 22, 26))
    .discs({ n: 3, r: 5, half: 7.5, slope: 10 })
    .finish([{ ribbon: 'funnel9', side: 1, s0: 53, s1: 73 }, { ribbon: 'funnel2', side: -1, s0: 209, s1: 225 }, { ribbon: 'funnel2', side: 1, s0: 233, s1: 241 }, { ribbon: 'funnel9', side: 1, s0: 17, s1: 33 }]);
}
