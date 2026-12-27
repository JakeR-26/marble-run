import { Run } from './lib/run.ts';

/** Off a bouncy castle, down a water chute and over the pool. */
export function lilo() {
  return new Run({ id: 'lilo', name: 'Lilo And Stitches', blurb: 'One careful owner, one careless rock pool, eleven sticking plasters.', theme: 'beach', parTime: 61, way: 'lLLLL', nerve: 3, safe: { sweep9: 0.4 } })
    .geysers({ slope: 11, half: 8, up: 8, len: 48 })
    .trough(110, 36, (t) => t.pad(100, 8, -2, 2, 24, 29).bounce(64, 4, -3, 3, 6).pad(36, 8, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .jump(29, 9, { half: 11 }, (t) => t.bounce(22, 4, -10, 0, 9).bounce(12, 4, 0, 10, 9))
    .lap(24, 57, { slope: 10, out: 52 }, (t, under) => { t.bumper(32, -5, 1.6).bumper(32, 5, 1.6).bumper(18, 0, 1.8); under.pad(90, 9, -2, 2, 22, 27).slider(46, 0, 0.9, 2.6, 1.9); })
    .screw(400, 19, { slope: 12 })
    .hops(3, { half: 7.5, up: 9.5, across: 10, down: 3.5, slope: 10 })
    .loop(6)
    .sweep(140, 42, 57, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 22, 27).bounce(60, 4, -3, 2, 6).pad(28, 9, -2, 2, 22, 27))
    .humps(60, 12, 3, (t) => t.pad(54, 8, -3, 3, 22, 27), { left: 8, right: 8, slope: 10 })
    .finish([{ ribbon: 'lap5', side: 1, s0: 29, s1: 41 }, { ribbon: 'lap5', side: 1, s0: -1, s1: 41 }]);
}
