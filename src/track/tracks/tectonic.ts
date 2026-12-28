import { Run } from './lib/run.ts';

/** Continents: big plates that nearly meet, and a very long way down between them. */
export function tectonic() {
  return new Run({ id: 'tectonic', name: 'Not My Fault', blurb: 'Two inches a year for ten million years, and then this afternoon.', theme: 'volcano', parTime: 165, way: 'lRLRLRRrrr', nerve: 3, safe: { sweep3: 0.4, ring4: 0.4, ring4Under: 0.4, comeback19: 0.4 } })
    .islands(4, { half: 8, len: 26, gap: 5, side: 2.4, down: 2.4 }, (t, i) => { if (i % 2) t.slider(12, 0, 1.1, 4.5, 1.7); else t.pad(18, 8, -3, 3, 20, 24); })
    .sweep(140, 46, 57, { slope: 10 }, (t) => t.pad(110, 9, -2, 2, 20, 26).slider(66, 0, 0.9, 2.8, 1.8).pad(30, 8, -2, 2, 20, 26))
    .ring(72, { half: 6.5, slope: 8 }, (up, low) => { up.pad(64, 8, -3, 3, 20, 25).bumper(44, 0, 1.3).bumper(26, -3, 1.1).bumper(26, 3, 1.1).pad(12, 7, -3, 3, 22, 26); low.pad(60, 8, -3, 3, 20, 24); })
    .trough(100, 36, (t) => t.pad(90, 8, -2, 2, 22, 28).peg(60, 0, 0.7).pad(36, 8, -3, 3, 22, 28), { waves: 2, slope: 11.5 })
    .jump(30, 11, { half: 12 }, (t) => t.piston(20, -5, 1.2, 1.4, 2).piston(20, 5, 1.2, 1.4, 2, 2))
    .zigzag(5, { slope: 10.5 }, (t, i) => { if (i % 2) t.hammer(8, 0, 0.9, 3.2, 1.8); else t.pad(14, 7, -2, 2, 18, 24); })
    .tower(28, 2.25, { slope: 9.5 }, (road, floor) => { road.pad(350, 9, -2, 2, 20, 26).hammer(280, 0, 0.9, 3.4, 1.8).pad(210, 9, -2, 2, 20, 26).slider(140, 0, 0.9, 2.8, 1.8).pad(70, 9, -2, 2, 20, 26); floor.bumper(36, -6, 1.5).bumper(36, 6, 1.5).bumper(20, 0, 1.5); })
    .lanes(3, 80, { w: 3.6, slope: 10 }, (t, i) => { if (i === 1) t.mud(70, 12, -3.4, 3.4, 12).pad(40, 9, -2.4, 2.4, 22, 28); else t.pad(70, 9, -2.4, 2.4, 22, 28).piston(34, 0, 1, 1.3, 2, i); })
    .board(24, 6, 8, (t) => t.pad(16, 8, -3, 3, 22, 28))
    .loop(6)
    .board(34, 7, 9, (t) => t.pad(20, 8, -3, 3, 22, 28).peg(8, 0, 0.7))
    .loop(6.4)
    .fling(21, 11, { half: 12, boost: 28 }, (t) => t.bounce(16, 4, -10, -1, 8))
    .holes(5, { half: 7.5, slope: 8.5 }, (up, low) => { up.pad(76, 8, -3, 3, 20, 25).pad(8, 7, -4, 4, 22, 26); low.slider(60, 0, 1, 5, 1.7); })
    .comeback(24, 10.5, (t) => t.pad(140, 9, -2, 2, 20, 26).hammer(90, 0, 0.9, 3, 1.9).pad(40, 9, -2, 2, 20, 26))
    .geysers({ slope: 11, half: 8.5, up: 9 })
    .funnel(22, 40, 1.4, { slope: 10 }, (t) => t.pad(210, 9, -3, 3, 22, 27).bounce(150, 4, -3, 3, 6).pad(60, 9, -3, 3, 22, 27))
    .cannon(35, 26, 30, { half: 13, len: 58 }, (t) => t.peg(34, -5, 1).peg(34, 5, 1).peg(20, 0, 1))
    .lap(27, 58, { slope: 10, out: 58 }, (t, under) => { t.windmill(38, -4, 3.8, 1.7).windmill(38, 4, 3.8, -1.7); under.pad(120, 9, -2, 2, 22, 27).slider(70, 0, 0.9, 2.8, 1.8); })
    .finish([{ ribbon: 'funnel21', side: 1, s0: 14, s1: 61 }, { ribbon: 'tower9', side: -1, s0: 77, s1: 101 }, { ribbon: 'tower9', side: -1, s0: 233, s1: 273 }, { ribbon: 'tower9', side: -1, s0: 13, s1: 69 }]);
}
