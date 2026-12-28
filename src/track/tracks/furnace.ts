import { Run } from './lib/run.ts';

/** The works: rollers, stamps, chutes and a vent that throws everybody out. */
export function furnace() {
  return new Run({ id: 'furnace', name: 'Who Touched The Thermostat', blurb: 'It was set to nineteen. It was labelled nineteen. There was a note.', theme: 'volcano', parTime: 72, way: 'lLLL', nerve: 0 })
    .belts({ swaps: 2, half: 7, slope: 11 })
    .piano({ rows: 5, keys: 4, half: 7, slope: 11, h: 1.5 })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .sieve({ len: 66, rows: 5, half: 7, slope: 8.5 }, (t) => t.piston(48, -4, 1, 1.4, 2).piston(48, 4, 1, 1.4, 2, 2).pad(14, 8, -4, 4, 22, 26))
    .winding(8, 23, {}, (t, i) => { if (i % 2) t.piston(6, 0, 0.9, 1.3, 2, i); else t.pad(12, 7, -2, 2, 20, 24); })
    .cannon(31, 23, 24, { half: 12, len: 54 }, (t) => t.piston(30, -5, 1.1, 1.4, 2).piston(30, 5, 1.1, 1.4, 2, 2).peg(16, 0, 1))
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.belt(44, 30, -9, 0, 28).belt(44, 30, 0, 9, 9); under.pad(100, 9, -2, 2, 22, 27).hammer(50, 0, 0.9, 3, 1.8); })
    .lanes(3, 60, { w: 3.4, slope: 10.5 }, (t, i) => { for (let k = 0; k < 3; k++) t.piston(50 - k * 17, 0, 1, 1.3, 2, i * 2 + k); })
    .finish([{ ribbon: 'lap8', side: 1, s0: 29, s1: 41 }, { ribbon: 'lap8', side: 1, s0: -1, s1: 41 }]);
}
