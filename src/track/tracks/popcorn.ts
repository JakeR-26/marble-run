import { Run } from './lib/run.ts';

/** A hot pan: the floor throws everybody about, then the lid comes off. */
export function popcorn() {
  return new Run({ id: 'popcorn', name: 'Popcorn', blurb: 'Medium heat, lid off, stand anywhere you like. It makes no difference.', theme: 'candy', parTime: 49, way: 'RRR', nerve: 0, safe: { lap7: 0.4 } })
    .geysers({ slope: 11, half: 8, up: 9 })
    .bend(100, 34, { half: 6 }, (t) => t.bounce(40, 4, -3, 3, 7).pad(14, 8, -2, 2, 20, 26))
    .cannon(24, 19, 12, { half: 11, len: 50 }, (t) => t.bounce(34, 4, -9, -3, 8).bounce(24, 4, 3, 9, 8).bounce(12, 4, -3, 3, 8))
    .dish(380, 22, { slope: 10, things: 4 }, (t) => t.bounce(70, 4, -4, 2, 7))
    .hops(4, { half: 7.5, up: 10, across: 11, down: 3.5, slope: 10 })
    .lap(23, 56, { slope: 10, out: 48 }, (t, under) => { t.bounce(24, 5, -8, 8, 8); under.pad(80, 9, -2, 2, 22, 26); })
    .geysers({ slope: 11, half: 7.5, up: 8, len: 44, spots: [[3, 4, 2.2], [10, -3, 2.4], [20, 2, 2.4], [30, -4, 2.2], [36, 4, 2.2]] })
    .finish([{ ribbon: 'lap7', side: -1, s0: 30, s1: 38 }, { ribbon: 'lap7', side: -1, s0: -1, s1: 38 }]);
}
