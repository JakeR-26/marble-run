import { Run } from './lib/run.ts';

/** A very tall ice cream: down the wafer, round the glass, and through every layer of it. */
export function sundae() {
  return new Run({ id: 'sundae', name: 'Knickerbocker Glory', blurb: 'Served in a glass taller than the child who ordered it.', theme: 'candy', parTime: 141, way: 'lLLLLRL', nerve: 0 })
    .jump(27, 9, { half: 11 }, (t) => t.bumper(18, -4, 1.3).bumper(18, 4, 1.3))
    .winding(10, 24, {}, (t, i) => { if (i % 3 === 1) t.pad(12, 7, -2, 2, 20, 24); if (i % 3 === 2) t.bumper(6, 0, 1); })
    .humps(70, 12, 3, (t) => t.pad(20, 8, -3, 3, 22, 26).peg(44, -2, 0.7).peg(44, 2, 0.7), { left: 7, right: 7 })
    .tube(120, 38, (t) => t.pad(110, 10, -3, 3, 22, 28).peg(70, 0, 0.6).pad(44, 10, -3, 3, 22, 28), { waves: 2, slope: 12 })
    .pyramid(46, {}, (a, b) => { for (const [t, k] of [[a, 0], [b, 1]] as const) for (let d = 45, i = k; d < t.length - 25; d += 34, i++) { if (i % 2) t.pad(t.length - d, 9, -2, 2, 20, 26); else if (i % 4) t.hammer(t.length - d, 0, 0.8, 2.6, 1.8, i); else t.slider(t.length - d, 0, 0.8, 2.2, 1.8, i); } })
    .geysers({ slope: 11, half: 8, up: 8 })
    .sweep(140, 44, 57, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 20, 26).mud(66, 12, -4, 0, 12).pad(34, 9, -2, 2, 20, 26))
    .funnel(38, 18, 1.75, { slope: 10 }, (t) => t.pad(230, 9, -3, 3, 22, 27).bounce(170, 4, -3, 3, 6).pad(110, 9, -3, 3, 22, 27).slider(60, 0, 1, 3.4, 1.8))
    .holes(4, { half: 7, slope: 8.5 }, (up) => up.pad(8, 7, -3, 3, 22, 26))
    .tower(25, 2, { slope: 9.5, style: 'glass' }, (road, floor) => { road.pad(250, 9, -2, 2, 20, 26).hammer(180, 0, 0.9, 3.2, 1.8).pad(110, 9, -2, 2, 20, 26); floor.bounce(30, 4, -10, -2, 8).bounce(20, 4, 2, 10, 8); })
    .loops(2, 6, 0.8)
    .pinball({ pairs: 2, half: 8, slope: 12.5 })
    .finish([{ ribbon: 'tower13', side: -1, s0: 137, s1: 205 }, { ribbon: 'tower13', side: -1, s0: 29, s1: 57 }, { ribbon: 'sweep10', side: 1, s0: 121, s1: 129 }, { ribbon: 'funnel11', side: -1, s0: 189, s1: 209 }]);
}
