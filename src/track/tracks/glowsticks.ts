import { Run } from './lib/run.ts';

/** A dance floor at one in the morning: strobes of rollers, a big glowing pipe, and out into the car park. */
export function glowsticks() {
  return new Run({ id: 'glowsticks', name: 'Crack And Shake', blurb: 'Bend until it snaps. No, the stick.', theme: 'neon', parTime: 56, way: 'LLRR', nerve: 0, safe: { lap8: 0.4 } })
    .discs({ n: 4, r: 5, half: 7.5, slope: 11, spin: 3.4 })
    .tube(120, 40, (t) => t.pad(110, 10, -3, 3, 24, 30).pad(50, 10, -3, 3, 24, 30), { waves: 2, slope: 14 })
    .loop(6)
    .pinball({ pairs: 1, half: 8, slope: 12 })
    .sweep(140, 40, 57, { slope: 10.5 }, (t) => t.spinner(90, 0.5, 2.6, 2).pad(50, 9, -2, 2, 22, 27))
    .fling(17, 8, { half: 10 }, (t) => t.bounce(14, 4, -8, -1, 7).bounce(10, 4, 1, 8, 7))
    .lap(24, 57, { slope: 10, out: 50 }, (t, under) => { t.turntable(26, 7, 0, 4); under.pad(80, 9, -2, 2, 22, 27); })
    .piano({ rows: 5, keys: 5, half: 7.5, slope: 11, r: 0.8, speed: 2.8 })
    .finish([{ ribbon: 'lap8', side: -1, s0: 29, s1: 37 }, { ribbon: 'lap8', side: -1, s0: -1, s1: 37 }]);
}
