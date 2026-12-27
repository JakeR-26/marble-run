import { Run } from './lib/run.ts';

/** A machine with something wrong in it: the same pieces keep coming back, bigger, faster or the wrong way round. */
export function glitch() {
  return new Run({ id: 'glitch', name: 'Have You Tried', blurb: 'Turning it off and on again. Yes. Everyone has tried that. Next caller.', theme: 'neon', parTime: 168, way: 'LlrllRLRLrlRR', nerve: 0, safe: { sweep2: 0.4 } })
    .mills({ n: 3, half: 7, slope: 11 })
    .sweep(120, 40, 56, { slope: 10 }, (t) => t.pad(80, 9, -2, 2, 20, 26).hammer(40, 0, 0.9, 3.2, 1.9))
    .loop(5.5)
    .sieve({ len: 70, rows: 5, half: 7, slope: 9, style: 'glass' }, (t) => t.piston(56, -4, 1, 1.4, 2).piston(56, 4, 1, 1.4, 2, 2).pad(24, 8, -3, 3, 22, 26))
    .tower(22, 2, { slope: 9.5, style: 'metal' }, (road, floor) => { road.pad(220, 9, -2, 2, 20, 25).piston(160, 1, 0.9, 1.4, 2).pad(100, 9, -2, 2, 20, 25).hammer(46, 0, 0.9, 3, 1.9); floor.spinner(26, 0, 5, 1.7); })
    .discs({ n: 4, r: 5.5, half: 8, slope: 10, spin: 3 })
    .braid([{ style: 'glass' }, {}, { style: 'metal' }], { len: 220, down: 37 }, ([a, c, e], hub) => { a.pad(120, 10, -3, 3, 22, 28); c.hammer(150, 0, 0.8, 2.6, 2).hammer(90, 0, 0.8, 2.6, -2); e.pad(150, 9, -2, 2, 22, 27).bounce(80, 4, -3, 3, 6); hub.windmill(12, -4, 3.6, 1.8).windmill(12, 4, 3.6, -1.8); })
    .loops(2, 6, 1)
    .bend(130, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .gusts({ n: 4, half: 7.5, slope: 10, push: 5 })
    .lap(26, 58, { slope: 10, out: 56 }, (t, under) => { t.belt(48, 34, -10, 0, 28).belt(48, 34, 0, 10, 8); under.pad(110, 9, -2, 2, 22, 27).slider(60, 0, 0.9, 2.6, 1.9); })
    .sieve({ len: 80, rows: 6, half: 8, slope: 9 }, (t) => t.slider(68, 0, 1.1, 6, 1.7).slider(46, 0, 1.1, 6, -1.7).pad(26, 8, -3, 3, 22, 27))
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .cannon(30, 21, 22, { half: 11, len: 52 }, (t) => t.bounce(26, 4, -9, -2, 8).bounce(16, 4, 2, 9, 8))
    .screw(600, 20, { slope: 11.5, pads: 3 })
    .mills({ n: 4, half: 8, slope: 11, speed: 2, blade: 4.4 })
    .tower(26, 2, { slope: 10 }, (road, floor) => { road.hammer(260, 0, 0.9, 3.4, 1.9).pad(200, 9, -2, 2, 20, 26).slider(130, 0, 0.9, 2.8, 1.8).pad(60, 9, -2, 2, 20, 26); floor.turntable(32, 7, -4, 4).turntable(18, 7, 4, -4); })
    .fling(20, 10, { half: 11, boost: 28 }, (t) => t.bumper(12, -4.5, 1.3).bumper(12, 4.5, 1.3))
    .pinball({ pairs: 3, half: 8, slope: 12 })
    .trough(90, 34, (t) => t.pad(80, 8, -2, 2, 22, 28).pad(30, 8, -3, 3, 22, 28).peg(54, 0, 0.7), { waves: 2, slope: 11 })
    .loop(7)
    .crossing({ n: 4, half: 7.5, slope: 11 })
    .finish([{ ribbon: 'gusts14', side: -1, s0: 74, s1: 86 }, { ribbon: 'gusts14', side: 1, s0: 42, s1: 62 }, { ribbon: 'lap15', side: -1, s0: 2, s1: 10 }, { ribbon: 'tower22', side: -1, s0: 9, s1: 53 }]);
}
