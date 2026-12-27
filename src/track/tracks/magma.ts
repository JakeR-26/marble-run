import { Run } from './lib/run.ts';

/** Islands: hardly any floor, a lot of glow between the bits there are. */
export function magma() {
  return new Run({ id: 'magma', name: 'The Floor Is Lava', blurb: 'The sofa is safe. The rug is safe. The cat has opinions.', theme: 'volcano', parTime: 96, way: 'rRRRRlRLL', nerve: 6, safe: { island2_2: 0.4, sweep3: 0.4, island8_2: 0.4, island8_4: 0.4, ledge15: 0.4 } })
    .islands(5, { half: 6, len: 20, gap: 4, side: 2 }, (t, i) => { if (i % 2) t.peg(9, 0, 0.6); else t.pad(14, 7, -3, 3, 18, 22); })
    .sweep(120, 40, 56, { slope: 10 }, (t) => t.hammer(60, 0, 0.9, 3.4, 1.8).pad(30, 8, -2, 2, 20, 26))
    .hops(3, { half: 7, up: 9, across: 10, down: 3, slope: 9 })
    .trough(80, 30, (t) => t.pad(70, 8, -2, 2, 22, 27).slider(40, 0, 1, 3, 1.7), { slope: 11 })
    .bend(120, 32, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).piston(16, 0, 0.9, 1.4, 2))
    .islands(6, { half: 5.5, len: 16, gap: 5, side: 1.4, down: 2.4 }, (t, i) => { if (i === 2) t.spinner(8, 0, 2.6, 1.8); if (i === 4) t.bumper(8, 0, 1.2); })
    .tower(23, 1.75, { slope: 9.5 }, (road, floor) => { road.pad(200, 9, -2, 2, 20, 25).slider(140, 0, 0.9, 2.6, 1.8).hammer(70, 0, 0.9, 3.2, 1.9); floor.piston(28, -5, 1.1, 1.4, 2).piston(28, 5, 1.1, 1.4, 2, 2); })
    .bend(100, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .loop(5.5)
    .jump(28, 8, { half: 9 }, (t) => t.bounce(18, 4, -9, -1, 7))
    .esses(34, 38, 52, 10, (t) => t.pad(80, 8, -1.5, 1.5, 20, 25))
    .sieve({ len: 60, rows: 4, half: 6.5, slope: 9 }, (t) => t.peg(40, -3, 0.7).peg(40, 3, 0.7).pad(20, 8, -3, 3, 22, 26))
    .fling(17, 8, { half: 9 }, (t) => t.windmill(9, 0, 4, 1.7))
    .finish([{ ribbon: 'tower9', side: -1, s0: 2, s1: 150 }, { ribbon: 'island8_5', side: -1, s0: 2, s1: 10 }, { ribbon: 'island2_1', side: -1, s0: -1, s1: 10 }, { ribbon: 'tower9', side: -1, s0: -1, s1: 150 }]);
}
