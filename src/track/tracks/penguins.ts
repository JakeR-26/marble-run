import { Run } from './lib/run.ts';

/** An expedition: across the floes, over the ridge, through the cave, down the glacier and home. */
export function penguins() {
  return new Run({ id: 'penguins', name: 'March Of Something', blurb: 'Sixty miles in single file. Whoever is at the front has no idea either.', theme: 'snow', parTime: 192, way: 'RRLlrllRLRLr', nerve: 3, safe: { island2_2: 0.4, sweep3: 0.4, lap16: 0.4, comeback20: 0.4 } })
    .islands(5, { half: 7, len: 20, gap: 4.5, side: 2 }, (t, i) => { if (i % 2) t.peg(9, 0, 0.7); })
    .sweep(140, 44, 57, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 20, 26).slider(60, 0, 0.9, 2.8, 1.8))
    .humps(80, 12, 4, (t) => t.pad(74, 8, -3, 3, 22, 27).peg(34, 0, 0.8), { left: 7.5, right: 7.5 })
    .tube(130, 38, (t) => t.pad(120, 10, -3, 3, 24, 29).peg(84, 0, 0.6).pad(52, 10, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .split(130, 20, { x: -18, down: 10, fn: (t) => { t.slider(24, 0, 0.8, 2.4, 1.8); } }, { x: 16, down: 11, shape: { R: 2.3, left: 7.2, right: 7.2 }, style: 'glass' })
    .hops(3, { half: 7.5, up: 9.5, across: 10, down: 3.5, slope: 10 })
    .tower(27, 2.25, { slope: 9.5, style: 'glass' }, (road, floor) => { road.pad(330, 9, -2, 2, 20, 26).hammer(270, 0, 0.9, 3.4, 1.8).pad(210, 9, -2, 2, 20, 26).slider(140, 0, 0.9, 2.8, 1.8).pad(70, 9, -2, 2, 20, 26); floor.bumper(34, -5, 1.5).bumper(34, 5, 1.5).bumper(20, 0, 1.5); })
    .river(130, { slope: 11, bend: 28, lumps: 5 })
    .loops(2, 6, 1)
    .slalom(5, 26, { slope: 12 })
    .lap(27, 58, { slope: 10, out: 58 }, (t, under) => { t.windmill(38, -4, 3.8, 1.7).windmill(38, 4, 3.8, -1.7); under.pad(120, 9, -2, 2, 22, 27).hammer(70, 0, 1, 3, 1.8); })
    .sink(36, 30, 70, { swirl: 1.5 })
    .stairs(7, { half: 7.5, tread: 11, down: 2.3 }, (t) => t.swing(5, 7))
    .comeback(22, 10.5, (t) => t.pad(130, 9, -2, 2, 20, 26).slider(80, 0, 0.9, 2.8, 1.9).pad(36, 9, -2, 2, 20, 26))
    .fling(21, 11, { half: 12, boost: 28 }, (t) => t.bumper(24, 0, 1.4).bumper(14, -5, 1.4).bumper(14, 5, 1.4).pad(5, 6, -4, 4, 20, 26))
    .funnel(20, 40, 1.3, { slope: 10, slope1: 8, wall: 7 }, (t) => t.pad(210, 9, -3, 3, 22, 27).bounce(150, 4, -3, 3, 6).hammer(90, 0, 1, 3.6, 1.8).pad(40, 9, -3, 3, 22, 27))
    .trough(90, 36, (t) => t.pad(80, 8, -2, 2, 24, 29).pad(30, 8, -3, 3, 24, 29).slider(54, 0, 0.9, 3, 1.8), { waves: 2, slope: 12 })
    .crossing({ n: 4, half: 7.5, slope: 11 })
    .finish([{ ribbon: 'tower10', side: -1, s0: 37, s1: 97 }, { ribbon: 'lap16', side: -1, s0: 17, s1: 41 }, { ribbon: 'tower10', side: -1, s0: 225, s1: 265 }, { ribbon: 'way6L', side: -1, s0: 53, s1: 61 }]);
}
