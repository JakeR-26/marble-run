import { Run } from './lib/run.ts';

/** A swamp full of logs with teeth: boardwalks above, and the bit you were trying to avoid. */
export function swamp() {
  return new Run({ id: 'swamp', name: 'See You Later', blurb: 'Everything in the water is a log. Keep telling yourself that.', theme: 'jungle', parTime: 80, way: 'LRLRLR', nerve: 0, safe: { sweep6: 0.4 } })
    .ring(68, { half: 5, slope: 8.5, style: 'wood' }, (up, low) => { up.pad(58, 8, -3, 3, 20, 25).peg(38, 0, 0.6).pad(14, 8, -3, 3, 22, 26); low.mud(60, 12, -11, -1, 12).mud(38, 12, 1, 11, 12).slider(50, 5, 1.1, 4, 1.7); })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .river(120, { slope: 11.5, bend: 30, lumps: 5 })
    .flags(3, 7.5, 2.8, { slope: 10 })
    .zigzag(4, { slope: 10.5, style: 'wood' }, (t, i) => { if (i % 2) t.slider(8, 0, 0.9, 3, 1.8); else t.pad(14, 7, -2, 2, 18, 24); })
    .sweep(150, 42, 55, { slope: 10.5 }, (t) => t.pad(110, 9, -2, 2, 22, 27).slider(60, 0, 0.9, 2.8, 1.8).pad(28, 8, -2, 2, 22, 27))
    .holes(5, { half: 7, slope: 9, style: 'wood' }, (up, low) => { up.pad(76, 8, -3, 3, 20, 25).pad(8, 7, -3, 3, 22, 27); low.slider(66, 0, 1.1, 5, 1.7).slider(40, 0, 1.1, 5, -1.7); })
    .trough(90, 36, (t) => t.pad(80, 8, -2, 2, 24, 29).piston(50, 0, 0.9, 1.3, 2).pad(24, 8, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.slider(36, 0, 1.3, 7, 1.6).slider(22, 0, 1.3, 7, -1.6); under.pad(100, 9, -2, 2, 22, 27).peg(50, 0, 0.6); })
    .finish([{ ribbon: 'lap9', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap9', side: -1, s0: -1, s1: 41 }]);
}
