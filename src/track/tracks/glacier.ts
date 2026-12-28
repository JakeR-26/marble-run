import { Run } from './lib/run.ts';

/** The whole length of a glacier: snow bowl, ice fall, melt water, and out of its nose. */
export function glacier() {
  return new Run({ id: 'glacier', name: 'Any Century Now', blurb: 'It moves four inches a day. You are being overtaken by scenery.', theme: 'snow', parTime: 104, way: 'lLLLLRL', nerve: 3, safe: { sweep4: 0.4 } })
    .funnel(38, 24, 1.3, { slope: 10 }, (t) => t.pad(190, 9, -3, 3, 22, 27).slider(120, 0, 1, 3.4, 1.8).pad(60, 9, -3, 3, 22, 27))
    .stairs(7, { half: 7, tread: 11, down: 2.4 }, (t) => t.peg(5, 0, 0.7))
    .holes(4, { half: 7, slope: 9, style: 'glass' }, (up, low) => { up.pad(8, 7, -3, 3, 22, 26).pad(60, 8, -3, 3, 20, 25); low.pad(60, 8, -3, 3, 20, 24); })
    .sweep(150, 46, 57, { slope: 10.5 }, (t) => t.pad(110, 9, -2, 2, 22, 27).slider(66, 0, 0.9, 2.8, 1.8).pad(30, 8, -2, 2, 22, 27))
    .river(130, { slope: 11, bend: 28, lumps: 5 })
    .winding(9, 24, { style: 'glass' }, (t, i) => { if (i % 3 === 1) t.pad(12, 7, -2, 2, 20, 24); if (i % 3 === 2) t.peg(6, 0, 0.6); })
    .jump(31, 12, { half: 12 }, (t) => t.bumper(20, -5, 1.4).bumper(20, 5, 1.4).bumper(10, 0, 1.4))
    .ring(66, { half: 6, slope: 8.5, style: 'glass' }, (up, low) => { up.pad(56, 8, -3, 3, 22, 26).slider(36, 0, 1, 3.5, 1.7).pad(14, 8, -3, 3, 22, 27); low.pad(60, 8, -3, 3, 20, 24); })
    .screw(460, 21, { slope: 11.5, pads: 3 })
    .comeback(23, 10.5, (t) => t.pad(136, 9, -2, 2, 22, 27).hammer(86, 0, 0.9, 3, 1.9).pad(38, 9, -2, 2, 22, 27))
    .trough(100, 36, (t) => t.pad(90, 8, -2, 2, 24, 30).slider(56, 0, 0.9, 3, 1.8).pad(28, 8, -3, 3, 24, 30), { waves: 2, slope: 12 })
    .finish([{ ribbon: 'funnel1', side: -1, s0: 90, s1: 114 }, { ribbon: 'funnel1', side: 1, s0: 122, s1: 134 }, { ribbon: 'funnel1', side: -1, s0: -1, s1: 114 }, { ribbon: 'funnel1', side: 1, s0: -1, s1: 134 }]);
}
