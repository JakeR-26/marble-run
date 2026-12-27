import { Run } from './lib/run.ts';

/** A stave: long parallel lines, with keys, drums and one very big finish. */
export function karaoke() {
  return new Run({ id: 'karaoke', name: 'Karaoke Night', blurb: 'Everyone gets one song. Yours is mostly shouting on the way down.', theme: 'neon', parTime: 95, way: 'lLLLL', nerve: 6, safe: { sweep7: 0.4 } })
    .piano({ rows: 5, keys: 6, half: 8, slope: 10, r: 0.75 })
    .braid([{}, {}, {}], { len: 230, down: 38, over: 1 }, ([a, c, e], hub) => { a.pad(120, 10, -3, 3, 22, 28); c.piston(150, -1, 0.8, 1.3, 2.4).piston(100, 1, 0.8, 1.3, 2.4, 2); e.pad(150, 9, -2, 2, 22, 27).bounce(80, 4, -3, 3, 6); hub.turntable(16, 5, -4, 4).turntable(16, 5, 4, -4); })
    .loops(2, 5.5, 1)
    .sweep(150, 42, 57, { slope: 10 }, (t) => t.pad(110, 9, -2, 2, 20, 26).piston(76, -1, 0.9, 1.4, 2.2).piston(60, 1, 0.9, 1.4, 2.2, 2).pad(30, 9, -2, 2, 22, 27))
    .crossing({ n: 4, half: 7.5, slope: 11 })
    .jump(29, 9, { half: 10 }, (t) => t.swing(12, 8, 1.7))
    .twins(22, 28, { slope: 10.5 }, (l, r) => { l.pad(110, 8, -2, 2, 22, 27).hammer(60, 0, 0.8, 2.4, 2); r.pad(140, 9, -3, 3, 22, 28).slider(80, 0, 0.8, 2.4, 1.8); })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.spinner(34, -4, 3, 1.8).spinner(34, 4, 3, -1.8); under.pad(100, 9, -2, 2, 22, 27).hammer(56, 0, 0.9, 3, 1.9); })
    .screw(420, 20, { slope: 11.5 })
    .piano({ rows: 6, keys: 5, half: 8, slope: 11, r: 0.8 })
    .finish([{ ribbon: 'lap15', side: 1, s0: 29, s1: 41 }, { ribbon: 'lap15', side: 1, s0: -1, s1: 41 }]);
}
