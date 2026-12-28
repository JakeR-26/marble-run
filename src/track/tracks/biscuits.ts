import { Run } from './lib/run.ts';

/** The good biscuit tin: layer under layer, no sides on any of them, and tea at the bottom. */
export function biscuits() {
  return new Run({ id: 'biscuits', name: 'Dunked', blurb: 'Three seconds is fine. Four seconds is a rescue operation.', theme: 'candy', parTime: 138, way: 'lllrlRlr', nerve: 3, safe: { lap4Under: 1.6 } })
    .ring(64, { half: 6, slope: 8, style: 'wood' }, (up, low) => { up.pad(56, 8, -3, 3, 20, 25).turntable(34, 4.5, 0, 3).pad(14, 8, -3, 3, 22, 26); low.peg(56, -4, 0.8).peg(56, 4, 0.8).slider(36, 0, 1, 6, 1.7); })
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .holes(5, { half: 7, slope: 8, style: 'wood' }, (up, low) => { up.pad(74, 8, -3, 3, 20, 25).pad(8, 7, -3, 3, 22, 26); low.mud(60, 12, -8, 0, 12).mud(36, 12, 0, 8, 12); })
    .lap(26, 57, { slope: 10, out: 56 }, (t, under) => { t.bumper(38, 0, 1.4).bumper(24, -5, 1.4).bumper(24, 5, 1.4); under.pad(100, 9, -2, 2, 22, 27).slider(56, 0, 0.9, 2.8, 1.8); })
    .stones(7, { half: 3.8, style: 'wood' }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 20, 25); })
    .belts({ swaps: 2, half: 7, slope: 9.5 })
    .screw(460, 21, { slope: 11.5, pads: 3 })
    .terraces(4, { half: 7, len: 46, style: 'wood' }, (t, i) => { t.pad(38, 8, -3, 3, 18, 23); if (i % 2) t.bumper(20, 0, 1.2); else t.piston(20, -3, 0.9, 1.3, 2).piston(20, 3, 0.9, 1.3, 2, 2); })
    .sieve({ len: 72, rows: 5, half: 7, slope: 8.5, under: 'metal' }, (t) => t.slider(50, 0, 1, 5, 1.7).pad(14, 8, -4, 4, 22, 26))
    .bend(90, 36, { half: 6 }, (t) => t.pad(30, 8, -2, 2, 20, 26).hammer(14, 0, 0.8, 3.6, 1.8))
    .sink(36, 30, 70, { swirl: 1.5 })
    .river(110, { slope: 11, bend: 26, lumps: 4 })
    .finish([{ ribbon: 'rim14', side: -1, s0: -1, s1: 105 }]);
}
