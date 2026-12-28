import { Run } from './lib/run.ts';

/** Plastic bricks: studs to hop over, steps, walls, and a very tall tower of them. */
export function blocks() {
  return new Run({ id: 'blocks', name: 'Do Not Step On It', blurb: 'Two thousand bricks, one bare foot, half past three in the morning.', theme: 'toybox', parTime: 117, way: 'lllrl', nerve: 0 })
    .hurdles(4, { half: 7, slope: 12 })
    .zigzag(5, { slope: 10.5 }, (t, i) => { if (i % 2) t.piston(8, -1.6, 0.9, 1.2, 2).piston(8, 1.6, 0.9, 1.2, 2, 2); else t.pad(14, 7, -2, 2, 18, 23); })
    .stairs(7, { half: 6.5, tread: 10, down: 2.3 }, (t) => t.swing(5, 6))
    .ring(66, { half: 5.5, slope: 8 }, (up, low) => { up.pad(58, 8, -3, 3, 20, 25).bumper(40, -2.5, 1).bumper(28, 2.5, 1).pad(14, 8, -3, 3, 22, 26); low.peg(60, -5, 0.8).peg(60, 5, 0.8).peg(44, 0, 0.8); })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .piano({ rows: 5, keys: 4, half: 7, slope: 11 })
    .sweep(150, 44, 57, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 20, 26).hammer(60, 0, 0.9, 3.4, 1.8))
    .lanes(4, 64, { w: 2.7, slope: 10 }, (t, i) => { t.peg(46 - i * 6, 0, 0.6).pad(24 - i * 3, 8, -2, 2, 22, 27); })
    .tower(24, 2.25, { slope: 9.5 }, (road, floor) => { road.pad(290, 9, -2, 2, 20, 26).slider(220, 0, 0.9, 2.6, 1.8).pad(150, 9, -2, 2, 20, 26).hammer(80, 0, 0.9, 3.2, 1.8); floor.bumper(30, -5, 1.4).bumper(30, 5, 1.4).bumper(16, 0, 1.4); })
    .fling(19, 9, { half: 11, boost: 27 }, (t) => t.peg(14, -4, 0.8).peg(14, 4, 0.8))
    .hurdles(3, { half: 7, slope: 12 })
    .loop(6)
    .finish([{ ribbon: 'tower9', side: 1, s0: 50, s1: 86 }, { ribbon: 'sweep7', side: 1, s0: 137, s1: 145 }, { ribbon: 'tower9', side: 1, s0: 202, s1: 234 }, { ribbon: 'tower9', side: 1, s0: 174, s1: 194 }]);
}
