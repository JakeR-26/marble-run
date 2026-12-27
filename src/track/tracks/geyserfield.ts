import { Run } from './lib/run.ts';

/** Hot springs: the ground goes off under you, and three of the vents reach right over the hill. */
export function geyserfield() {
  return new Run({ id: 'geyserfield', name: 'Thar She Blows', blurb: 'Eruptions every few minutes, or whenever you happen to be standing on it.', theme: 'volcano', parTime: 74, way: 'LLLRR', nerve: 0 })
    .geysers({ slope: 10, half: 8, up: 8 })
    .cannon(27, 17, 13, { len: 50 }, (t) => t.turntable(26, 6, 0, 4))
    .bend(120, 36, { half: 6 }, (t) => t.mud(54, 12, -5, 0, 12).pad(30, 8, -2, 2, 20, 26))
    .river(100, { slope: 10, bend: 28 })
    .cannon(30, 21, 20, { half: 11, len: 52, style: 'main' }, (t) => t.bounce(30, 4, -9, -3, 8).bounce(18, 4, 3, 9, 8).peg(8, 0, 0.7))
    .sweep(150, 42, 57, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 20, 26).bounce(66, 4, -3, 2, 6).pad(34, 9, -2, 2, 20, 26))
    .tee({ down: 7 }, (t) => t.slider(16, 0, 1, 4, 1.8))
    .screw(480, 20, { slope: 11 })
    .geysers({ slope: 11, half: 8, up: 9, len: 50 })
    .cannon(33, 25, 30, { half: 12, len: 56, slope: 14 }, (t) => t.piston(28, -6, 1.1, 1.5, 2).piston(28, 0, 1.1, 1.5, 2, 1).piston(28, 6, 1.1, 1.5, 2, 2).bumper(12, 0, 1.4))
    .crossing({ n: 3, half: 7, slope: 11 })
    .finish([{ ribbon: 'sweep8', side: 1, s0: -1, s1: 149 }]);
}
