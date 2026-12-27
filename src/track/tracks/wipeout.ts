import { Run } from './lib/run.ts';

/** Surf: rolling swells, a barrel, and a very large wave at the wrong moment. */
export function wipeout() {
  return new Run({ id: 'wipeout', name: 'Gnarly', blurb: 'Paddle, paddle, paddle, stand up, oh dear.', theme: 'beach', parTime: 69, way: 'RRLLLLRR', nerve: 6, safe: { ledge7: 0.4 } })
    .humps(76, 12, 3, (t) => t.pad(70, 8, -3, 3, 22, 27), { left: 8, right: 8, slope: 10 })
    .sweep(180, 46, 58, { slope: 10.5 }, (t) => t.pad(140, 9, -2, 2, 22, 27).bounce(100, 4, -3, 2, 6).pad(50, 9, -2, 2, 22, 27))
    .tube(110, 36, (t) => t.pad(100, 10, -3, 3, 24, 29).pad(40, 10, -3, 3, 24, 29), { waves: 2, slope: 12, r: 2.8 })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .fling(19, 9, { half: 11, boost: 28 }, (t) => t.slider(14, 0, 1.4, 6, 1.7))
    .esses(38, 40, 52, 10.5, (t) => t.pad(90, 8, -1.5, 1.5, 22, 27).hammer(56, 0, 0.8, 2.6, 1.9))
    .loops(2, 6, 1)
    .lap(26, 58, { slope: 10, out: 56 }, (t, under) => { t.wind(48, 22, 7).wind(24, 22, -7); under.pad(110, 9, -2, 2, 22, 27).slider(60, 0, 0.9, 2.8, 1.8); })
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .cannon(31, 21, 20, { half: 11, len: 54 }, (t) => t.bounce(30, 4, -9, -1, 8).bounce(18, 4, 1, 9, 8))
    .humps(66, 14, 3, (t) => t.pad(60, 8, -3, 3, 24, 29), { left: 8, right: 8, slope: 11 })
    .finish([{ ribbon: 'lap10', side: -1, s0: 29, s1: 41 }, { ribbon: 'loop9Run', side: 1, s0: 10, s1: 18 }, { ribbon: 'loop8Run', side: -1, s0: -1, s1: 14 }, { ribbon: 'loop8Run', side: 1, s0: -1, s1: 10 }]);
}
