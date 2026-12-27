import { Run } from './lib/run.ts';

/** The jester's route out of the throne room: quick, silly and mostly through a window. */
export function badjoke() {
  return new Run({ id: 'badjoke', name: 'Bad Joke', blurb: 'How many marbles does it take to fill a moat? The king would like to find out.', theme: 'castle', parTime: 59, way: 'RRLLL', nerve: 6, safe: { sweep5: 0.2 } })
    .mills({ n: 3, half: 7, slope: 12, speed: 1.9 })
    .bend(110, 34, { half: 6 }, (t) => t.hammer(46, 0, 0.9, 3.6, 2).pad(20, 8, -2, 2, 22, 27))
    .fling(18, 9, { half: 11 }, (t) => t.bounce(14, 4, -9, -1, 7).bounce(10, 4, 1, 9, 7))
    .sweep(140, 36, 47, { slope: 10.5 }, (t) => t.pad(100, 9, -2, 2, 22, 27).hammer(56, 0, 0.9, 3.2, 1.9))
    .loops(2, 5.5, 1)
    .tower(21, 1.5, { slope: 10.5 }, (road, floor) => { road.pad(150, 9, -2, 2, 22, 27).slider(100, 0, 0.9, 2.6, 2).pad(50, 9, -2, 2, 22, 27); floor.bumper(26, -5, 1.4).bumper(26, 5, 1.4).bumper(14, 0, 1.4); })
    .jump(29, 9, { half: 10 }, (t) => t.swing(14, 8, 1.8))
    .pinball({ pairs: 1, half: 8, slope: 12 })
    .finish([{ ribbon: 'tower8', side: -1, s0: 18, s1: 102 }, { ribbon: 'loop7Run', side: -1, s0: 2, s1: 10 }, { ribbon: 'loop7Run', side: -1, s0: -1, s1: 10 }, { ribbon: 'tower8', side: -1, s0: -1, s1: 102 }]);
}
