import { Run } from './lib/run.ts';

/** Long thin roads with no sides, and other people on them. */
export function tightrope() {
  return new Run({ id: 'tightrope', name: 'Do Not Look Down', blurb: 'Everybody looks down. That is how the rope knows.', theme: 'sky', parTime: 85, way: 'lllrlRl', nerve: 6, safe: { ledge1: 0.4, sweep8: 0.4 } })
    .esses(38, 42, 54, 11, (t) => t.pad(100, 8, -1.5, 1.5, 20, 26))
    .ring(66, { half: 4, slope: 8, under: 10 }, (up, low) => { up.pad(56, 8, -2, 2, 20, 25).bumper(34, 0, 0.8).pad(16, 8, -2, 2, 22, 26); low.slider(56, 0, 1, 6, 1.7); })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .bridge(76, 5, 11, (t) => t.pad(64, 8, -2, 2, 20, 26).hammer(36, 0, 0.9, 3.4, 1.8), { waves: 2, slope: 10 })
    .crossing({ n: 3, half: 6.5, slope: 11 })
    .loop(6)
    .gusts({ n: 5, half: 7, slope: 11, push: 4.5 })
    .sweep(160, 44, 56, { slope: 10 }, (t) => t.pad(120, 9, -2, 2, 20, 26).slider(70, 0, 0.9, 2.8, 1.8).pad(30, 8, -2, 2, 20, 26))
    .tower(25, 2, { slope: 9.5, style: 'glass' }, (road, floor) => { road.pad(250, 9, -2, 2, 20, 26).slider(180, 0, 0.9, 2.6, 1.8).pad(110, 9, -2, 2, 20, 26).peg(50, 0, 0.6); floor.windmill(24, 0, 6, 1.6); })
    .esses(36, 40, 51, 11, (t) => t.pad(90, 8, -1.5, 1.5, 20, 26))
    .ring(74, { half: 3.6, slope: 8, under: 11, style: 'glass' }, (up, low) => { up.pad(64, 8, -2, 2, 22, 26).pad(38, 8, -2, 2, 22, 27).pad(12, 8, -2, 2, 22, 28); low.peg(60, -5, 0.9).peg(60, 5, 0.9).peg(40, 0, 0.9); })
    .finish([{ ribbon: 'ledge1', side: -1, s0: 25, s1: 81 }, { ribbon: 'ledge1', side: 1, s0: 13, s1: 21 }, { ribbon: 'tower9', side: 1, s0: 25, s1: 49 }, { ribbon: 'sweep8', side: 1, s0: 205, s1: 225 }]);
}
