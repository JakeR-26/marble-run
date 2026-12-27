import { Run } from './lib/run.ts';

/** Layers: deck over deck over deck, every floor full of holes. */
export function trifle() {
  return new Run({ id: 'trifle', name: 'Trifle', blurb: 'Sponge, jelly, custard, cream. Please do not go straight to the bottom layer.', theme: 'candy', parTime: 108, way: 'LRRRRLL', nerve: 3, safe: { comeback13: 0.4 } })
    .board(44, 7.5, 11, (t) => t.bumper(32, 0, 1.3).bumper(20, -4, 1.1).bumper(20, 4, 1.1).mud(12, 8, -3, 3, 12))
    .sieve({ len: 74, rows: 5, half: 7, slope: 8 }, (t) => t.mud(70, 12, -8, 0, 11).mud(50, 12, 0, 8, 11).pad(24, 8, -3, 3, 22, 26))
    .sieve({ len: 66, rows: 5, half: 7, slope: 8, style: 'glass', under: 'metal' }, (t) => t.slider(56, 0, 1, 5, 1.6).slider(34, 0, 1, 5, -1.6).pad(14, 8, -4, 4, 22, 26))
    .trough(60, 26, (t) => t.pad(50, 8, -2, 2, 18, 23).peg(26, 0, 0.7), { slope: 8 })
    .sweep(150, 46, 58, { slope: 9.5 }, (t) => t.pad(100, 9, -2, 2, 20, 25).mud(74, 12, -4, 0, 12).pad(36, 9, -2, 2, 20, 26))
    .jump(27, 8, { half: 10 }, (t) => t.bounce(20, 4, -5, 5, 7))
    .river(110, { slope: 10, bend: 26, lumps: 4 })
    .tower(24, 2, { slope: 9.5, style: 'wood' }, (road, floor) => { road.mud(240, 12, -3, 0, 12).pad(190, 9, -2, 2, 20, 26).hammer(130, 0, 0.9, 3.4, 1.8).pad(70, 9, -2, 2, 20, 26); floor.bumper(30, -5, 1.4).bumper(30, 5, 1.4).bumper(16, 0, 1.4); })
    .flags(3, 7, 2.8, { slope: 9 })
    .loop(6)
    .comeback(21, 10.5, (t) => t.pad(130, 9, -2, 2, 20, 26).mud(90, 12, -4, 0, 13).slider(50, 0, 0.8, 2.6, 1.8))
    .sieve({ len: 80, rows: 6, half: 7.5, slope: 9, under: 'glass' }, (t) => t.piston(70, -4, 1, 1.4, 2).piston(70, 4, 1, 1.4, 2, 2).belt(44, 20, -8, 0, 28).turntable(20, 6, 0, 3))
    .screw(420, 20, { slope: 11 })
    .pinball({ pairs: 2, half: 8, slope: 12 })
    .finish([{ ribbon: 'tower9', side: 1, s0: 2, s1: 106 }, { ribbon: 'tower9', side: 1, s0: 162, s1: 194 }, { ribbon: 'tower9', side: 1, s0: 138, s1: 150 }, { ribbon: 'tower9', side: 1, s0: -1, s1: 250 }]);
}
