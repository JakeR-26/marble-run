import { Run } from './lib/run.ts';

/** Ribbons in the sky: everything on it curves, and nothing comes back the way it went. */
export function aurora() {
  return new Run({ id: 'aurora', name: 'Northern Lights Out', blurb: 'You drove nine hours. It was cloudy. It cleared up as you left.', theme: 'snow', parTime: 108, way: 'lLLLLRLL', nerve: 0, safe: { sweep1: 0.4, ledge6: 0.4 } })
    .sweep(170, 48, 58, { slope: 10.5, style: 'glass' }, (t) => t.pad(130, 9, -2, 2, 22, 27).slider(80, 0, 0.9, 2.8, 1.8).pad(34, 9, -2, 2, 22, 27))
    .twins(26, 32, { slope: 10.5 }, (l, r) => { l.pad(130, 8, -2, 2, 22, 27).hammer(80, 0, 0.8, 2.4, 2); r.pad(160, 9, -3, 3, 22, 28).peg(90, 0, 0.6); })
    .esses(36, 44, 55, 11, (t) => t.pad(110, 8, -1.5, 1.5, 20, 26).peg(56, 1, 0.5))
    .funnel(22, 40, 1.4, { slope: 10 }, (t) => t.pad(290, 9, -3, 3, 22, 27).pad(210, 9, -3, 3, 22, 27).bounce(150, 4, -3, 3, 6).pad(60, 9, -3, 3, 22, 27))
    .loops(2, 6, 0.6)
    .braid([{}, {}, {}], { len: 210, down: 36 }, ([a, c, e], hub) => { a.pad(120, 10, -3, 3, 22, 28); c.slider(130, 0, 0.8, 2, 1.8).pad(80, 9, -2, 2, 22, 27); e.pad(130, 9, -2, 2, 22, 27); hub.pad(20, 8, -4, 4, 22, 27); })
    .gusts({ n: 4, half: 7.5, slope: 11, push: 4.5 })
    .tower(26, 2, { slope: 9.5, style: 'glass' }, (road, floor) => { road.pad(260, 9, -2, 2, 20, 26).slider(190, 0, 0.9, 2.6, 1.8).pad(120, 9, -2, 2, 20, 26).hammer(56, 0, 0.9, 3.2, 1.8); floor.turntable(28, 8, 0, 3); })
    .fling(20, 10, { half: 11, boost: 28 }, (t) => t.peg(14, -5, 0.8).peg(14, 5, 0.8))
    .lap(27, 58, { slope: 10, out: 58 }, (t, under) => { t.windmill(38, 0, 6, 1.6); under.pad(120, 9, -2, 2, 22, 27).slider(70, 0, 0.9, 2.8, 1.8); })
    .stones(7, { half: 3.8, slope: 8, style: 'glass' }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .finish([{ ribbon: 'gusts13', side: -1, s0: 54, s1: 86 }, { ribbon: 'funnel7', side: -1, s0: 14, s1: 61 }, { ribbon: 'tower14', side: -1, s0: 29, s1: 53 }, { ribbon: 'tower14', side: -1, s0: 177, s1: 213 }]);
}
