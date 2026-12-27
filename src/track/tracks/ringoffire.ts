import { Run } from './lib/run.ts';

/** Four towers one after another, each a different way down the inside of the same volcano. */
export function ringoffire() {
  return new Run({ id: 'ringoffire', name: 'Ring Of Fire', blurb: 'Down, down, down, and it does indeed burn. Applications to sing it are refused.', theme: 'volcano', parTime: 194, way: 'llRrRRlLRR', nerve: 0, safe: { sweep14: 0.4 } })
    .board(50, 7.5, 11, (t) => t.bumper(36, -3, 1.2).bumper(36, 3, 1.2).spinner(16, 0, 3.4, 1.8))
    .tower(26, 2, { slope: 9.5 }, (road, floor) => { road.pad(280, 9, -2, 2, 20, 26).hammer(220, 0, 0.9, 3.4, 1.8).slider(150, 0, 0.9, 2.8, 1.8).pad(90, 9, -2, 2, 20, 26); floor.bumper(32, -5, 1.4).bumper(32, 5, 1.4).bumper(18, 0, 1.4); })
    .jump(28, 8, { half: 10 }, (t) => t.piston(18, -4, 1, 1.4, 2).piston(18, 4, 1, 1.4, 2, 2))
    .braid([{}, {}, {}], { len: 210, down: 35 }, ([a, c, e], hub) => { a.pad(120, 10, -3, 3, 22, 28); c.mud(140, 12, -3, 0, 12).hammer(80, 0, 0.8, 2.6, 1.9); e.pad(140, 9, -2, 2, 22, 27).bounce(70, 4, -3, 3, 6); hub.swing(10, 8, 1.6); })
    .tower(20, 2.5, { slope: 10, style: 'metal' }, (road, floor) => { road.piston(260, 1, 0.9, 1.4, 2).pad(210, 9, -2, 2, 20, 25).piston(150, -1, 0.9, 1.4, 2, 2).pad(90, 9, -2, 2, 20, 25).hammer(40, 0, 0.9, 3, 1.9); floor.turntable(24, 7, 0, 4); })
    .hammers({ n: 5, half: 6.5, slope: 11 })
    .loops(2, 5.5, 1)
    .sweep(170, 44, 57, { slope: 10 }, (t) => t.pad(120, 9, -2, 2, 20, 26).mud(84, 12, -3.6, 0, 12).pad(44, 9, -2, 2, 20, 26))
    .geysers({ slope: 10.5, half: 8, up: 8 })
    .sink(38, 32, 80, { swirl: 1.5 })
    .trough(90, 34, (t) => t.pad(80, 8, -2, 2, 22, 27).slider(50, 0, 0.9, 3, 1.8).pad(24, 8, -3, 3, 22, 27), { waves: 2, slope: 11 })
    .sieve({ len: 76, rows: 5, half: 7, slope: 9 }, (t) => t.piston(60, -4, 1, 1.4, 2).piston(60, 4, 1, 1.4, 2, 2).pad(26, 8, -3, 3, 22, 26))
    .lap(27, 58, { slope: 10, out: 58 }, (t, under) => { t.windmill(38, -4, 3.6, 1.7).windmill(38, 4, 3.6, -1.7).windmill(18, 0, 4.6, 1.7); under.pad(120, 9, -2, 2, 22, 27).slider(70, 0, 0.9, 2.6, 1.9); })
    .cannon(32, 22, 26, { half: 12, len: 54 }, (t) => t.bumper(28, -5, 1.4).bumper(28, 5, 1.4).turntable(14, 6, 0, 4))
    .screw(560, 20, { slope: 11.5, pads: 3 })
    .humps(66, 12, 3, (t) => t.pad(60, 8, -3, 3, 22, 27))
    .tower(24, 1.5, { slope: 10.5, style: 'wood' }, (road, floor) => { road.hammer(170, 0, 0.9, 3.2, 1.9).pad(110, 9, -2, 2, 20, 26).hammer(50, 0, 0.9, 3.2, -1.9); floor.slider(24, 0, 1.4, 8, 1.7); })
    .crossing({ n: 4, half: 7.5, slope: 11 })
    .finish([{ ribbon: 'tower2', side: -1, s0: 9, s1: 165 }, { ribbon: 'tower9', side: -1, s0: 9, s1: 101 }, { ribbon: 'tower2', side: -1, s0: 177, s1: 213 }, { ribbon: 'tower25', side: 1, s0: 30, s1: 74 }]);
}
