import { Run } from './lib/run.ts';

/** Full of holes, and very quick. */
export function pumice() {
  return new Run({ id: 'pumice', name: 'Light As A Rock', blurb: 'Floats in water, removes dead skin, ends friendships.', theme: 'volcano', parTime: 68, way: 'lLrLRL', nerve: 6, safe: { lap3: 0.4, sweep4: 0.4, sweep5: 0.4, ledge6: 0.4 } })
    .holes(4, { half: 7, slope: 9, style: 'main' }, (up) => up.pad(60, 8, -3, 3, 22, 26).pad(8, 7, -3, 3, 22, 26))
    .plunge(38, 22, (t) => t.pad(14, 9, -3, 3, 26, 32))
    .lap(24, 56, { slope: 10.5, out: 50 }, (t, under) => { t.piston(24, -4, 1.1, 1.4, 2).piston(24, 4, 1.1, 1.4, 2, 2); under.pad(80, 9, -2, 2, 22, 27).slider(40, 0, 0.9, 2.6, 1.8); })
    .sweep(150, 44, 54, { slope: 11 }, (t) => t.pad(110, 9, -2, 2, 22, 28).peg(60, 0, 0.6))
    .sweep(160, 36, 43, { slope: 12, inner: 2.6, wide: 3.8 }, (t) => t.pad(130, 9, -2, 2, 24, 30).peg(84, 0, 0.6).pad(60, 9, -2, 2, 24, 30))
    .esses(40, 38, 48, 11.5, (t) => t.pad(100, 8, -1.5, 1.5, 22, 27).peg(56, 1, 0.6))
    .fling(19, 9, { half: 11, boost: 27 }, (t) => t.bumper(13, 0, 1.4))
    .gusts({ n: 5, half: 5.5, slope: 11.5, push: 6.5 })
    .zigzag(4, { slope: 11 }, (t, i) => { if (i % 2) t.hammer(8, 0, 0.9, 3.2, 2); else t.pad(14, 7, -2, 2, 20, 25); })
    .finish([{ ribbon: 'sweep4', side: 1, s0: 37, s1: 57 }, { ribbon: 'sweep4', side: 1, s0: -1, s1: 105 }]);
}
