import { Run } from './lib/run.ts';

/** A box of surprises the size of a house: everything on it either pops up, goes off or throws you. */
export function jackbox() {
  return new Run({ id: 'jackbox', name: 'Do Not Wind Up', blurb: 'Turn the handle. Wait for it. Wait for it. You were told about the handle.', theme: 'toybox', parTime: 169, way: 'LLLRLRRrLLR', nerve: -8, safe: { comeback6: 0.4, bay15: 0.4, trough24: 0.8 } })
    .geysers({ slope: 10, up: 7 })
    .cannon(26, 15, 12, {}, (t) => t.bumper(24, -5, 1.2).bumper(24, 5, 1.2).piston(10, 0, 1.2, 1.4, 2))
    .bend(110, 36, { half: 5.5 }, (t) => t.piston(50, -2, 0.9, 1.4, 2.2).piston(36, 2, 0.9, 1.4, 2.2, 2).pad(18, 8, -2, 2, 20, 26))
    .hops(4, { half: 7.5, up: 9, across: 10, down: 3, slope: 9 })
    .comeback(22, 10, (t) => t.pad(130, 9, -2, 2, 20, 26).bounce(90, 4, -3, 3, 6).hammer(40, 0, 0.9, 3, 1.8))
    .sieve({ len: 72, rows: 5, half: 6.5, slope: 8 }, (t) => t.piston(60, -4, 1, 1.4, 2).piston(60, 4, 1, 1.4, 2, 2).pad(26, 8, -3, 3, 22, 26))
    .loops(3, 5, 0.7)
    .tower(23, 2.5, { slope: 9 }, (road, floor) => { for (let i = 0; i < 5; i++) road.piston(300 - i * 58, i % 2 ? 1.6 : -1.6, 0.9, 1.4, 2, i * 1.2); road.pad(150, 9, -2, 2, 20, 25); floor.bounce(26, 5, -6, 6, 7); })
    .piano({ rows: 7, keys: 5, half: 8, r: 0.8, slope: 11 })
    .sweep(180, 44, 57, { slope: 9.5 }, (t) => t.pad(130, 9, -2, 2, 20, 26).bounce(90, 4, -4, 0, 6).pad(50, 9, -2, 2, 20, 26))
    .cannon(30, 20, 20, { len: 54, half: 11 }, (t) => t.piston(30, -6, 1.1, 1.5, 2).piston(30, -2, 1.1, 1.5, 2, 1).piston(30, 2, 1.1, 1.5, 2, 2).piston(30, 6, 1.1, 1.5, 2, 3))
    .braid([{}, {}, {}], { len: 210, down: 34 }, ([a, c, e], hub) => { a.pad(120, 10, -3, 3, 22, 28); c.piston(120, -1, 0.8, 1.3, 2).piston(70, 1, 0.8, 1.3, 2, 2); e.bounce(110, 4, -3, 3, 6).pad(60, 9, -2, 2, 22, 27); hub.turntable(18, 6, 0, 4); })
    .dish(500, 22, { slope: 9.5, things: 7 })
    .board(64, 8, 11, (t) => t.flipper(50, -7.6, 5, 40, 3).flipper(50, 7.6, 5, 140, -3).bumper(36, 0, 1.4).flipper(22, -7.6, 5, 40, 3).flipper(22, 7.6, 5, 140, -3))
    .jump(30, 10, { half: 11, run: 40 }, (t) => t.bounce(24, 4, -9, -2, 8).bounce(14, 4, 2, 9, 8))
    .trough(100, 32, (t) => t.pad(90, 8, -2, 2, 22, 27).slider(60, 0, 0.9, 3, 1.8).pad(30, 8, -3, 3, 22, 27), { waves: 2, slope: 11 })
    .stairs(7, { half: 7, tread: 11, down: 2.2 }, (t) => t.swing(5, 6.5))
    .sweep(100, 40, 55, { slope: 10 }, (t) => t.hammer(50, 0, 0.9, 3.4, 2))
    .crossing({ n: 4, half: 7.5, slope: 11 })
    .loop(6.5)
    .finish([{ ribbon: 'tower11', side: 1, s0: 146, s1: 170 }, { ribbon: 'tower11', side: 1, s0: 10, s1: 26 }, { ribbon: 'tower11', side: 1, s0: 202, s1: 258 }, { ribbon: 'loop9Run', side: 1, s0: 2, s1: 18 }]);
}
