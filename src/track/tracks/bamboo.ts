import { Run } from './lib/run.ts';

/** A bamboo forest: tall green posts, creaking bridges and one very large round animal. */
export function bamboo() {
  return new Run({ id: 'bamboo', name: 'Pandamonium', blurb: 'Eats, shoots, leaves, comes back for the leaves.', theme: 'jungle', parTime: 85, way: 'lLLLL', nerve: 0, safe: { sweep5: 0.4, lap7: 0.4 } })
    .forest(66, 8, 5, { slope: 13, r: 0.42 })
    .bridge(74, 5.5, 11, (t) => t.pad(60, 8, -2, 2, 20, 26).slider(32, 0, 0.9, 3.4, 1.8), { waves: 2, slope: 10 })
    .orbit(30, 1.25, 11, { slope: 10 }, (t) => t.pad(190, 9, -3, 3, 22, 27).bumper(130, 0, 1.1).pad(70, 9, -3, 3, 22, 27))
    .stones(6, { half: 3.8, slope: 8, style: 'wood' }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .sweep(140, 44, 56, { slope: 10.5 }, (t) => t.pad(100, 9, -2, 2, 22, 27).peg(60, -1, 0.5).peg(48, 1.5, 0.5).pad(28, 8, -2, 2, 22, 27))
    .slalom(6, 20, { slope: 12.5, off: 2.4 })
    .lap(25, 57, { slope: 10, out: 56 }, (t, under) => { for (let i = 0; i < 5; i++) t.peg(44 - i * 8, i % 2 ? 4 : -4, 0.6).peg(44 - i * 8, i % 2 ? -1 : 1, 0.6); under.pad(100, 9, -2, 2, 22, 27).hammer(50, 0, 0.9, 3, 1.8); })
    .gusts({ n: 3, half: 7.5, slope: 11.5, push: 4.5 })
    .loop(6)
    .finish([{ ribbon: 'funnel3', side: -1, s0: 10, s1: 69 }, { ribbon: 'funnel3', side: 1, s0: 85, s1: 101 }, { ribbon: 'lap7', side: 1, s0: 29, s1: 41 }, { ribbon: 'funnel3', side: -1, s0: -1, s1: 69 }]);
}
