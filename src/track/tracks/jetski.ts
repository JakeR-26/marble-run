import { Run } from './lib/run.ts';

/** Flat out over the wake of something bigger. */
export function jetski() {
  return new Run({ id: 'jetski', name: 'Wake Up Call', blurb: 'No wake in the harbour. No harbour, after that.', theme: 'beach', parTime: 94, way: 'lLLLL', nerve: 3, safe: { sweep2: 0.4 } })
    .humps(84, 14, 4, (t) => t.pad(78, 8, -3, 3, 24, 29).pad(38, 8, -3, 3, 24, 29).peg(20, 0, 0.7), { left: 7.5, right: 7.5, slope: 10 })
    .sweep(170, 46, 56, { slope: 11 }, (t) => t.pad(130, 9, -2, 2, 24, 29).slider(76, 0, 0.9, 2.8, 1.9).pad(32, 9, -2, 2, 24, 29))
    .slalom(5, 26, { slope: 12.5 })
    .jump(31, 10, { half: 12 }, (t) => t.bounce(18, 4, -11, -3, 7).bounce(18, 4, 3, 11, 7))
    .trough(110, 38, (t) => t.pad(100, 8, -2, 2, 24, 30).slider(62, 0, 1, 3.2, 1.8).pad(30, 8, -3, 3, 24, 30), { waves: 2, slope: 12 })
    .ring(62, { half: 6, slope: 8.5 }, (up, low) => { up.pad(52, 8, -3, 3, 22, 27).bumper(32, -2.5, 1.1).bumper(32, 2.5, 1.1).pad(12, 8, -3, 3, 24, 28); low.pad(60, 8, -3, 3, 20, 25).slider(40, 0, 1, 6, 1.7); })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.belt(46, 32, -9, 0, 28).belt(46, 32, 0, 9, 9); under.pad(100, 9, -2, 2, 24, 28).hammer(54, 0, 0.9, 3, 1.9); })
    .tower(24, 2, { slope: 9.5, style: 'glass' }, (road, floor) => { road.pad(250, 9, -2, 2, 20, 26).slider(180, 0, 0.9, 2.6, 1.8).pad(110, 9, -2, 2, 20, 26).hammer(50, 0, 0.9, 3.2, 1.8); floor.bounce(30, 4, -11, -2, 7).bounce(18, 4, 2, 11, 7); })
    .loop(6)
    .piano({ rows: 4, keys: 4, half: 7, slope: 12 })
    .finish([{ ribbon: 'tower9', side: -1, s0: 26, s1: 70 }, { ribbon: 'lap8', side: 1, s0: 29, s1: 57 }, { ribbon: 'tower9', side: -1, s0: 162, s1: 194 }, { ribbon: 'tower9', side: -1, s0: 138, s1: 154 }]);
}
