import { Run } from './lib/run.ts';

/** A train set: conveyor lines, points where three tracks swap over, a viaduct and a tunnel. */
export function trainset() {
  return new Run({ id: 'trainset', name: 'Leaves On The Line', blurb: 'A replacement marble service is in operation. Please listen for further crashes.', theme: 'toybox', parTime: 82, way: 'RLLRLR', nerve: 3, safe: { comeback12: 0.4 } })
    .belts({ swaps: 2, half: 6.5, slope: 9 })
    .bend(90, 44, { half: 5.5 }, (t) => t.pad(40, 8, -2, 2, 20, 25).hammer(20, 0, 0.8, 4, 1.8))
    .bridge(80, 5, 8, (t) => t.swing(40, 5, 1.7), { railL: 0.5, railR: 0.5, waves: 2 })
    .braid([{}, {}, {}], { len: 220, down: 36 }, ([a, c, e], hub) => { a.pad(120, 10, -3, 3, 22, 28); c.hammer(150, 0, 0.8, 2.6, 1.9).hammer(80, 0, 0.8, 2.6, -1.9); e.pad(140, 9, -2, 2, 22, 27).pad(50, 9, -2, 2, 22, 27); hub.swing(10, 8, 1.5); })
    .sweep(170, 46, 55, { slope: 9 }, (t) => t.belt(120, 16, 0, 4, 28).belt(120, 16, -4, 0, 12).pad(50, 8, -2, 2, 20, 26))
    .tolls({ slope: 9 })
    .screw(400, 24, { slope: 10 }, (t) => t.piston(60, 0, 0.8, 1.2, 2))
    .humps(66, 11, 3, (t) => t.pad(60, 8, -3, 3, 22, 26))
    .lap(24, 56, { slope: 10, out: 50 }, (t, under) => { t.piston(26, -4, 1, 1.4, 2).piston(26, 4, 1, 1.4, 2, 2); under.pad(90, 9, -2, 2, 22, 26); })
    .comeback(20, 10, (t) => t.pad(110, 9, -2, 2, 20, 25).slider(60, 0, 0.8, 2.6, 1.7).belt(30, 16, -4, 0, 28))
    .piano({ rows: 5, keys: 4, half: 7, slope: 10 })
    .finish([{ ribbon: 'lap11', side: 1, s0: 29, s1: 41 }, { ribbon: 'lap11', side: 1, s0: -1, s1: 41 }]);
}
