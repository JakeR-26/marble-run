import { Run } from './lib/run.ts';

/** The inside of a vending machine: spirals that push, flaps that drop and a slot at the bottom. */
export function vending() {
  return new Run({ id: 'vending', name: 'Exact Change Only', blurb: 'D7 is the crisps. D7 has always been stuck. Everyone presses D7.', theme: 'neon', parTime: 83, way: 'RLLRLR', nerve: 0 })
    .belts({ swaps: 2, half: 7, slope: 10 })
    .sieve({ len: 72, rows: 5, half: 7, slope: 9, style: 'glass' }, (t) => t.bumper(58, -4, 1.2).bumper(58, 4, 1.2).pad(24, 8, -3, 3, 22, 27))
    .screw(540, 19, { slope: 11, pads: 2 })
    .jump(27, 7, { half: 10 }, (t) => t.piston(16, -3, 0.9, 1.4, 2.2).piston(16, 3, 0.9, 1.4, 2.2, 2))
    .pinball({ pairs: 2, half: 8, slope: 12 })
    .sweep(130, 40, 57, { slope: 10 }, (t) => t.belt(100, 16, 0, 4, 28).belt(100, 16, -4, 0, 10).pad(44, 8, -2, 2, 22, 27))
    .stairs(6, { half: 6.5, tread: 10, down: 2.2 }, (t) => t.swing(5, 6))
    .sieve({ len: 60, rows: 4, half: 7, slope: 9, style: 'metal' }, (t) => t.slider(46, 0, 1.1, 5, 1.7).pad(18, 8, -3, 3, 22, 27))
    .lap(24, 57, { slope: 10, out: 50 }, (t, under) => { t.bumper(26, -4, 1.3).bumper(26, 4, 1.3); under.pad(80, 9, -2, 2, 22, 26); })
    .trough(60, 26, (t) => t.pad(50, 8, -2, 2, 20, 25).peg(26, 0, 0.7), { slope: 9 })
    .bend(120, 40, { half: 6 }, (t) => t.pad(70, 9, -2, 2, 20, 26).hammer(50, 0, 0.9, 3, 1.9).pad(30, 9, -2, 2, 22, 27))
    .jump(27, 8, { half: 10 }, (t) => t.bounce(20, 4, -5, 5, 7))
    .tolls({ slope: 10.5 })
    .finish([{ ribbon: 'lap10', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap10', side: -1, s0: -1, s1: 41 }]);
}
