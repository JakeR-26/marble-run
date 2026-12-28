import { Run } from './lib/run.ts';

/** A machine that wants to be sure it is you: barriers, tubes, and round again. */
export function password() {
  return new Run({ id: 'password', name: 'Forgotten Password', blurb: 'Must contain a capital, a number, a hieroglyph and the name of your first marble.', theme: 'neon', parTime: 130, way: 'RrLRrRLr', nerve: 0, safe: { lap10: 0.4 } })
    .tolls({ slope: 11.5 })
    .braid([{}, {}, {}], { len: 200, down: 34 }, ([a, c, e], hub) => { a.pad(120, 10, -3, 3, 22, 28); c.slider(130, 0, 0.8, 2, 1.8).slider(80, 0, 0.8, 2, -1.8); e.pad(130, 9, -2, 2, 22, 27); hub.piston(12, -5, 1, 1.4, 2).piston(12, 0, 1, 1.4, 2, 1).piston(12, 5, 1, 1.4, 2, 2); })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .holes(5, { half: 7, slope: 8.5, style: 'glass' }, (up) => up.pad(74, 8, -3, 3, 22, 26).pad(8, 7, -3, 3, 24, 28))
    .loops(3, 5.5, 0.5)
    .lap(26, 57, { slope: 10, out: 56 }, (t, under) => { t.spinner(38, -4, 3.4, 2).spinner(38, 4, 3.4, -2).peg(18, 0, 1); under.pad(110, 9, -2, 2, 24, 28).slider(60, 0, 0.9, 2.8, 1.8); })
    .belts({ swaps: 3, half: 7.5, slope: 10, each: 17 })
    .screw(480, 21, { slope: 12, pads: 3 })
    .hurdles(4, { half: 7, slope: 12 })
    .terraces(3, { half: 7, len: 50, slope: 11.5 }, (t, i) => { t.pad(42, 8, -3, 3, 22, 26); if (i % 2) t.piston(22, -3, 0.9, 1.3, 2).piston(22, 3, 0.9, 1.3, 2, 2); else t.slider(22, 0, 0.9, 4, 1.8); })
    .split(130, 20, { x: -18, down: 10, fn: (t) => { t.slider(24, 0, 0.8, 2.4, 1.8); } }, { x: 16, down: 11, shape: { R: 2.3, left: 7.2, right: 7.2 }, style: 'glass' })
    .piano({ rows: 5, keys: 4, half: 7, slope: 11.5 })
    .tolls({ slope: 11.5 })
    .finish([{ ribbon: 'terrace14', side: -1, s0: 37, s1: 53 }, { ribbon: 'terrace15', side: 1, s0: 37, s1: 49 }, { ribbon: 'terrace14', side: -1, s0: -1, s1: 53 }, { ribbon: 'terrace15', side: 1, s0: -1, s1: 49 }]);
}
