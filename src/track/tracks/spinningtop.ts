import { Run } from './lib/run.ts';

/** Nothing on it goes straight for long: towers, turntables, dishes and tops. */
export function spinningtop() {
  return new Run({ id: 'spinningtop', name: 'Dizzy Spell', blurb: 'Everything in this room goes round. Lie down until it stops, then lie down again.', theme: 'toybox', parTime: 138, way: 'lLLLLR', nerve: 0 })
    .discs({ n: 4, r: 5, half: 7.5, slope: 10, spin: 3 })
    .tower(24, 2, { slope: 9 }, (road, floor) => { road.hammer(230, 0, 0.9, 3.4, 1.9).pad(180, 9, -3, 1, 20, 25).spinner(120, 0, 2.4, 1.8).pad(60, 9, -2, 2, 20, 25); floor.turntable(24, 7, 0, 4); })
    .sweep(120, 40, 57, { slope: 10 }, (t) => t.spinner(70, 0.5, 2.6, 1.9).pad(30, 8, -2, 2, 22, 26))
    .mills({ n: 4, half: 7.5, slope: 11, blade: 3.6 })
    .screw(720, 18, { slope: 11, pads: 3 })
    .fling(15, 7, { half: 10, slope: 14 }, (t) => t.turntable(8, 6, 0, -4))
    .dish(420, 24, { slope: 9, things: 6 })
    .jump(28, 8, { half: 10, run: 40 }, (t) => t.turntable(26, 6.5, -2, 3).bumper(8, 4, 1.2))
    .twins(22, 27, { slope: 10 }, (l, r) => { l.pad(100, 8, -2, 2, 22, 26).hammer(60, 0, 0.8, 2.4, 2); r.pad(120, 9, -3, 3, 22, 27); })
    .board(60, 8, 11, (t) => t.spinner(48, -4, 3, 1.7).spinner(48, 4, 3, -1.7).bumper(32, 0, 1.4).peg(16, -4, 0.8).peg(16, 4, 0.8))
    .sink(34, 28, 70, { swirl: 1.5 })
    .lap(25, 58, { slope: 9, out: 54 }, (t, under) => { t.turntable(28, 7, 0, -4); under.pad(100, 9, -2, 2, 22, 26).hammer(50, 0, 0.9, 3, 2); })
    .mills({ n: 3, half: 7, slope: 11, blade: 4.4, off: 2, speed: 1.8 })
    .finish([{ ribbon: 'tower2', side: -1, s0: 18, s1: 62 }, { ribbon: 'tower2', side: -1, s0: 166, s1: 194 }, { ribbon: 'lap19', side: -1, s0: 29, s1: 41 }, { ribbon: 'tower2', side: -1, s0: 142, s1: 150 }]);
}
