import { Run } from './lib/run.ts';

/** A den that got out of hand: ladders, ropes, a slide, trapdoors and a flag on top. */
export function treehouse() {
  return new Run({ id: 'treehouse', name: 'No Grown Ups', blurb: 'The password is still the same. Nobody can remember what it is.', theme: 'jungle', parTime: 99, way: 'LRLRL', nerve: 3, safe: { sweep10: 0.4 } })
    .jump(27, 9, { half: 11 }, (t) => t.peg(16, -4, 0.8).peg(16, 4, 0.8))
    .stairs(6, { half: 6.5, tread: 11, down: 2.3, style: 'wood' }, (t) => t.swing(5, 6))
    .bridge(76, 5.5, 12, (t) => t.pad(62, 8, -2, 2, 20, 26).hammer(32, 0, 0.9, 3.6, 1.8), { waves: 2, slope: 10 })
    .tower(24, 2, { slope: 9.5, style: 'wood' }, (road, floor) => { road.pad(250, 9, -2, 2, 20, 26).slider(180, 0, 0.9, 2.6, 1.8).pad(110, 9, -2, 2, 20, 26).hammer(50, 0, 0.9, 3.2, 1.8); floor.bounce(30, 4, -11, -2, 7).bounce(18, 4, 2, 11, 7); })
    .sieve({ len: 66, rows: 5, half: 7, slope: 9 }, (t) => t.bumper(46, -3, 1.1).bumper(46, 3, 1.1).pad(14, 8, -4, 4, 22, 26))
    .tube(110, 38, (t) => t.pad(100, 10, -3, 3, 24, 29).peg(64, 0, 0.6).pad(42, 10, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .stones(7, { half: 3.8, slope: 8, style: 'wood' }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .sweep(150, 44, 56, { slope: 10.5 }, (t) => t.pad(110, 9, -2, 2, 22, 27).slider(64, 0, 0.9, 2.8, 1.8).pad(30, 8, -2, 2, 22, 27))
    .hops(3, { half: 7.5, up: 9.5, across: 10, down: 3.5, slope: 10.5 })
    .winding(9, 23, { style: 'wood' }, (t, i) => { if (i % 3 === 1) t.pad(12, 7, -2, 2, 20, 24); if (i % 3 === 2) t.peg(6, 0, 0.6); })
    .lap(26, 57, { slope: 10, out: 56 }, (t, under) => { t.bounce(38, 5, -10, -2, 7).bounce(24, 5, 2, 10, 7); under.pad(110, 9, -2, 2, 22, 27).hammer(60, 0, 0.9, 3, 1.8); })
    .finish([{ ribbon: 'tower5', side: -1, s0: 26, s1: 46 }, { ribbon: 'tower5', side: -1, s0: 166, s1: 194 }, { ribbon: 'lap13', side: 1, s0: 29, s1: 41 }, { ribbon: 'tower5', side: -1, s0: 142, s1: 150 }]);
}
