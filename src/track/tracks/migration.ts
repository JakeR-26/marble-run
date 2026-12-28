import { Run } from './lib/run.ts';

/** A very long flight in formation, with weather. */
export function migration() {
  return new Run({ id: 'migration', name: 'South For The Winter', blurb: 'Four thousand miles without a map, and one of them still wants to stop and ask.', theme: 'sky', parTime: 127, way: 'llrlRLl', nerve: 6, safe: { sweep2: 0.4 } })
    .gusts({ n: 5, half: 8, slope: 11, push: 4.5 })
    .sweep(170, 46, 58, { slope: 10.5 }, (t) => t.pad(90, 9, -2, 2, 22, 27).slider(50, 0, 0.9, 2.8, 1.8))
    .islands(5, { half: 7, len: 20, gap: 5, side: 2 }, (t, i) => { if (i % 2) t.peg(9, 0, 0.7); else t.pad(14, 7, -3, 3, 20, 24); })
    .funnel(40, 24, 1.4, { slope: 10 }, (t) => t.pad(210, 9, -3, 3, 22, 27).slider(140, 0, 1, 3.4, 1.8).pad(70, 9, -3, 3, 22, 27))
    .mills({ n: 4, half: 7.5, slope: 11.5 })
    .bend(170, 34, { half: 6 }, (t) => t.pad(60, 8, -2, 2, 20, 26).hammer(30, 0, 0.8, 3.6, 1.8))
    .stones(7, { half: 4, slope: 8 }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .jump(31, 12, { half: 12 }, (t) => t.bumper(18, -5, 1.4).bumper(18, 5, 1.4))
    .twins(26, 32, { slope: 10.5 }, (l, r) => { l.pad(130, 8, -2, 2, 22, 27).hammer(80, 0, 0.8, 2.4, 2); r.pad(160, 9, -3, 3, 22, 28).peg(90, 0, 0.6); })
    .humps(80, 13, 4, (t) => t.pad(74, 8, -3, 3, 22, 27).peg(34, 0, 0.8), { left: 7.5, right: 7.5 })
    .bend(130, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .tower(26, 2, { slope: 9.5, style: 'alt' }, (road, floor) => { road.pad(260, 9, -2, 2, 20, 26).hammer(190, 0, 0.9, 3.2, 1.8).pad(120, 9, -2, 2, 20, 26).slider(60, 0, 0.9, 2.6, 1.8); floor.windmill(26, -6, 5, 1.6).windmill(26, 6, 5, -1.6); })
    .cannon(32, 24, 26, { half: 12, len: 54 }, (t) => t.wind(44, 34, 4).peg(16, 0, 1))
    .crossing({ n: 4, half: 7.5, slope: 11.5 })
    .finish([{ ribbon: 'tower17', side: -1, s0: 25, s1: 69 }, { ribbon: 'tower17', side: -1, s0: 177, s1: 213 }, { ribbon: 'funnel5', side: -1, s0: 122, s1: 142 }, { ribbon: 'gusts1', side: -1, s0: 10, s1: 22 }]);
}
