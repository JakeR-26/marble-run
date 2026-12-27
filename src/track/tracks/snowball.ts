import { Run } from './lib/run.ts';

/** Every piece is a bit bigger than the one before: bends, bumps, loops and drops all grow on the way down. */
export function snowball() {
  return new Run({ id: 'snowball', name: 'Snowballing', blurb: 'It started as a very small problem at the top of a hill.', theme: 'snow', parTime: 74, way: 'lLLLLR', nerve: 3, safe: { sweep5: 0.4, sweep10: 0.4 } })
    .humps(50, 8, 3, (t) => t.pad(44, 8, -3, 3, 20, 25), { left: 7, right: 7 })
    .bend(90, 26, { half: 6 }, (t) => t.pad(26, 8, -2, 2, 20, 25))
    .jump(24, 5, { half: 9, run: 30 }, (t) => t.bumper(16, 0, 1))
    .sweep(120, 38, 56, { slope: 10 }, (t) => t.pad(80, 9, -2, 2, 20, 26).slider(40, 0, 0.9, 2.6, 1.8))
    .loop(5)
    .board(50, 8, 11, (t) => t.bumper(40, -4, 1).bumper(34, 3, 1.3).bumper(22, -3, 1.7).bumper(10, 3, 2.1))
    .jump(28, 8, { half: 10 }, (t) => t.bumper(18, -4, 1.4).bumper(18, 4, 1.4))
    .sweep(160, 50, 58, { slope: 10 }, (t) => t.pad(130, 9, -2, 2, 22, 27).hammer(80, 0, 1, 3.4, 1.8).pad(36, 9, -2, 2, 22, 27))
    .loop(7)
    .humps(76, 14, 3, (t) => t.pad(70, 8, -3, 3, 22, 27), { left: 8, right: 8 })
    .lap(29, 58, { slope: 10, out: 62 }, (t, under) => { t.slider(40, 0, 2, 6, 1.5).slider(20, 0, 2, 6, -1.5); under.pad(130, 9, -2, 2, 22, 27).hammer(70, 0, 1.1, 3, 1.8); })
    .jump(32, 13, { half: 12, run: 48 }, (t) => t.bumper(30, 0, 2).bumper(16, -7, 1.8).bumper(16, 7, 1.8))
    .geysers({ slope: 11, half: 8.5, up: 9 })
    .discs({ n: 2, r: 7.5, half: 8.5, slope: 11 })
    .finish([{ ribbon: 'lap13', side: -1, s0: 33, s1: 45 }, { ribbon: 'lap13', side: -1, s0: -1, s1: 45 }]);
}
