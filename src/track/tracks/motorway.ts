import { Run } from './lib/run.ts';

/** A motorway at night with the wrong half of it shut: lanes that speed up, slow down and swap over. */
export function motorway() {
  return new Run({ id: 'motorway', name: 'Contraflow', blurb: 'Fifty miles of cones. Nobody has ever seen anyone working on it.', theme: 'neon', parTime: 125, way: 'rLRLLlL', nerve: 0 })
    .lanes(3, 90, { w: 3.4, slope: 9 }, (t, i) => { t.belt(84, 24, -3.2, 3.2, [28, 14, 9][i], 14).belt(54, 24, -3.2, 3.2, [9, 28, 14][i], 14).belt(24, 22, -3.2, 3.2, [14, 9, 28][i], 14); })
    .bend(120, 36, { half: 6 }, (t) => t.pad(40, 8, -2, 2, 20, 26).peg(18, 0, 0.6))
    .slalom(5, 24, { slope: 12 })
    .hurdles(4, { half: 7 })
    .sweep(140, 42, 56, { slope: 10 }, (t) => t.pad(130, 9, -2, 2, 20, 26).slider(70, 0, 0.9, 2.8, 1.8))
    .ring(64, { half: 5.5 }, (up, low) => { up.pad(50, 8, -3, 3, 20, 25).bumper(30, 0, 1.1).pad(16, 8, -3, 3, 20, 26); low.peg(50, -5, 0.8).peg(50, 5, 0.8); })
    .stones(6, {}, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 20, 25); })
    .holes(4, { half: 7 }, (up) => up.pad(12, 8, -3, 3, 20, 26))
    .winding(8, 22, {}, (t, i) => { if (i % 3 === 1) t.piston(6, -2, 0.9, 1.3, 2).piston(6, 2, 0.9, 1.3, 2, 2); })
    .zigzag(5, {}, (t, i) => { if (i % 2) t.hammer(8, 0, 0.9, 3.4, 1.8); else t.pad(14, 7, -2, 2, 18, 24); })
    .lap(26, 57, { slope: 10, out: 54 }, (t, under) => { t.swing(30, 9, 1.7); under.pad(100, 9, -2, 2, 22, 27); })
    .terraces(3, { half: 7, len: 50, slope: 11.5 }, (t, i) => { t.belt(42, 24, -6.5, 0, i % 2 ? 28 : 10, 14).belt(42, 24, 0, 6.5, i % 2 ? 10 : 28, 14).peg(12, 0, 0.5); })
    .loop(6)
    .tolls({ slope: 11 })
    .finish([{ ribbon: 'lap11', side: 1, s0: 29, s1: 61 }, { ribbon: 'zigzag10_4', side: -1, s0: 9, s1: 33 }, { ribbon: 'zigzag10_1', side: 1, s0: -1, s1: 34 }]);
}
