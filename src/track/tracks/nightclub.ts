import { Run } from './lib/run.ts';

/** A queue, a door, a dance floor with no edges, and the long way home. */
export function nightclub() {
  return new Run({ id: 'nightclub', name: 'Not In Those Shoes', blurb: 'Name is not on the list. The list is not on the list.', theme: 'neon', parTime: 71, way: 'LRLR', nerve: 0, safe: { winding4_2: 1.6, sweep6: 0.4 } })
    .zigzag(5, { slope: 10.5, leg: 18, radius: 12 }, (t, i) => { t.pad(12, 7, -2, 2, 18, 23); if (i % 2) t.peg(4, 0, 0.5); })
    .tolls({ slope: 11 })
    .ring(70, { half: 8, slope: 8, under: 12, style: 'glass' }, (up, low) => { up.turntable(58, 6, 0, 3).turntable(40, 6, 1, -3).turntable(22, 6, -1, 3).pad(12, 8, -4, 4, 22, 27); low.pad(70, 8, -3, 3, 20, 24).pad(40, 8, -3, 3, 20, 24); })
    .winding(8, 23, { style: 'metal' }, (t, i) => { if (i % 2) t.bumper(6, 0, 1); else t.pad(12, 7, -2, 2, 20, 24); })
    .lanes(4, 56, { w: 2.8, slope: 11 }, (t, i) => { t.piston(42, 0, 0.9, 1.3, 2, i * 1.57).piston(24, 0, 0.9, 1.3, 2, i * 1.57 + 1.6).pad(14, 8, -2, 2, 22, 28); })
    .sweep(150, 44, 56, { slope: 10 }, (t) => t.pad(110, 9, -2, 2, 22, 27).slider(66, 0, 0.9, 2.8, 1.8).pad(30, 8, -2, 2, 22, 27))
    .sieve({ len: 62, rows: 4, half: 7, slope: 9, style: 'glass' }, (t) => t.turntable(40, 6, 0, 3).pad(14, 8, -4, 4, 22, 27))
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.bumper(38, -5, 1.4).bumper(30, 0, 1.4).bumper(22, 5, 1.4); under.pad(100, 9, -2, 2, 22, 27).hammer(50, 0, 0.9, 3, 1.8); })
    .finish([{ ribbon: 'lap8', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap8', side: -1, s0: -1, s1: 41 }]);
}
