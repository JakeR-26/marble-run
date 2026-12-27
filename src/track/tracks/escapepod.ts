import { Run } from './lib/run.ts';

/** Off a ship in a hurry: a corridor with doors, a launch tube and a hard landing. */
export function escapepod() {
  return new Run({ id: 'escapepod', name: 'Women And Marbles First', blurb: 'Please place your own mask before assisting any other marble.', theme: 'space', parTime: 55, way: 'RLRL', nerve: 0, safe: { comeback9: 0.4 } })
    .tolls({ slope: 11 })
    .plunge(48, 26, (t) => t.pad(14, 9, -3, 3, 26, 33))
    .loop(6.5)
    .lap(24, 57, { slope: 10.5, out: 52, style: 'metal' }, (t, under) => { t.spinner(36, -4, 3, 1.9).spinner(36, 4, 3, -1.9).bumper(18, 0, 1.5); under.pad(90, 9, -2, 2, 22, 28).hammer(46, 0, 0.9, 3, 2); })
    .cannon(32, 22, 24, { half: 12, len: 54 }, (t) => t.bumper(30, -5, 1.5).bumper(30, 5, 1.5).bumper(16, 0, 1.6))
    .sweep(130, 42, 57, { slope: 10.5 }, (t) => t.pad(90, 9, -2, 2, 22, 27).slider(50, 0, 0.9, 2.8, 2))
    .mills({ n: 3, half: 7.5, slope: 11 })
    .comeback(21, 10.5, (t) => t.pad(120, 9, -2, 2, 22, 27).hammer(70, 0, 0.9, 3, 2).pad(30, 9, -2, 2, 22, 27))
    .crossing({ n: 3, half: 7.5, slope: 11 })
    .finish([{ ribbon: 'sweep7', side: -1, s0: -1, s1: 130 }]);
}
