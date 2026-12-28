import { Run } from './lib/run.ts';

/** A day on the water: lanes, locks, a weir, a bridge full of students and the last hundred metres. */
export function regatta() {
  return new Run({ id: 'regatta', name: 'Row Faster', blurb: 'Stroke. Stroke. Stroke. No, the other side. Stroke.', theme: 'beach', parTime: 90, way: 'LRLRL', nerve: 0 })
    .lanes(4, 90, { w: 2.8, slope: 9.5 }, (t, i) => { t.belt(82, 24, -2.6, 2.6, [27, 12, 19, 12][i], 13).belt(54, 24, -2.6, 2.6, [12, 27, 12, 19][i], 13).belt(26, 22, -2.6, 2.6, [19, 12, 27, 27][i], 13); })
    .bend(130, 34, { half: 6 }, (t) => t.pad(40, 8, -2, 2, 20, 26).slider(18, 0, 0.8, 3, 1.8))
    .stairs(6, { half: 7, tread: 11, down: 2.4 }, (t) => t.swing(5, 7))
    .river(130, { slope: 11, bend: 28, lumps: 5 })
    .comeback(23, 10.5, (t) => t.pad(136, 9, -2, 2, 22, 27).slider(86, 0, 0.9, 2.8, 1.9).pad(38, 9, -2, 2, 22, 27))
    .sieve({ len: 70, rows: 5, half: 7, slope: 8.5 }, (t) => t.peg(50, -4, 0.8).peg(50, 4, 0.8).pad(14, 8, -4, 4, 22, 26))
    .jump(30, 11, { half: 12 }, (t) => t.bumper(18, -5, 1.4).bumper(18, 0, 1.4).bumper(18, 5, 1.4))
    .split(130, 20, { x: -18, down: 10, fn: (t) => { t.slider(24, 0, 0.8, 2.4, 1.8); } }, { x: 16, down: 11, shape: { R: 2.3, left: 7.2, right: 7.2 }, style: 'glass' })
    .sweep(160, 46, 57, { slope: 10.5 }, (t) => t.pad(120, 9, -2, 2, 22, 27).hammer(70, 0, 0.9, 3.4, 1.8).pad(32, 8, -2, 2, 22, 27))
    .lap(26, 57, { slope: 10, out: 54 }, (t, under) => { t.piston(36, -5, 1.2, 1.4, 2).piston(36, 5, 1.2, 1.4, 2, 2).piston(22, 0, 1.2, 1.4, 2, 1); under.pad(110, 9, -2, 2, 22, 27).slider(58, 0, 0.9, 2.8, 1.8); })
    .lanes(3, 80, { w: 3.6, slope: 10.5 }, (t, i) => { for (let k = 0; k < 3; k++) if ((k + i) % 3) t.pad(70 - k * 24, 9, -2.6, 2.6, 24, 29); else t.mud(70 - k * 24, 10, -3.6, 3.6, 13); })
    .finish([{ ribbon: 'sweep12', side: -1, s0: 161, s1: 177 }, { ribbon: 'lap13', side: 1, s0: 29, s1: 41 }, { ribbon: 'lap13', side: 1, s0: -1, s1: 41 }]);
}
