import { Run } from './lib/run.ts';

/** Bare black ledges with nothing either side, then straight down. */
export function obsidian() {
  return new Run({ id: 'obsidian', name: 'Sharp Edges', blurb: 'Volcanic glass, freshly broken. Handrails are on order.', theme: 'volcano', parTime: 52, way: 'LLRRR', nerve: 1, safe: { ledge1: 0.2, sweep3: 0.2, board6: 0.2, sweep7: 0.2 } })
    .esses(36, 38, 46, 11, (t) => t.pad(90, 8, -1.5, 1.5, 20, 26).hammer(60, 0, 0.8, 2.6, 2))
    .plunge(44, 24, (t) => t.pad(14, 9, -3, 3, 26, 32))
    .sweep(200, 46, 58, { slope: 10 }, (t) => t.pad(140, 9, -2, 2, 22, 27).piston(104, 0, 0.9, 1.4, 2).pad(60, 9, -2, 2, 22, 27))
    .loop(6)
    .lap(25, 57, { slope: 10, out: 52 }, (t, under) => { t.windmill(28, -4, 3.6, 1.8).windmill(28, 4, 3.6, -1.8); under.pad(100, 9, -2, 2, 22, 27).slider(50, 0, 0.8, 2.6, 2); })
    .board(60, 5, 10, (t) => t.hammer(46, 0, 0.9, 3.6, 2).hammer(30, 0, 0.9, 3.6, -2).mud(16, 9, -5, 0, 13).pad(14, 8, 1, 4, 22, 28), { railL: 0, railR: 0, R: 30 })
    .sweep(120, 34, 46, { slope: 10.5 }, (t) => t.pad(80, 9, -2, 2, 22, 28).hammer(40, 0, 0.9, 3.2, 2))
    .humps(56, 12, 3, (t) => t.pad(50, 8, -3, 3, 22, 27))
    .jump(29, 9, { half: 10 }, (t) => t.bumper(18, -4, 1.3).bumper(18, 4, 1.3))
    .finish([{ ribbon: 'lap5', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap5', side: -1, s0: -1, s1: 41 }]);
}
