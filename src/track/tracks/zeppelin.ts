import { Run } from './lib/run.ts';

/** Round the outside of an airship, along the inside of it, and out of the bottom. */
export function zeppelin() {
  return new Run({ id: 'zeppelin', name: 'Full Of Hot Air', blurb: 'Smoking is not permitted in the smoking room.', theme: 'sky', parTime: 88, way: 'LLLrRlR', nerve: 0, safe: { sweep8: 0.4, lap12: 0.4 } })
    .orbit(32, 1, 12, { slope: 10 }, (t) => t.pad(170, 9, -3, 3, 22, 27).slider(110, 0, 1, 3.4, 1.7).pad(50, 9, -3, 3, 22, 27))
    .mills({ n: 3, half: 7.5, slope: 11 })
    .bend(170, 34, { half: 6 }, (t) => t.pad(60, 8, -2, 2, 20, 26).peg(28, 0, 0.7))
    .tube(120, 34, (t) => t.pad(110, 10, -3, 3, 22, 28).peg(70, 0, 0.6).pad(44, 10, -3, 3, 22, 28), { waves: 2, slope: 12, r: 2.8 })
    .stairs(6, { half: 6.5, tread: 11, down: 2.3 }, (t) => t.swing(5, 6))
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .gusts({ n: 4, half: 7.5, slope: 11, push: 5 })
    .sweep(170, 44, 55, { slope: 10.5 }, (t) => t.pad(130, 9, -2, 2, 22, 28).slider(70, 0, 0.9, 2.8, 1.8))
    .holes(4, { half: 7, slope: 8.5, style: 'metal' }, (up) => up.pad(60, 8, -3, 3, 20, 25).pad(8, 7, -3, 3, 22, 26))
    .jump(30, 11, { half: 12 }, (t) => t.windmill(16, 0, 6, 1.6))
    .lap(26, 57, { slope: 10, out: 54 }, (t, under) => { t.bumper(34, -5, 1.4).bumper(34, 5, 1.4).bumper(20, 0, 1.4); under.pad(100, 9, -2, 2, 22, 27).hammer(56, 0, 0.9, 3, 1.8); })
    .finish([{ ribbon: 'funnel1', side: 1, s0: 136, s1: 148 }, { ribbon: 'funnel1', side: 1, s0: 21, s1: 45 }, { ribbon: 'gusts7', side: -1, s0: 10, s1: 18 }, { ribbon: 'lap12', side: -1, s0: 29, s1: 41 }]);
}
