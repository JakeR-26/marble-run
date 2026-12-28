import { Run } from './lib/run.ts';

/** A main road in January: lanes, drifts, a plough coming the other way and a roundabout. */
export function snowplough() {
  return new Run({ id: 'snowplough', name: 'Gritted', blurb: 'The council has been informed. The council is also stuck.', theme: 'snow', parTime: 76, way: 'LRLRL', nerve: 0 })
    .lanes(3, 74, { w: 3.6, slope: 10 }, (t, i) => { t.mud([66, 44, 22][i], 14, -3.6, 3.6, 11).pad([40, 66, 60][i], 9, -2.4, 2.4, 22, 27); if (i === 2) t.pad(42, 9, -2.4, 2.4, 22, 27); })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .crossing({ n: 4, half: 7.5, slope: 11.5 })
    .orbit(30, 1, 10, { slope: 10 }, (t) => t.pad(160, 9, -3, 3, 22, 27).slider(100, 0, 1, 3.4, 1.7).pad(50, 9, -3, 3, 22, 27))
    .hurdles(3, { half: 7.5, slope: 11 })
    .comeback(22, 10.5, (t) => t.pad(130, 9, -2, 2, 22, 27).slider(80, 0, 0.9, 2.8, 1.9).pad(36, 9, -2, 2, 22, 27))
    .stairs(6, { half: 7, tread: 11, down: 2.3 }, (t) => t.peg(5, 0, 0.7))
    .sweep(160, 44, 56, { slope: 10.5 }, (t) => t.pad(120, 9, -2, 2, 22, 27).mud(76, 14, -4.2, 0, 12).pad(40, 9, -2, 2, 22, 27))
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.slider(36, -4, 1.3, 3.5, 1.7).slider(24, 4, 1.3, 3.5, -1.7); under.pad(100, 9, -2, 2, 22, 27).hammer(50, 0, 0.9, 3, 1.8); })
    .mills({ n: 3, half: 7.5, slope: 11.5 })
    .finish([{ ribbon: 'funnel4', side: 1, s0: 223, s1: 251 }, { ribbon: 'funnel4', side: -1, s0: 21, s1: 45 }, { ribbon: 'sweep8', side: -1, s0: 153, s1: 169 }, { ribbon: 'lap9', side: 1, s0: 29, s1: 41 }]);
}
