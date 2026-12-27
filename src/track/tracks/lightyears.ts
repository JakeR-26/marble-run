import { Run } from './lib/run.ts';

/** The longest drive there is, in every kind of gravity on the map. */
export function lightyears() {
  return new Run({ id: 'lightyears', name: 'The Scenic Route', blurb: 'Four light years, two service stations, and somebody needs the toilet.', theme: 'space', parTime: 198, way: 'RLLRLrlRRRllLL', nerve: 3, safe: { sweep16: 0.4, lap22: 0.4, comeback26: 0.4 } })
    .belts({ swaps: 2, half: 7, slope: 10.5 })
    .loop(6)
    .sweep(170, 46, 58, { slope: 10 }, (t) => t.pad(130, 9, -2, 2, 22, 27).hammer(80, 0, 0.9, 3.4, 1.8).pad(36, 9, -2, 2, 22, 27))
    .board(60, 8, 11, (t) => t.bumper(48, -4, 1.4).bumper(48, 4, 1.4).turntable(28, 6.5, 0, 4).peg(12, -4, 0.8).peg(12, 4, 0.8))
    .tower(27, 2, { slope: 9.5, style: 'metal' }, (road, floor) => { road.pad(290, 9, -2, 2, 20, 26).slider(230, 0, 0.9, 2.8, 1.8).pad(150, 9, -2, 2, 20, 26).hammer(80, 0, 0.9, 3.4, 1.9); floor.spinner(34, -4, 3.6, 1.7).spinner(34, 4, 3.6, -1.7); })
    .cannon(30, 21, 20, { half: 11, len: 52 }, (t) => t.bounce(26, 4, -9, -1, 8).bounce(16, 4, 1, 9, 8))
    .orbit(34, 1.1, 14, { slope: 9.5 }, (t) => t.pad(190, 9, -3, 3, 22, 28).slider(130, 0, 1.2, 3.6, 1.6).pad(60, 9, -3, 3, 22, 28))
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .mills({ n: 4, half: 7.5, slope: 11 })
    .braid([{}, {}, {}], { len: 230, down: 38, over: 1 }, ([a, c, e], hub) => { a.pad(130, 10, -3, 3, 22, 28); c.hammer(150, 0, 0.8, 2.6, 1.9).hammer(90, 0, 0.8, 2.6, -1.9); e.pad(150, 9, -2, 2, 22, 27).bounce(80, 4, -3, 3, 6); hub.turntable(16, 5, -4, 4).turntable(16, 5, 4, -4); })
    .plunge(48, 26, (t) => t.pad(14, 9, -3, 3, 26, 33))
    .sweep(120, 44, 57, { slope: 10 }, (t) => t.pad(80, 9, -2, 2, 22, 27).slider(40, 0, 0.9, 2.8, 1.9))
    .screw(560, 21, { slope: 11.5, pads: 3 })
    .fling(21, 11, { half: 12, boost: 28 }, (t) => t.bumper(14, -5, 1.4).bumper(14, 0, 1.4).bumper(14, 5, 1.4))
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .geysers({ slope: 11, half: 8, up: 8 })
    .lap(28, 58, { slope: 10, out: 60 }, (t, under) => { t.slider(44, 0, 1.6, 7, 1.6).slider(22, 0, 1.6, 7, -1.6); under.pad(120, 9, -2, 2, 22, 27).hammer(66, 0, 1, 3, 1.8); })
    .sink(38, 32, 90, { swirl: 1.5 })
    .humps(70, 12, 3, (t) => t.pad(64, 8, -3, 3, 22, 27), { left: 7.5, right: 7.5 })
    .comeback(23, 10.5, (t) => t.pad(140, 9, -2, 2, 20, 26).piston(96, 1, 0.9, 1.4, 2).piston(80, -1, 0.9, 1.4, 2, 2).pad(40, 9, -2, 2, 22, 27))
    .loops(2, 6.5, 1)
    .crossing({ n: 4, half: 7.5, slope: 11 })
    .finish([{ ribbon: 'tower5', side: 1, s0: 10, s1: 94 }, { ribbon: 'lap22', side: -1, s0: 21, s1: 41 }, { ribbon: 'sweep16', side: 1, s0: 62, s1: 86 }, { ribbon: 'tower5', side: 1, s0: 182, s1: 222 }]);
}
