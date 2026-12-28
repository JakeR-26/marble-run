import { Run } from './lib/run.ts';

/** Up and down the lists at people coming the other way. */
export function joust() {
  return new Run({ id: 'joust', name: 'A Knight Out', blurb: 'Full armour, long stick, no idea.', theme: 'castle', parTime: 47, way: 'LR', nerve: 0, safe: { sweep2: 0.4 } })
    .lanes(2, 72, { w: 4.4, slope: 11, kerb: 0.3 }, (t, i) => { t.slider(56, 0, 1, 2.6, i ? 1.9 : -1.9).slider(36, 0, 1, 2.6, i ? -1.9 : 1.9).slider(16, 0, 1, 2.6, i ? 1.9 : -1.9); })
    .sweep(150, 42, 54, { slope: 11 }, (t) => t.pad(110, 9, -2, 2, 22, 28).hammer(60, 0, 0.9, 3.4, 1.9))
    .ring(60, { half: 5.5, slope: 9 }, (up, low) => { up.pad(52, 8, -3, 3, 24, 28).hammer(34, 0, 1.1, 4.5, 1.9).pad(12, 8, -3, 3, 24, 28); low.pad(56, 8, -3, 3, 20, 25); })
    .lap(24, 56, { slope: 10.5, out: 50 }, (t, under) => { t.swing(26, 9, 1.8); under.pad(80, 9, -2, 2, 22, 27).slider(40, 0, 0.9, 2.6, 1.8); })
    .humps(66, 13, 3, (t) => t.pad(56, 8, -3, 3, 22, 28).slider(20, 0, 1, 4, 1.9), { left: 7, right: 7 })
    .tolls({ slope: 12 })
    .finish([{ ribbon: 'lap4', side: -1, s0: 29, s1: 41 }, { ribbon: 'lap4', side: -1, s0: -1, s1: 41 }]);
}
