import { Run } from './lib/run.ts';

/** There and very nearly back again: bridge, bog, giant, cave, siege and the long hill home. */
export function crusade() {
  return new Run({ id: 'crusade', name: 'Sir Comes Last', blurb: 'A quest for something. It was written down. The horse ate it.', theme: 'castle', parTime: 177, way: 'RlRllrlRLl', nerve: 0, safe: { sweep3: 0.4, lap12: 0.4, comeback22: 0.4 } })
    .lanes(2, 64, { w: 4.4, slope: 10.5 }, (t, i) => { t.pad(i ? 54 : 30, 9, -3, 3, 22, 27).slider(i ? 26 : 50, 0, 1, 2.6, 1.8); })
    .bridge(80, 5.5, 12, (t) => t.pad(66, 8, -2, 2, 20, 26).hammer(36, 0, 0.9, 3.6, 1.8), { waves: 2, slope: 10 })
    .sweep(150, 46, 57, { slope: 10.5 }, (t) => t.pad(110, 9, -2, 2, 22, 27).slider(66, 0, 0.9, 2.8, 1.8).pad(30, 8, -2, 2, 22, 27))
    .board(76, 8, 12, (t) => { for (let i = 0; i < 4; i++) t.mud(68 - i * 17, 10, i % 2 ? 0 : -8, i % 2 ? 8 : 0, 11).pad(66 - i * 17, 8, i % 2 ? -6 : 2, i % 2 ? -2 : 6, 20, 26); })
    .zigzag(5, { slope: 10.5 }, (t, i) => { if (i % 2) t.bumper(8, 0, 1); else t.pad(14, 7, -2, 2, 18, 24); })
    .orbit(34, 1.25, 13, { slope: 10 }, (t) => t.pad(210, 9, -3, 3, 22, 27).slider(140, 0, 1, 3.4, 1.7).pad(70, 9, -3, 3, 22, 27))
    .tube(130, 38, (t) => t.pad(120, 10, -3, 3, 24, 29).peg(84, 0, 0.6).pad(52, 10, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .winding(9, 24, {}, (t, i) => { if (i % 3 === 1) t.pad(12, 7, -2, 2, 20, 24); if (i % 3 === 2) t.peg(6, 0, 0.6); })
    .cannon(33, 24, 28, { half: 12, len: 56 }, (t) => t.peg(32, -5, 1).peg(32, 5, 1).peg(18, 0, 1))
    .ring(72, { half: 6, slope: 8.5 }, (up, low) => { up.pad(64, 8, -3, 3, 22, 26).swing(46, 5, 1.7).pad(34, 8, -3, 3, 22, 26).swing(18, 5, 1.7, 2); low.pad(64, 8, -3, 3, 20, 25).slider(40, 0, 1.1, 6, 1.7); })
    .lap(26, 57, { slope: 10, out: 56 }, (t, under) => { t.piston(38, -5, 1.2, 1.4, 2).piston(38, 5, 1.2, 1.4, 2, 2).piston(22, 0, 1.2, 1.4, 2, 1); under.pad(110, 9, -2, 2, 22, 27).slider(60, 0, 0.9, 2.8, 1.8); })
    .terraces(4, { half: 7, len: 48, slope: 11.5 }, (t, i) => { t.pad(40, 8, -3, 3, 20, 25); if (i % 2) t.slider(22, 0, 0.9, 4, 1.8); else t.bumper(24, -3, 1).bumper(24, 3, 1); })
    .loops(2, 6, 0.6)
    .forest(70, 8, 4, { slope: 13, r: 0.6 })
    .jump(31, 12, { half: 12 }, (t) => t.windmill(18, 0, 6, 1.6))
    .comeback(23, 10.5, (t) => t.pad(136, 9, -2, 2, 22, 27).hammer(86, 0, 0.9, 3, 1.9).pad(38, 9, -2, 2, 22, 27))
    .hammers({ n: 4, half: 7, slope: 11.5 })
    .finish([{ ribbon: 'funnel6', side: 1, s0: 14, s1: 77 }, { ribbon: 'lap12', side: -1, s0: 45, s1: 61 }, { ribbon: 'funnel6', side: -1, s0: -1, s1: 93 }, { ribbon: 'funnel6', side: 1, s0: -1, s1: 77 }]);
}
