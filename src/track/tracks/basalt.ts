import { Run } from './lib/run.ts';

/** Columns of rock at every height: stone to stone to stone, with the sea underneath. */
export function basalt() {
  return new Run({ id: 'basalt', name: 'Column Inches', blurb: 'Forty thousand hexagons and not one of them where you want it.', theme: 'volcano', parTime: 82, way: 'RLlrl', nerve: 6, safe: { sweep2: 0.4, winding6_3: 0.4, island8_2: 0.4, lap10: 0.4 } })
    .stones(6, { half: 4, slope: 8 }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 20, 25); })
    .sweep(130, 42, 57, { slope: 10.5 }, (t) => t.pad(94, 9, -2, 2, 22, 27).peg(56, -1.5, 0.6).pad(30, 8, -2, 2, 20, 26))
    .mills({ n: 2, half: 7, slope: 11 })
    .stairs(7, { half: 6.5, tread: 10, down: 2.3 }, (t) => t.peg(5, 0, 0.7))
    .trough(80, 32, (t) => t.pad(70, 8, -2, 2, 22, 28).slider(40, 0, 1, 3.2, 1.8).pad(20, 8, -3, 3, 22, 28), { slope: 12 })
    .winding(9, 23, { down: 1.6 }, (t, i) => { if (i % 3 === 0) t.pad(12, 7, -2, 2, 20, 24); if (i % 3 === 2) t.peg(6, 0, 0.6); })
    .islands(5, { half: 6, len: 17, gap: 4.5, side: 1.6, down: 2.2 }, (t, i) => { if (i === 2) t.spinner(8, 0, 2.6, 1.8); if (i === 4) t.bumper(8, 0, 1.2); })
    .stones(9, { half: 3.6, slope: 8, side: 2 }, (s, i, low) => { if (!i) low.slider(110, 0, 1.1, 6, 1.7).slider(80, 0, 1.1, 6, -1.7).slider(50, 0, 1.1, 6, 1.7); if (i % 3 === 1) s.pad(10, 7, -2, 2, 22, 26); })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.peg(36, -5, 1).peg(36, 5, 1).peg(24, 0, 1); under.pad(100, 9, -2, 2, 22, 27).hammer(50, 0, 0.9, 3, 1.8); })
    .finish([{ ribbon: 'trough5', side: -1, s0: 58, s1: 74 }, { ribbon: 'trough5', side: -1, s0: -1, s1: 74 }]);
}
