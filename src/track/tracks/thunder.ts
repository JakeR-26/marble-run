import { Run } from './lib/run.ts';

/** A front coming through: breeze, gale, thunderbolts, downpour, and a short bright spell. */
export function thunder() {
  return new Run({ id: 'thunder', name: 'Mostly Cloudy', blurb: 'Sunny intervals between twelve and quarter past. Take a coat, and a helmet.', theme: 'sky', parTime: 113, way: 'LRRlLRLR', nerve: 6, safe: { comeback15: 0.4 } })
    .gusts({ n: 4, half: 7.5, slope: 9, push: 4 })
    .sweep(120, 42, 57, { slope: 10 }, (t) => t.wind(90, 40, 3).pad(46, 8, -2, 2, 20, 26))
    .hammers({ n: 5, half: 6.5, slope: 11, speed: 2 })
    .fling(18, 8, { half: 10 }, (t) => t.windmill(10, 0, 4.4, 1.8))
    .trough(120, 34, (t) => t.wind(110, 40, 6).wind(60, 40, -6).pad(100, 8, -2, 2, 22, 27).pad(30, 8, -2, 2, 22, 27), { waves: 2, slope: 11 })
    .stairs(6, { half: 6.5, tread: 10, down: 2.2 }, (t) => t.swing(5, 6))
    .lap(26, 58, { slope: 10, out: 56 }, (t, under) => { t.wind(50, 24, 8).bumper(20, -4, 1.3).bumper(20, 4, 1.3); under.pad(110, 9, -2, 2, 22, 27).hammer(60, 0, 1, 3, 2); })
    .plunge(46, 24, (t) => t.pad(14, 9, -3, 3, 26, 32))
    .mills({ n: 4, half: 7.5, slope: 11, speed: 1.8 })
    .split(130, 20, { x: -18, down: 10, shape: { R: 6, left: 5, right: 5, railL: 0.3, railR: 0.3 }, fn: (t) => { t.wind(20, 16, 6); } }, { x: 16, down: 11, shape: { R: 2.3, left: 7.2, right: 7.2 }, style: 'glass' })
    .geysers({ slope: 10.5, half: 8, up: 7 })
    .comeback(23, 10.5, (t) => t.pad(140, 9, -2, 2, 20, 26).wind(100, 30, 3).hammer(50, 0, 0.9, 3, 1.9))
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .jump(31, 12, { half: 12, run: 44 }, (t) => t.bumper(28, 0, 1.6).bumper(14, -6, 1.4).bumper(14, 6, 1.4))
    .screw(540, 21, { slope: 11.5, pads: 3 })
    .gusts({ n: 3, half: 7, slope: 10, push: 6 })
    .tolls({ slope: 10.5 })
    .finish([{ ribbon: 'comeback15', side: -1, s0: 62, s1: 70 }, { ribbon: 'comeback15', side: -1, s0: -1, s1: 70 }]);
}
