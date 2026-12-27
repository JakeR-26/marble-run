import { Run } from './lib/run.ts';

/** Everything in the canopy happens twice, and the second time it is ready for you. */
export function parrots() {
  return new Run({ id: 'parrots', name: 'Who Is A Pretty Boy', blurb: 'It repeats everything it hears. It has heard you fall off this bit before.', theme: 'jungle', parTime: 81, way: 'LRRLRLLRL', nerve: -3, safe: { sweep2: 0.4, sweep9: 0.4 } })
    .hops(2, { half: 7.5, up: 9, slope: 10 })
    .sweep(120, 40, 57, { slope: 10 }, (t) => t.pad(80, 9, -2, 2, 20, 26).hammer(40, 0, 0.9, 3.4, 1.8))
    .board(54, 8, 11, (t) => t.bumper(42, -4, 1.4).bumper(42, 4, 1.4).spinner(22, 0, 4, 1.8))
    .loop(5.5)
    .jump(28, 8, { half: 10 }, (t) => t.bounce(20, 4, -8, 0, 8).bounce(10, 4, 0, 8, 8))
    .screw(460, 20, { slope: 11.5 })
    .hops(4, { half: 7.5, up: 10, across: 11, down: 3.5, slope: 10 })
    .sweep(180, 46, 58, { slope: 10 }, (t) => t.pad(140, 9, -2, 2, 22, 27).hammer(94, 0, 0.9, 3.4, 1.8).slider(50, 0, 0.9, 2.8, 1.9))
    .mills({ n: 4, half: 7.5, slope: 11 })
    .loops(2, 6.5, 1)
    .lap(26, 58, { slope: 10, out: 56 }, (t, under) => { t.bumper(44, -5, 1.6).bumper(44, 5, 1.6).spinner(20, 0, 6, 1.7); under.pad(110, 9, -2, 2, 22, 27).hammer(60, 0, 1, 3, 1.8); })
    .cannon(32, 22, 24, { half: 12, len: 54 }, (t) => t.bounce(32, 4, -10, 0, 8).bounce(18, 4, 0, 10, 8))
    .trough(90, 36, (t) => t.pad(80, 8, -2, 2, 24, 29).pad(30, 8, -3, 3, 24, 29).slider(54, 0, 0.9, 3, 1.8), { waves: 2, slope: 12 })
    .gusts({ n: 3, half: 7.5, slope: 10.5, push: 5 })
    .finish([{ ribbon: 'lap13', side: 1, s0: 29, s1: 41 }]);
}
