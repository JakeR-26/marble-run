import { Run } from './lib/run.ts';

/** Round everything worth going round, from the hot end to the cold one. */
export function solarsystem() {
  return new Run({ id: 'solarsystem', name: 'Nine Planets', blurb: 'Eight. It is eight now. Please stop bringing it up.', theme: 'space', parTime: 119, way: 'LrRLRLlRRRLr', nerve: 6, safe: { sweep2: 0.4, lap17: 0.4 } })
    .geysers({ slope: 11, half: 8, up: 8 })
    .sweep(120, 42, 57, { slope: 10 }, (t) => t.pad(80, 9, -2, 2, 20, 26).hammer(40, 0, 0.9, 3.4, 1.8))
    .orbit(28, 1, 10, { slope: 10 }, (t) => t.pad(140, 9, -3, 3, 22, 27).slider(90, 0, 1, 3.4, 1.7).pad(44, 9, -3, 3, 22, 27))
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).piston(16, 0, 0.9, 1.4, 2))
    .board(60, 8, 11, (t) => { for (let i = 0; i < 4; i++) t.slider(50 - i * 13, i % 2 ? 2 : -2, 1.2, 5, i % 2 ? 1.7 : -1.7, i); })
    .fling(20, 10, { half: 11, boost: 28 }, (t) => t.turntable(14, 7, 0, 4))
    .orbit(38, 1, 17, { slope: 9.5 }, (t) => t.pad(200, 9, -3, 3, 22, 28).bounce(140, 4, -3, 3, 6).pad(90, 9, -3, 3, 22, 28).hammer(40, 0, 1, 3.6, 1.8))
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .loops(2, 6, 1)
    .twins(24, 30, { slope: 10.5 }, (l, r) => { l.pad(120, 8, -2, 2, 22, 27).hammer(70, 0, 0.8, 2.4, 2); r.pad(150, 9, -3, 3, 22, 28).piston(80, 0, 0.8, 1.3, 2); })
    .gusts({ n: 4, half: 7.5, slope: 10.5, push: 5 })
    .lap(27, 58, { slope: 10, out: 58 }, (t, under) => { t.windmill(40, 0, 6, 1.5).bumper(18, -5, 1.5).bumper(18, 5, 1.5); under.pad(120, 9, -2, 2, 22, 27).slider(70, 0, 0.9, 2.8, 1.8); })
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .cannon(33, 24, 28, { half: 12, len: 54 }, (t) => t.bounce(30, 4, -10, -2, 8).bounce(18, 4, 2, 10, 8))
    .islands(4, { half: 7, len: 20, gap: 5, side: 1.6 }, (t, i) => { if (i % 2) t.peg(10, 0, 0.8); })
    .trough(90, 36, (t) => t.pad(80, 8, -2, 2, 24, 29).pad(30, 8, -3, 3, 24, 29).peg(54, 0, 0.8), { waves: 2, slope: 12 })
    .finish([{ ribbon: 'funnel3', side: 1, s0: 156, s1: 172 }, { ribbon: 'funnel3', side: -1, s0: 22, s1: 90 }, { ribbon: 'funnel8', side: 1, s0: 25, s1: 41 }, { ribbon: 'lap17', side: -1, s0: 29, s1: 41 }]);
}
