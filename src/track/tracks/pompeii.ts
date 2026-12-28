import { Run } from './lib/run.ts';

/** A town with a problem behind it: streets, forum, baths, and out by the harbour. */
export function pompeii() {
  return new Run({ id: 'pompeii', name: 'Should Have Left Tuesday', blurb: 'The mosaic said beware of the dog. Nobody mentioned the mountain.', theme: 'volcano', parTime: 139, way: 'lLLLLRL', nerve: 0, safe: { ring6: 0.4, ring6Under: 0.4 } })
    .zigzag(5, { slope: 10.5 }, (t, i) => { if (i % 2) t.slider(8, 0, 0.9, 3, 1.8); else t.pad(14, 7, -2, 2, 18, 24); })
    .geysers({ slope: 11, half: 8, up: 9 })
    .trough(90, 34, (t) => t.pad(80, 8, -2, 2, 22, 28).slider(50, 0, 1, 3.2, 1.8).pad(24, 8, -3, 3, 22, 28), { waves: 2, slope: 11.5 })
    .crossing({ n: 4, half: 7.5, slope: 11 })
    .sweep(150, 46, 57, { slope: 10 }, (t) => t.pad(110, 9, -2, 2, 20, 26).hammer(66, 0, 0.9, 3.4, 1.8).pad(30, 8, -2, 2, 20, 26))
    .ring(70, { half: 6, slope: 8 }, (up, low) => { for (let i = 0; i < 3; i++) up.peg(60 - i * 18, -3, 0.6).peg(60 - i * 18, 3, 0.6).pad(54 - i * 18, 7, -2, 2, 20, 25); low.piston(60, 0, 1.2, 1.4, 2).piston(40, -5, 1.2, 1.4, 2, 1).piston(40, 5, 1.2, 1.4, 2, 3); })
    .twins(24, 30, { slope: 10.5 }, (l, r) => { l.pad(120, 8, -2, 2, 22, 27).hammer(70, 0, 0.8, 2.4, 2); r.pad(150, 9, -3, 3, 22, 28).peg(80, 0, 0.6); })
    .dish(400, 23, { slope: 10.5, things: 5 })
    .cannon(32, 24, 26, { half: 12, len: 54 }, (t) => t.bounce(30, 4, -10, -2, 8).bounce(18, 4, 2, 10, 8))
    .tower(24, 2, { slope: 9.5 }, (road, floor) => { road.pad(250, 9, -2, 2, 20, 26).hammer(180, 0, 0.9, 3.2, 1.8).pad(110, 9, -2, 2, 20, 26).slider(50, 0, 0.9, 2.6, 1.8); floor.piston(28, -5, 1.2, 1.4, 2).piston(28, 5, 1.2, 1.4, 2, 2).peg(16, 0, 1.1); })
    .lap(26, 57, { slope: 10, out: 56 }, (t, under) => { t.piston(38, -5, 1.2, 1.4, 2).piston(38, 0, 1.2, 1.4, 2, 1).piston(38, 5, 1.2, 1.4, 2, 2); under.pad(110, 9, -2, 2, 22, 27).slider(60, 0, 0.9, 2.8, 1.8); })
    .stairs(6, { half: 7, tread: 11, down: 2.3 }, (t) => t.swing(5, 7))
    .trough(90, 36, (t) => t.pad(80, 8, -2, 2, 24, 29).slider(50, 0, 0.9, 3, 1.8).pad(26, 8, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .finish([{ ribbon: 'tower14', side: -1, s0: 26, s1: 46 }, { ribbon: 'tower14', side: -1, s0: 162, s1: 194 }, { ribbon: 'lap16', side: -1, s0: 29, s1: 45 }, { ribbon: 'tower14', side: -1, s0: 138, s1: 154 }]);
}
