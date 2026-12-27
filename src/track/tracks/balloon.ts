import { Run } from './lib/run.ts';

/** Losing height round and round the inside of a balloon, then off the edge of the basket. */
export function balloon() {
  return new Run({ id: 'balloon', name: 'Lead Balloon', blurb: 'It went up like one, too. Ballast may be thrown out without notice.', theme: 'sky', parTime: 75, way: 'LLRLRRL', nerve: -8, safe: { sweep6: 0.4, sweep7: 0.4 } })
    .mills({ n: 3, half: 7, slope: 11 })
    .tower(27, 2.5, { slope: 9.5, style: 'glass' }, (road, floor) => { road.wind(380, 50, 2).pad(300, 9, -2, 2, 20, 26).hammer(240, 0, 0.9, 3.4, 1.8).pad(180, 9, -2, 2, 20, 26).slider(120, 0, 0.9, 2.8, 1.8).pad(60, 9, -2, 2, 20, 26); floor.bumper(34, 0, 1.6).turntable(20, 6, 0, 4); })
    .islands(4, { half: 6.5, len: 20, gap: 5, side: 2 }, (t, i) => { if (i % 2) t.bounce(9, 4, -3, 3, 6); })
    .sweep(160, 44, 57, { slope: 10 }, (t) => t.pad(110, 9, -2, 2, 20, 26).spinner(74, 0, 2.6, 1.8).pad(40, 9, -2, 2, 20, 26))
    .sweep(130, 40, 53, { slope: 10 }, (t) => t.pad(90, 9, -2, 2, 22, 27).hammer(46, 0, 0.9, 3.4, 1.9))
    .fling(20, 10, { half: 11, boost: 28 }, (t) => t.bumper(14, -4, 1.3).bumper(14, 4, 1.3))
    .funnel(36, 18, 1.2, { slope: 9, slope1: 11 }, (t) => t.pad(150, 9, -3, 3, 22, 27).bounce(90, 4, -3, 3, 6).pad(44, 9, -3, 3, 22, 27))
    .gusts({ n: 3, half: 6, slope: 9.5, push: 7 })
    .loop(6)
    .finish([{ ribbon: 'tower2', side: -1, s0: 10, s1: 86 }, { ribbon: 'tower2', side: -1, s0: 266, s1: 306 }, { ribbon: 'tower2', side: -1, s0: 118, s1: 138 }, { ribbon: 'funnel10', side: 1, s0: 66, s1: 90 }]);
}
