import { Run } from './lib/run.ts';

/** Soft ground, the hard bits in between, and not enough of them. */
export function quicksand() {
  return new Run({ id: 'quicksand', name: 'Sinking Feeling', blurb: 'Do not struggle. Do not wave. Do not take a photograph.', theme: 'jungle', parTime: 54, way: 'lLLL', nerve: 0, safe: { sweep2: 0.4 } })
    .board(76, 7.5, 13, (t) => { for (let i = 0; i < 5; i++) t.mud(70 - i * 14, 9, i % 2 ? -1.5 : -8, i % 2 ? 8 : 1.5, 11); })
    .sweep(150, 42, 53, { slope: 11 }, (t) => t.pad(110, 9, -2, 2, 22, 28).mud(66, 12, -4.2, 0, 13).pad(32, 8, -2, 2, 22, 28))
    .stones(6, { half: 4, slope: 8.5, style: 'wood' }, (s, i, low) => { if (!i) low.mud(80, 14, -11, 0, 12).mud(50, 14, 0, 11, 12); if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .lap(24, 56, { slope: 10.5, out: 50 }, (t, under) => { t.mud(40, 10, -10, 0, 12).mud(26, 10, 0, 10, 12); under.pad(80, 9, -2, 2, 22, 27).slider(40, 0, 0.9, 2.6, 1.8); })
    .river(100, { slope: 11.5, bend: 28, lumps: 4 })
    .zigzag(4, { slope: 10.5, style: 'wood' }, (t, i) => { if (i % 2) t.hammer(8, 0, 0.9, 3.2, 1.9); else t.mud(16, 9, -5, 0, 12); })
    .humps(66, 13, 3, (t) => t.pad(56, 8, -3, 3, 22, 28).peg(22, 0, 0.7), { left: 7, right: 7 })
    .finish([{ ribbon: 'lap4', side: 1, s0: 29, s1: 41 }, { ribbon: 'lap4', side: 1, s0: -1, s1: 41 }]);
}
