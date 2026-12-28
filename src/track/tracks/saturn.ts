import { Run } from './lib/run.ts';

/** Round and round the rings, each one lower, tighter and more crowded. */
export function saturn() {
  return new Run({ id: 'saturn', name: 'Put A Ring On It', blurb: 'It is only ice and gravel, but it does look expensive.', theme: 'space', parTime: 119, way: 'lllrlRlr', nerve: 6, safe: { ring2: 0.4, ring2Under: 0.4, sweep8: 0.4, lap13: 0.4 } })
    .orbit(42, 1, 16, { slope: 9.5 }, (t) => t.pad(230, 9, -3, 3, 22, 27).slider(160, 0, 1, 3.4, 1.7).pad(90, 9, -3, 3, 22, 27).peg(40, 0, 0.7))
    .ring(66, { half: 6, slope: 8.5, style: 'glass' }, (up, low) => { up.pad(58, 8, -3, 3, 22, 26).bumper(38, 0, 1.2).pad(14, 8, -3, 3, 22, 27); low.slider(56, 0, 1.1, 6, 1.7).slider(36, 0, 1.1, 6, -1.7); })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .orbit(33, 1.25, 13, { slope: 10 }, (t) => t.pad(200, 9, -3, 3, 22, 27).bumper(140, 0, 1.1).pad(80, 9, -3, 3, 22, 27).slider(40, 0, 1, 3.4, 1.8))
    .fling(20, 10, { half: 11, boost: 28 }, (t) => t.peg(14, -5, 0.8).peg(14, 5, 0.8).peg(6, 0, 0.8))
    .lanes(3, 70, { w: 3.5, slope: 10.5 }, (t, i) => { t.pad(60 - i * 8, 9, -2.4, 2.4, 22, 28).slider(38 - i * 6, 0, 0.8, 2, 1.9, i).pad(18, 8, -2.4, 2.4, 22, 28); })
    .sweep(150, 46, 57, { slope: 10.5 }, (t) => t.pad(110, 9, -2, 2, 22, 27).hammer(66, 0, 0.9, 3.4, 1.8).pad(30, 8, -2, 2, 22, 27))
    .tower(26, 2.25, { slope: 9.5, style: 'glass' }, (road, floor) => { road.pad(310, 9, -2, 2, 20, 26).slider(240, 0, 0.9, 2.6, 1.8).pad(170, 9, -2, 2, 20, 26).hammer(110, 0, 0.9, 3.2, 1.8).pad(50, 9, -2, 2, 20, 26); floor.turntable(28, 8, 0, 3); })
    .loops(2, 6, 0.6)
    .lap(26, 57, { slope: 10, out: 56 }, (t, under) => { t.spinner(38, -4, 3.4, 1.9).spinner(38, 4, 3.4, -1.9).bumper(18, 0, 1.4); under.pad(110, 9, -2, 2, 22, 27).slider(60, 0, 0.9, 2.8, 1.8); })
    .crossing({ n: 3, half: 7.5, slope: 11.5 })
    .finish([{ ribbon: 'funnel1', side: 1, s0: 26, s1: 78 }, { ribbon: 'funnel4', side: -1, s0: 10, s1: 77 }, { ribbon: 'tower9', side: -1, s0: 17, s1: 93 }, { ribbon: 'tower9', side: -1, s0: 181, s1: 253 }]);
}
