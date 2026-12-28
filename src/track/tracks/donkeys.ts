import { Run } from './lib/run.ts';

/** A gallop along the sands: hurdles, a detour and a very bouncy finish. */
export function donkeys() {
  return new Run({ id: 'donkeys', name: 'Hold On To Your Hat', blurb: 'Four pounds a go. The donkey sets the pace. The donkey has set no pace.', theme: 'beach', parTime: 48, way: 'LR', nerve: 0, safe: { hurdles1: 1.6, sweep2: 0.4, lap4: 0.4 } })
    .hurdles(5, { half: 7, slope: 12.5 })
    .sweep(140, 42, 54, { slope: 11 }, (t) => t.pad(100, 9, -2, 2, 22, 27).peg(56, 0, 0.6))
    .hops(3, { half: 7.5, up: 9.5, across: 10, down: 3.5, slope: 10.5 })
    .lap(24, 56, { slope: 10.5, out: 50 }, (t, under) => { t.bounce(30, 4, -9, -1, 7).bounce(20, 4, 1, 9, 7); under.pad(80, 9, -2, 2, 22, 27).slider(40, 0, 0.9, 2.6, 1.8); })
    .humps(66, 13, 3, (t) => t.pad(56, 8, -3, 3, 22, 27).peg(22, 0, 0.7), { left: 7, right: 7 })
    .finish([{ ribbon: 'lap4', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap4', side: -1, s0: -1, s1: 41 }]);
}
