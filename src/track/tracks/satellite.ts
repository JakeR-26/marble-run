import { Run } from './lib/run.ts';

/** Swinging from orbit to orbit, dish to dish, until something finally picks you up. */
export function satellite() {
  return new Run({ id: 'satellite', name: 'Bad Reception', blurb: 'Have you tried holding it out of the window? Higher. Bit higher.', theme: 'space', parTime: 99, way: 'lLLLLR', nerve: 0, safe: { comeback11: 0.4 } })
    .board(44, 7.5, 11, (t) => t.windmill(28, -3.5, 3.4, 1.8).windmill(28, 3.5, 3.4, -1.8).pad(10, 8, -3, 3, 20, 25))
    .dish(460, 21, { slope: 9.5, things: 6 })
    .orbit(30, 1, 12, { slope: 10 }, (t) => t.pad(150, 9, -3, 3, 22, 27).hammer(100, 0, 1, 3.6, 1.8).pad(50, 9, -3, 3, 22, 27))
    .jump(28, 8, { half: 10 }, (t) => t.turntable(20, 6, 0, 4))
    .twins(23, 29, { slope: 10.5 }, (l, r) => { l.pad(110, 8, -2, 2, 22, 27).hammer(60, 0, 0.8, 2.4, 2); r.pad(140, 9, -3, 3, 22, 28).piston(80, 0, 0.8, 1.3, 2); })
    .tube(110, 36, (t) => t.pad(100, 10, -3, 3, 24, 29).pad(44, 10, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .comeback(22, 10.5, (t) => t.pad(130, 9, -2, 2, 20, 26).slider(80, 0, 0.9, 2.8, 1.9).pad(36, 9, -2, 2, 22, 27))
    .sink(34, 28, 80, { swirl: 1.5 })
    .belts({ swaps: 1, half: 7, slope: 11 })
    .finish([{ ribbon: 'comeback11', side: -1, s0: 169, s1: 189 }, { ribbon: 'funnel3', side: 1, s0: 21, s1: 41 }, { ribbon: 'funnel3', side: 1, s0: -1, s1: 41 }]);
}
