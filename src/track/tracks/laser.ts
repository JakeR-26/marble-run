import { Run } from './lib/run.ts';

/** Very quick, very bright, and over before anybody can explain the rules. */
export function laser() {
  return new Run({ id: 'laser', name: 'Mind The Beams', blurb: 'The glasses were ten pounds extra. You said you would be fine.', theme: 'neon', parTime: 44, way: 'LRLRLR', nerve: 0, safe: { hurdles1: 1.6, sweep4: 0.4 } })
    .hurdles(3, { half: 7, slope: 13, h: 0.35 })
    .loops(2, 6, 0.6)
    .sweep(150, 45, 57, { slope: 11 }, (t) => t.pad(110, 9, -2, 2, 24, 29).slider(66, 0, 0.9, 2.8, 2).pad(30, 8, -2, 2, 24, 29))
    .lap(25, 57, { slope: 10.5, out: 50 }, (t, under) => { t.spinner(28, 0, 5, 1.8); under.pad(90, 9, -2, 2, 24, 28).hammer(46, 0, 0.9, 3, 2); })
    .trough(80, 34, (t) => t.pad(70, 8, -2, 2, 24, 30).piston(46, 0, 0.9, 1.3, 2.2).pad(22, 8, -3, 3, 24, 30), { slope: 12.5 })
    .screw(400, 21, { slope: 12, pads: 3 })
    .finish([{ ribbon: 'sweep4', side: 1, s0: 146, s1: 166 }, { ribbon: 'lap5', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap5', side: -1, s0: -1, s1: 41 }]);
}
