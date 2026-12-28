import { Run } from './lib/run.ts';

/** A very big sandcastle: over the walls, down round the towers and into the moat. */
export function sandcastle() {
  return new Run({ id: 'sandcastle', name: 'Tide\'s Coming In', blurb: 'Planning permission was refused by the sea.', theme: 'beach', parTime: 86, way: 'LRLRL', nerve: 0 })
    .zigzag(4, { slope: 10.5 }, (t, i) => { if (i % 2) t.peg(8, 0, 0.6); else t.pad(14, 7, -2, 2, 18, 24); })
    .tower(23, 1.75, { slope: 9.5 }, (road, floor) => { road.pad(200, 9, -2, 2, 20, 26).slider(140, 0, 0.9, 2.6, 1.8).pad(70, 9, -2, 2, 20, 26); floor.peg(28, -5, 1.1).peg(28, 5, 1.1).peg(16, 0, 1.1); })
    .bridge(70, 5.5, 11, (t) => t.pad(56, 8, -2, 2, 20, 26).hammer(30, 0, 0.9, 3.6, 1.8), { waves: 2, slope: 10 })
    .river(110, { slope: 11, bend: 28, lumps: 4 })
    .winding(8, 23, {}, (t, i) => { if (i % 3 === 1) t.pad(12, 7, -2, 2, 20, 24); if (i % 3 === 2) t.bumper(6, 0, 1); })
    .flags(3, 7.5, 2.8, { slope: 10 })
    .fling(19, 9, { half: 11, boost: 27 }, (t) => t.bumper(13, -4, 1.3).bumper(13, 4, 1.3))
    .dish(400, 22, { slope: 10.5, things: 4 })
    .crossing({ n: 3, half: 7.5, slope: 11.5 })
    .finish([{ ribbon: 'tower2', side: 1, s0: 2, s1: 110 }, { ribbon: 'zigzag1_3', side: 1, s0: 9, s1: 33 }, { ribbon: 'tower2', side: 1, s0: 122, s1: 150 }, { ribbon: 'tower2', side: 1, s0: -1, s1: 150 }]);
}
