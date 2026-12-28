import { Run } from './lib/run.ts';

/** In one end and out of the other, over and over, and never the end you thought. */
export function wormhole() {
  return new Run({ id: 'wormhole', name: 'Lost In Transit', blurb: 'You have arrived. We are not saying where.', theme: 'space', parTime: 106, way: 'LLLrRlRR', nerve: -3, safe: { sweep8: 0.4, lap12Under: 1.6 } })
    .board(30, 6.5, 10, (t) => t.pad(20, 8, -3, 3, 20, 25))
    .sink(36, 30, 70, { swirl: 1.5 })
    .tube(120, 40, (t) => t.pad(110, 10, -3, 3, 24, 30).peg(74, 0, 0.6).pad(44, 10, -3, 3, 24, 30), { waves: 2, slope: 12 })
    .ring(62, { half: 6, slope: 8.5, style: 'glass' }, (up, low) => { up.pad(52, 8, -3, 3, 22, 26).turntable(34, 5, 0, 3).pad(12, 8, -3, 3, 22, 27); low.pad(60, 8, -3, 3, 20, 25); })
    .screw(500, 21, { slope: 11.5, pads: 3 })
    .holes(4, { half: 7, slope: 9, style: 'metal', low: 'glass' }, (up) => up.pad(60, 8, -3, 3, 20, 25).pad(8, 7, -3, 3, 22, 27))
    .sweep(160, 46, 56, { slope: 10.5 }, (t) => t.pad(120, 9, -2, 2, 22, 27).hammer(70, 0, 0.9, 3.4, 1.8).pad(32, 8, -2, 2, 22, 27))
    .loops(2, 5.5, 0.7)
    .funnel(36, 18, 1.5, { slope: 10 }, (t) => t.pad(180, 9, -3, 3, 22, 27).slider(110, 0, 1, 3.4, 1.8).pad(50, 9, -3, 3, 22, 27))
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.turntable(36, 7, 0, 3.4).bumper(14, 0, 1.4); under.pad(100, 9, -2, 2, 22, 27).slider(50, 0, 0.9, 2.8, 1.8); })
    .finish([{ ribbon: 'funnel11', side: 1, s0: 136, s1: 161 }, { ribbon: 'funnel11', side: -1, s0: 169, s1: 177 }, { ribbon: 'lap12', side: -1, s0: 29, s1: 41 }, { ribbon: 'rim2', side: -1, s0: -1, s1: 105 }]);
}
