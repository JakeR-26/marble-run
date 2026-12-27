import { Run } from './lib/run.ts';

/** Rolled the length of the high table, then off the end of it, course after course. */
export function banquet() {
  return new Run({ id: 'banquet', name: 'Just A Light Supper', blurb: 'Nineteen courses. You are the peas.', theme: 'castle', parTime: 95, way: 'lLLLLR', nerve: 3, safe: { sweep6: 0.4, lap9: 0.4 } })
    .board(56, 8, 10, (t) => t.turntable(44, 5, -2, 3.4).turntable(28, 5, 2, -3.4).peg(12, -3, 0.7).peg(12, 3, 0.7), { style: 'wood', railL: 1.6, railR: 1.6 })
    .tee({ down: 7, len: 50, style: 'metal' }, (t) => t.peg(18, -3, 0.8).peg(18, 3, 0.8))
    .dish(440, 20, { slope: 9.5, things: 6 })
    .jump(27, 8, { half: 10 }, (t) => t.turntable(20, 6, 0, 4))
    .sweep(140, 42, 57, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 20, 26).mud(70, 12, -3.6, 0, 12).slider(30, 0, 0.9, 2.8, 1.8))
    .stairs(6, { half: 7, tread: 11, down: 2.3 }, (t) => t.swing(5, 6))
    .sieve({ len: 66, rows: 4, half: 7, slope: 9, style: 'wood' }, (t) => t.bumper(50, 0, 1.6).pad(20, 8, -3, 3, 22, 26))
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.turntable(40, 5.5, -4, 4).turntable(26, 5.5, 4, -4); under.pad(100, 9, -2, 2, 22, 27).hammer(56, 0, 0.9, 3, 1.9); })
    .sink(32, 30, 40, { swirl: 1.5 })
    .belts({ swaps: 1, half: 7, slope: 11 })
    .humps(60, 12, 3, (t) => t.pad(54, 8, -3, 3, 22, 27), { left: 7.5, right: 7.5, slope: 10 })
    .finish([{ ribbon: 'lap9', side: 1, s0: 29, s1: 57 }]);
}
