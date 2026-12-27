import { Run } from './lib/run.ts';

/** Liquorice laces: three lines that cross over and under each other, twice. */
export function licorice() {
  return new Run({ id: 'licorice', name: 'Allsorts', blurb: 'Nobody likes the plain ones. You will be meeting several of the plain ones.', theme: 'candy', parTime: 88, way: 'RlLRR', nerve: 3, safe: { ledge5: 0.4, lap7: 0.4 } })
    .board(40, 7, 11, (t) => t.slider(28, -3, 1.1, 3, 1.7).slider(14, 3, 1.1, 3, 1.7, 2))
    .braid([{ style: 'metal' }, {}, { style: 'wood' }], { len: 230, down: 38, over: 1 }, ([a, c, e], hub) => { a.pad(130, 10, -3, 3, 22, 28); c.mud(150, 12, -3, 0, 12).mud(100, 12, 0, 3, 12); e.pad(150, 9, -2, 2, 22, 27).hammer(80, 0, 0.8, 2.4, 1.9); hub.bumper(12, -4, 1.2).bumper(12, 4, 1.2); })
    .esses(38, 36, 50, 10, (t) => t.pad(90, 8, -1.5, 1.5, 20, 25).hammer(60, 0, 0.8, 2.6, 1.9))
    .hops(2, { half: 7, up: 9, slope: 10 })
    .lap(25, 57, { slope: 9.5, out: 52 }, (t, under) => { t.bumper(30, -4, 1.2).bumper(30, 4, 1.2).turntable(12, 5, 0, 4); under.mud(110, 12, -3, 0, 12).pad(60, 9, -2, 2, 22, 26); })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .braid([{}, { shape: { R: 6, left: 4, right: 4, railL: 0.5, railR: 0.5 } }, {}], { len: 210, down: 35, swing: 28 }, ([a, c, e], hub) => { a.pad(110, 10, -3, 3, 22, 28); c.pad(140, 8, -2, 2, 22, 27).slider(80, 0, 0.8, 2, 1.8); e.bounce(120, 4, -3, 3, 6).pad(60, 9, -2, 2, 22, 27); hub.piston(12, -4, 1, 1.4, 2).piston(12, 0, 1, 1.4, 2, 1).piston(12, 4, 1, 1.4, 2, 2); })
    .sweep(130, 42, 55, { slope: 9.5 }, (t) => t.pad(80, 8, -2, 2, 22, 26).mud(46, 10, -3, 0, 13))
    .loop(6)
    .pins(5, 7.5, { slope: 13 })
    .finish([{ ribbon: 'ledge5', side: -1, s0: 25, s1: 45 }, { ribbon: 'ledge5', side: -1, s0: 85, s1: 109 }, { ribbon: 'ledge5', side: -1, s0: 121, s1: 137 }, { ribbon: 'ledge5', side: -1, s0: -1, s1: 137 }]);
}
