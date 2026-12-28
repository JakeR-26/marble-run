import { Run } from './lib/run.ts';

/** Fizz: everything on it goes off, a bit at a time and then all at once. */
export function sherbet() {
  return new Run({ id: 'sherbet', name: 'Dib Dab', blurb: 'Lick, dip, sneeze, repeat.', theme: 'candy', parTime: 88, way: 'LRLRLR', nerve: 0 })
    .geysers({ slope: 11.5, half: 8, up: 8 })
    .zigzag(4, { slope: 10.5 }, (t, i) => { if (i % 2) t.bounce(10, 4, -3, 3, 6); else t.pad(14, 7, -2, 2, 18, 23); })
    .cannon(28, 20, 16, { half: 12, len: 52 }, (t) => t.bounce(34, 4, -11, -4, 8).bounce(22, 4, 4, 11, 8).peg(12, 0, 0.8))
    .bend(170, 32, { half: 6 }, (t) => t.pad(60, 8, -2, 2, 20, 26).slider(28, 0, 0.8, 3, 1.8))
    .trough(90, 34, (t) => t.pad(80, 8, -2, 2, 22, 28).bounce(52, 4, -2, 2, 6).pad(26, 8, -3, 3, 22, 28), { waves: 2, slope: 11.5 })
    .ring(60, { half: 6, slope: 8 }, (up, low) => { up.bounce(50, 4, -6, -1, 6).bounce(34, 4, 1, 6, 6).pad(16, 8, -3, 3, 22, 26); low.pad(60, 8, -3, 3, 20, 24); })
    .bend(120, 32, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .dish(420, 22, { slope: 10.5, things: 5 })
    .mills({ n: 2, half: 7, slope: 11 })
    .hops(4, { half: 7.5, up: 9.5, across: 10, down: 3.5, slope: 10.5 })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.bounce(38, 5, -9, -1, 8).bounce(24, 5, 1, 9, 8); under.pad(100, 9, -2, 2, 22, 27).piston(50, 0, 0.9, 1.3, 2); })
    .piano({ rows: 5, keys: 4, half: 7, slope: 11.5 })
    .finish([{ ribbon: 'lap12', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap12', side: -1, s0: -1, s1: 41 }]);
}
