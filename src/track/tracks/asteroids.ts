import { Run } from './lib/run.ts';

/** Through a belt of rocks, round a small planet, and out between the bits. */
export function asteroids() {
  return new Run({ id: 'asteroids', name: 'Pew Pew', blurb: 'Insert coin. Shoot the big ones. Regret shooting the big ones.', theme: 'space', parTime: 75, way: 'RLLLR', nerve: 0 })
    .board(66, 8, 12, (t) => t.slider(54, -2, 1.6, 5, 1.4).slider(38, 2, 1.3, 5, -1.7).slider(22, -2, 1, 5, 2).slider(10, 2, 0.8, 5, -2.2))
    .orbit(33, 1.1, 14, { slope: 9.5 }, (t) => t.pad(180, 9, -3, 3, 22, 27).slider(120, 0, 1.2, 3.6, 1.6).pad(60, 9, -3, 3, 22, 27))
    .fling(20, 10, { half: 11, boost: 28 }, (t) => t.bumper(14, -4, 1.7).bumper(14, 5, 1.2).bumper(5, 1, 1))
    .sweep(140, 42, 57, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 20, 26).hammer(66, 0, 0.9, 3.4, 1.8).pad(30, 9, -2, 2, 22, 27))
    .islands(5, { half: 6.5, len: 19, gap: 5, side: 1.6, down: 2.5 }, (t, i) => { if (i % 2) t.peg(9, i > 2 ? 2 : -2, 0.9); })
    .lap(26, 58, { slope: 10, out: 56 }, (t, under) => { t.slider(40, 0, 1.8, 6, 1.5).slider(20, 0, 1.8, 6, -1.6); under.pad(110, 9, -2, 2, 22, 27).hammer(60, 0, 1, 3, 1.8); })
    .hops(3, { half: 7.5, up: 10, across: 11, down: 3.5, slope: 10 })
    .jump(31, 11, { half: 11, run: 44 }, (t) => t.bumper(28, 0, 2).bumper(14, -6, 1.4).bumper(14, 6, 1.4))
    .loop(6.5)
    .finish([{ ribbon: 'funnel2', side: -1, s0: 45, s1: 73 }, { ribbon: 'funnel2', side: 1, s0: 10, s1: 29 }, { ribbon: 'lap8', side: 1, s0: 29, s1: 41 }, { ribbon: 'island7_4', side: -1, s0: 2, s1: 14 }]);
}
