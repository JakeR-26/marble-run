import { Run } from './lib/run.ts';

/** A yo-yo: round and round one way, then all the way round the other. */
export function yoyo() {
  return new Run({ id: 'yoyo', name: 'Walking The Dog', blurb: 'Down, down, down, and then a sharp tug on the finger.', theme: 'toybox', parTime: 81, way: 'LRLRLRL', nerve: 0, safe: { lap11: 0.4 } })
    .screw(400, 20, { slope: 11.5 })
    .humps(70, 12, 3, (t) => t.pad(20, 8, -3, 3, 22, 26).peg(44, 0, 0.7), { left: 7, right: 7 })
    .funnel(34, 17, 1.4, { slope: 10 }, (t) => t.pad(150, 9, -3, 3, 22, 27).slider(90, 0, 1, 3.4, 1.8).pad(40, 9, -3, 3, 22, 27))
    .loops(2, 5.5, 0.7)
    .crossing({ n: 2, half: 6.5, slope: 8 })
    .winding(9, 24, { style: 'glass', down: 1.2 }, (t, i) => { if (i % 3 === 1) t.bumper(6, 1, 1); if (i % 3 === 2) t.pad(12, 7, -2, 2, 20, 24); })
    .jump(28, 9, { half: 11 }, (t) => t.turntable(16, 7, 0, 3.4))
    .funnel(17, 34, 1.3, { slope: 10 }, (t) => t.pad(140, 9, -3, 3, 22, 27).hammer(80, 0, 1, 3.6, 1.8).pad(40, 9, -3, 3, 22, 27))
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.turntable(34, 6, -3, 3).bumper(14, 0, 1.4); under.pad(100, 9, -2, 2, 22, 27).slider(50, 0, 0.9, 2.8, 1.8); })
    .finish([{ ribbon: 'funnel10', side: -1, s0: 53, s1: 65 }, { ribbon: 'lap11', side: 1, s0: 29, s1: 41 }, { ribbon: 'funnel3', side: 1, s0: 106, s1: 122 }, { ribbon: 'funnel10', side: -1, s0: 254, s1: 266 }]);
}
