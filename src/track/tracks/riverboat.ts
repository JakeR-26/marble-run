import { Run } from './lib/run.ts';

/** A river from spring to sea: rapids, falls, a whirlpool, a boat on fire and a delta. */
export function riverboat() {
  return new Run({ id: 'riverboat', name: 'Up The Creek', blurb: 'There was one paddle. It has been voted off.', theme: 'jungle', parTime: 177, way: 'LLLrRlRRr', nerve: 0 })
    .stairs(5, { half: 7, tread: 12, down: 2.4 }, (t) => t.peg(5, 0, 0.7))
    .river(140, { slope: 11.5, bend: 30, lumps: 5 })
    .sweep(140, 46, 57, { slope: 10.5 }, (t) => t.pad(100, 9, -2, 2, 22, 27).slider(60, 0, 0.9, 2.8, 1.8).pad(28, 8, -2, 2, 22, 27))
    .jump(30, 12, { half: 12 }, (t) => t.peg(20, -5, 1).peg(20, 5, 1).peg(10, 0, 1))
    .ring(70, { half: 6.5, slope: 8.5, style: 'wood' }, (up, low) => { up.pad(62, 8, -3, 3, 22, 26).piston(44, -3, 1, 1.4, 2).piston(44, 3, 1, 1.4, 2, 2).windmill(26, 0, 4, 1.6).pad(12, 8, -3, 3, 22, 27); low.pad(64, 8, -3, 3, 20, 25).slider(40, 0, 1.1, 6, 1.7); })
    .forest(66, 8, 4, { slope: 13, r: 0.6 })
    .bend(170, 32, { half: 6 }, (t) => t.pad(60, 8, -2, 2, 20, 26).hammer(28, 0, 0.8, 3.6, 1.8))
    .sink(36, 32, 70, { swirl: 1.5 })
    .trough(110, 38, (t) => t.pad(100, 8, -2, 2, 24, 29).slider(66, 0, 1, 3.2, 1.8).pad(32, 8, -3, 3, 24, 29), { waves: 2, slope: 11.5 })
    .zigzag(5, { slope: 10.5, style: 'wood' }, (t, i) => { if (i % 2) t.hammer(8, 0, 0.9, 3.2, 1.8); else t.pad(14, 7, -2, 2, 18, 24); })
    .islands(5, { half: 7, len: 20, gap: 5, side: 2 }, (t, i) => { if (i % 2) t.peg(9, 0, 0.7); else t.pad(14, 7, -3, 3, 20, 24); })
    .comeback(23, 10.5, (t) => t.pad(136, 9, -2, 2, 22, 27).slider(86, 0, 0.9, 2.8, 1.9).pad(38, 9, -2, 2, 22, 27))
    .plunge(40, 34, (t) => t.pad(14, 9, -3, 3, 24, 30))
    .braid([{ style: 'alt', shape: { R: 5, left: 6, right: 6, railL: 0.6, railR: 0.6 } }, {}, {}], { len: 210, down: 36 }, ([a, c, e], hub) => { a.pad(120, 10, -3, 3, 22, 28).slider(70, 0, 0.8, 2.6, 1.8); c.pad(120, 9, -2, 2, 22, 27).peg(70, 0, 0.5); e.pad(130, 9, -2, 2, 22, 27); hub.peg(12, -5, 0.9).peg(12, 0, 0.9).peg(12, 5, 0.9); })
    .lap(27, 58, { slope: 10, out: 58 }, (t, under) => { t.belt(48, 34, -9, 0, 9).belt(48, 34, 0, 9, 28); under.pad(120, 9, -2, 2, 22, 27).hammer(70, 0, 0.9, 3, 1.8); })
    .stones(8, { half: 4, slope: 8, style: 'wood' }, (s, i, low) => { if (!i) low.slider(90, 0, 1.1, 6, 1.7).slider(56, 0, 1.1, 6, -1.7); if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .finish([{ ribbon: 'zigzag12_0', side: -1, s0: 9, s1: 33 }, { ribbon: 'trough11', side: -1, s0: 110, s1: 118 }, { ribbon: 'trough11', side: 1, s0: 98, s1: 106 }, { ribbon: 'trough11', side: -1, s0: 94, s1: 102 }]);
}
