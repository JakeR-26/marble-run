import { Run } from './lib/run.ts';

/** Treacle: sticky floors with thin clean lines through them, for whoever can hold one. */
export function toffee() {
  return new Run({ id: 'toffee', name: 'Stuck On You', blurb: 'Chew every mouthful two hundred times. You have no choice.', theme: 'candy', parTime: 86, way: 'lllrlR', nerve: 6, safe: { sweep9: 0.4 } })
    .board(70, 7.5, 12, (t) => { for (let i = 0; i < 4; i++) t.mud(64 - i * 15, 9, i % 2 ? -1 : -8, i % 2 ? 8 : 1, 11); })
    .sweep(130, 42, 57, { slope: 11 }, (t) => t.pad(100, 9, -2, 2, 22, 27).mud(66, 14, -4.2, 0, 12).pad(36, 9, -2, 2, 20, 26))
    .lanes(3, 66, { w: 3.4, slope: 11 }, (t, i) => { t.mud(60 - i * 14, 13, -3.4, 3.4, 11).pad(38 - i * 12, 9, -2.4, 2.4, 22, 27); })
    .river(110, { slope: 11.5, bend: 28, lumps: 4 })
    .esses(38, 40, 51, 11, (t) => t.pad(100, 8, -1.5, 1.5, 20, 26).mud(56, 8, -3, 0, 13))
    .tower(24, 2, { slope: 10, style: 'wood' }, (road, floor) => { road.mud(240, 11, -3, 0, 12).pad(190, 9, -2, 2, 20, 26).slider(130, 0, 0.9, 2.6, 1.8).pad(70, 9, -2, 2, 20, 26); floor.mud(34, 9, -12, -2, 11).mud(20, 9, 2, 12, 11).peg(12, 0, 1); })
    .loop(6)
    .sweep(150, 42, 54, { slope: 10.5 }, (t) => t.pad(110, 9, -2, 2, 22, 28).hammer(60, 0, 0.9, 3.2, 1.8))
    .stones(6, { half: 3.8 }, (s, i, low) => { if (!i) low.mud(70, 12, -10, 0, 12).mud(44, 12, 0, 10, 12); if (i % 2) s.pad(10, 7, -2, 2, 20, 25); })
    .crossing({ n: 4, half: 7.5, slope: 12 })
    .finish([{ ribbon: 'tower6', side: 1, s0: 2, s1: 54 }, { ribbon: 'ledge5', side: -1, s0: 122, s1: 154 }, { ribbon: 'tower6', side: 1, s0: 166, s1: 194 }, { ribbon: 'ledge5', side: 1, s0: 150, s1: 162 }]);
}
