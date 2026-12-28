import { Run } from './lib/run.ts';

/** Everything in long slow bounds, and a few things nobody packed away. */
export function moonbase() {
  return new Run({ id: 'moonbase', name: 'Small Step', blurb: 'One giant leap, followed by several small apologies.', theme: 'space', parTime: 73, way: 'lll', nerve: 6, safe: { hurdles2: 1.6, sweep4: 0.4, bay5: 0.4, lap8: 0.4 } })
    .hops(3, { half: 7.5, up: 11, across: 13, down: 4, slope: 10 })
    .hurdles(4, { half: 7, slope: 11.5 })
    .orbit(30, 1, 11, { slope: 10 }, (t) => t.pad(160, 9, -3, 3, 22, 27).bumper(100, 0, 1.1).pad(50, 9, -3, 3, 22, 27))
    .sweep(140, 44, 56, { slope: 10.5 }, (t) => t.pad(100, 9, -2, 2, 22, 27).slider(56, 0, 0.9, 2.8, 1.8))
    .cannon(30, 24, 22, { half: 12, len: 54 }, (t) => t.bounce(34, 4, -11, -3, 9).bounce(22, 4, 3, 11, 9))
    .stones(7, { half: 4, slope: 8, gap: 3.4, step: 1.1, style: 'metal' }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 22, 27); })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.windmill(32, 0, 6, 1.6); under.pad(100, 9, -2, 2, 22, 27).piston(50, 0, 0.9, 1.3, 2); })
    .geysers({ slope: 11.5, half: 8, up: 9 })
    .finish([{ ribbon: 'funnel3', side: 1, s0: 152, s1: 164 }, { ribbon: 'funnel3', side: 1, s0: 25, s1: 45 }, { ribbon: 'funnel3', side: -1, s0: 85, s1: 93 }, { ribbon: 'funnel3', side: -1, s0: -1, s1: 93 }]);
}
