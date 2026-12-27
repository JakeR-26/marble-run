import { Run } from './lib/run.ts';

/** Round the walls and into the water, round again and into it again. */
export function moat() {
  return new Run({ id: 'moat', name: 'Moat Point', blurb: 'The drawbridge is up. This has been discussed, at length, from the bottom.', theme: 'castle', parTime: 88, way: 'LRLLRLR', nerve: -3, safe: { sweep6: 1.6 } })
    .gusts({ n: 3, half: 7, slope: 10, push: 4 })
    .tower(26, 1.5, { slope: 9.5 }, (road, floor) => { road.pad(200, 9, -2, 2, 20, 26).hammer(140, 0, 0.9, 3.4, 1.8).pad(70, 9, -2, 2, 20, 26); floor.mud(36, 14, -10, 0, 12).bumper(16, 5, 1.6); })
    .river(110, { slope: 11, bend: 28, lumps: 4 })
    .bridge(84, 5.5, 9, (t) => t.hammer(54, 0, 1, 4.4, 1.8).hammer(28, 0, 1, 4.4, -1.8), { waves: 2 })
    .sweep(150, 48, 62, { slope: 9 }, (t) => t.pad(90, 9, -2, 2, 18, 22).slider(60, 0, 0.9, 2.8, 1.8).pad(28, 9, -2, 2, 22, 27))
    .tee({ down: 8, len: 46 }, (t) => t.mud(38, 14, -5, 0, 12).piston(16, 3, 0.9, 1.4, 2))
    .tower(21, 2, { slope: 10, style: 'wood' }, (road, floor) => { road.pad(210, 9, -2, 2, 20, 25).piston(150, 1, 0.9, 1.4, 2).pad(90, 9, -2, 2, 20, 25).hammer(40, 0, 0.9, 3, 1.9); floor.windmill(26, 0, 6, 1.6); })
    .loop(5.5, { shift: 11 })
    .flags(3, 7.5, 2.8, { slope: 10 })
    .pinball({ pairs: 1, half: 8, slope: 12 })
    .finish([{ ribbon: 'tower8', side: -1, s0: 13, s1: 105 }, { ribbon: 'gusts1', side: 1, s0: 10, s1: 26 }, { ribbon: 'tower2', side: 1, s0: 105, s1: 129 }, { ribbon: 'gusts1', side: -1, s0: 10, s1: 18 }]);
}
