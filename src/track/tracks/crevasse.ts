import { Run } from './lib/run.ts';

/** Blue ice with cracks in it, and a good look at the inside of one. */
export function crevasse() {
  return new Run({ id: 'crevasse', name: 'Mind The Step', blurb: 'There is a rope. Nobody is on the other end of it.', theme: 'snow', parTime: 74, way: 'LRLRL', nerve: 0, safe: { sweep2: 0.4 } })
    .holes(4, { half: 7, slope: 9, style: 'glass' }, (up) => up.pad(60, 8, -3, 3, 20, 25).pad(8, 7, -3, 3, 22, 26))
    .sweep(130, 42, 56, { slope: 10.5 }, (t) => t.pad(94, 9, -2, 2, 22, 27).hammer(54, 0, 0.9, 3.4, 1.8))
    .islands(5, { half: 6.5, len: 18, gap: 5, side: 1.8, down: 2.4, style: 'glass' }, (t, i) => { if (i % 2) t.peg(9, 0, 0.7); else t.pad(13, 7, -3, 3, 20, 24); })
    .plunge(42, 30, (t) => t.pad(14, 9, -3, 3, 24, 30))
    .tube(110, 36, (t) => t.pad(100, 10, -3, 3, 24, 29).peg(64, 0, 0.6).pad(40, 10, -3, 3, 24, 29), { waves: 2, slope: 11.5 })
    .tower(24, 2, { slope: 9.5, style: 'glass' }, (road, floor) => { road.pad(240, 9, -2, 2, 20, 26).slider(180, 0, 0.9, 2.6, 1.8).pad(110, 9, -2, 2, 20, 26).hammer(50, 0, 0.9, 3.2, 1.8); floor.peg(30, -5, 1.1).peg(30, 5, 1.1).peg(16, 0, 1.1); })
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).piston(16, 0, 0.9, 1.3, 2))
    .stones(7, { half: 3.8, slope: 8, style: 'glass' }, (s, i, low) => { if (!i) low.slider(80, 0, 1.1, 6, 1.7).slider(50, 0, 1.1, 6, -1.7); if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .finish([{ ribbon: 'tower7', side: 1, s0: 6, s1: 122 }, { ribbon: 'tower7', side: 1, s0: 162, s1: 194 }, { ribbon: 'tower7', side: 1, s0: 134, s1: 154 }, { ribbon: 'tower7', side: 1, s0: -1, s1: 194 }]);
}
