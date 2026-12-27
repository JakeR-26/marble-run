import { Run } from './lib/run.ts';

/** Creepers: long twisting stems winding round one another, and gaps where the good ones snapped. */
export function vines() {
  return new Run({ id: 'vines', name: 'Vine Dining', blurb: 'Swings through the trees once a day. Twice if the tree is also swinging.', theme: 'jungle', parTime: 95, way: 'lLLLL', nerve: 0 })
    .bridge(80, 5.5, 9, (t) => t.swing(50, 5.5, 1.7).swing(24, 5.5, 1.7, 2), { waves: 2 })
    .twins(22, 28, { slope: 10.5 }, (l, r) => { l.pad(110, 8, -2, 2, 22, 27).hammer(60, 0, 0.8, 2.4, 2); r.pad(140, 9, -3, 3, 22, 28).slider(80, 0, 0.8, 2.4, 1.8); })
    .fling(18, 8, { half: 10 }, (t) => t.swing(10, 8, 1.8))
    .trough(100, 34, (t) => t.pad(90, 8, -2, 2, 24, 29).peg(60, 2.4, 0.8).peg(40, -2.4, 0.8), { waves: 2, slope: 11.5 })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .braid([{ style: 'wood' }, { style: 'alt' }, { style: 'main' }], { len: 220, down: 36, over: 1 }, ([a, c, e], hub) => { a.pad(120, 10, -3, 3, 22, 28); c.mud(140, 14, -3, 0, 12).hammer(80, 0, 0.8, 2.6, 1.9); e.pad(140, 9, -2, 2, 22, 27).bounce(80, 4, -3, 3, 6); hub.spinner(16, 0, 5, 1.7); })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.swing(42, 9, 1.6).swing(20, 9, 1.6, 2); under.pad(100, 9, -2, 2, 22, 27).slider(56, 0, 0.9, 2.8, 1.8); })
    .screw(500, 20, { slope: 11.5 })
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .jump(30, 10, { half: 11 }, (t) => t.peg(22, -5, 1).peg(22, 0, 1).peg(22, 5, 1).bounce(10, 4, -4, 4, 7))
    .hammers({ n: 4, half: 6.5, slope: 11.5 })
    .finish([{ ribbon: 'lap13', side: 1, s0: 49, s1: 57 }, { ribbon: 'lap13', side: 1, s0: 29, s1: 41 }]);
}
