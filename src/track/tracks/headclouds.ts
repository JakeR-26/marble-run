import { Run } from './lib/run.ts';

/** Cloud to cloud from the top of the sky to the bottom, every crossing done a different way. */
export function headclouds() {
  return new Run({ id: 'headclouds', name: 'Head In The Clouds', blurb: 'A long way up with nothing to do but think about the long way down.', theme: 'sky', parTime: 170, way: 'LLrRlRLLRRrrLL', nerve: 0, safe: { island2_4: 0.4, ledge24: 0.4, lap25: 0.4 } })
    .islands(5, { half: 7, len: 22, gap: 5, side: 2 }, (t, i) => { if (i === 1) t.bumper(10, 0, 1.3); if (i === 3) t.spinner(10, 0, 3, 1.8); })
    .sweep(150, 46, 57, { slope: 10 }, (t) => t.pad(110, 9, -2, 2, 20, 26).hammer(60, 0, 0.9, 3.4, 1.8))
    .fling(18, 8, { half: 11 }, (t) => t.turntable(8, 6, 0, 4))
    .bridge(96, 5.5, 10, (t) => t.swing(64, 5.5, 1.7).swing(28, 5.5, 1.7, 2), { waves: 2, railL: 0.4, railR: 0.4 })
    .loops(2, 5.5, 1)
    .hops(4, { half: 7.5, up: 10, across: 11, down: 3.5, slope: 9.5 })
    .tower(25, 2, { slope: 9.5, style: 'glass' }, (road, floor) => { road.pad(260, 9, -2, 2, 20, 26).spinner(200, 0, 2.6, 1.8).pad(130, 9, -2, 2, 20, 26).hammer(70, 0, 0.9, 3.2, 1.9); floor.windmill(28, -5, 4, 1.7).windmill(28, 5, 4, -1.7); })
    .jump(31, 12, { half: 11 }, (t) => t.wind(30, 24, 7))
    .gusts({ n: 4, half: 7.5, slope: 10, push: 5 })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .braid([{}, { shape: { R: 9, left: 3.4, right: 3.4, railL: 0, railR: 0 } }, {}], { len: 220, down: 36 }, ([a, c, e], hub) => { a.pad(120, 10, -3, 3, 22, 28); c.pad(140, 8, -1.5, 1.5, 20, 25); e.pad(150, 9, -2, 2, 22, 27).hammer(80, 0, 0.8, 2.4, 1.9); hub.bumper(12, -4, 1.3).bumper(12, 4, 1.3); })
    .funnel(44, 22, 1.5, { slope: 8.5, slope1: 11, wall: 8, dip: [6, 5] }, (t) => t.pad(260, 9, -3, 3, 22, 28).slider(190, 0, 1, 3.4, 1.7).pad(120, 9, -3, 3, 22, 28).bounce(60, 4, -3, 3, 6))
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .cannon(33, 24, 28, { half: 12, len: 54 }, (t) => t.piston(28, -6, 1.1, 1.5, 2).piston(28, 0, 1.1, 1.5, 2, 1).piston(28, 6, 1.1, 1.5, 2, 2))
    .mills({ n: 4, half: 7.5, slope: 11 })
    .esses(36, 42, 53, 10, (t) => t.pad(100, 8, -1.5, 1.5, 20, 26).wind(60, 14, 4))
    .lap(27, 58, { slope: 10, out: 58 }, (t, under) => { t.bounce(36, 5, -10, 0, 8).bounce(20, 5, 0, 10, 8); under.pad(120, 9, -2, 2, 22, 27).slider(70, 0, 0.9, 2.6, 1.9); })
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).piston(16, 0, 0.9, 1.4, 2))
    .fling(22, 12, { half: 12, boost: 30 }, (t) => t.bumper(14, -5, 1.4).bumper(14, 0, 1.4).bumper(14, 5, 1.4))
    .screw(420, 24, { slope: 11 })
    .islands(6, { half: 6, len: 17, gap: 6, side: 1.6, down: 2.6 }, (t, i) => { if (i % 3 === 1) t.pad(12, 6, -3, 3, 18, 23); })
    .crossing({ n: 3, half: 7.5, slope: 11 })
    .finish([{ ribbon: 'tower10', side: -1, s0: 137, s1: 205 }, { ribbon: 'ledge24', side: -1, s0: 57, s1: 77 }, { ribbon: 'tower10', side: -1, s0: 25, s1: 53 }, { ribbon: 'ledge24', side: 1, s0: 57, s1: 65 }]);
}
