import { Run } from './lib/run.ts';

/** A board game: rows of squares run to and fro one under another, with glass snakes between them. */
export function snakes() {
  return new Run({ id: 'snakes', name: 'Snakes And Ladders', blurb: 'Somebody sat on the dice, so everybody goes at once. Down is still winning.', theme: 'toybox', parTime: 100, way: 'LRRRR', nerve: 0 })
    .board(46, 7.5, 11, (t) => t.bumper(34, -4, 1).bumper(34, 4, 1).turntable(16, 5, 0, 3))
    .terraces(4, { half: 7, len: 50 }, (t, i) => { if (i % 2) t.piston(36, -3, 0.9, 1.3, 2).piston(24, 3, 0.9, 1.3, 2, 2).peg(12, 0, 0.5); else t.pad(40, 8, -3, 3, 18, 22).slider(18, 0, 0.9, 3.5, 1.7); })
    .tube(100, 34, (t) => t.pad(90, 10, -3, 3, 22, 27).pad(40, 10, -3, 3, 22, 27), { waves: 2, slope: 12 })
    .stairs(6, { half: 6.5, tread: 10, down: 2 }, (t) => t.swing(5, 6))
    .screw(500, 20, { slope: 11 })
    .discs({ n: 3, r: 5.5, half: 8, slope: 9 })
    .sweep(150, 42, 56, { slope: 9 }, (t) => t.hammer(90, 0, 0.9, 3.4, 1.8).pad(50, 9, -2, 2, 22, 26))
    .trough(80, 34, (t) => t.pad(70, 8, -2, 2, 20, 26).peg(44, 2, 0.6).peg(26, -2, 0.6).pad(18, 8, -3, 3, 22, 28), { waves: 2, slope: 11 })
    .crossing({ n: 4, half: 7, slope: 11 })
    .split(120, 18, { x: -17, down: 9, fn: (t) => { t.pad(9, 8, -2, 2, 24, 28); } }, { x: 15, down: 10, shape: { R: 2.3, left: 7.2, right: 7.2 }, style: 'glass' }, (t) => t.peg(1, 0, 0.5))
    .pinball({ pairs: 1, half: 7.5, slope: 12 })
    .finish([{ ribbon: 'terrace3', side: -1, s0: 37, s1: 49 }, { ribbon: 'terrace4', side: 1, s0: 37, s1: 49 }, { ribbon: 'terrace2', side: 1, s0: 37, s1: 49 }, { ribbon: 'terrace2', side: 1, s0: -1, s1: 49 }]);
}
