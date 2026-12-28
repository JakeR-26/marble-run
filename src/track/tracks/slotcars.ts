import { Run } from './lib/run.ts';

/** A slot car set: grooves to stay in, grooves to swap to, and the bend everybody comes off. */
export function slotcars() {
  return new Run({ id: 'slotcars', name: 'Pull Back And Release', blurb: 'Both cars are at the far end, upside down, behind the sofa. Again.', theme: 'toybox', parTime: 76, way: 'lLLLL', nerve: 6 })
    .lanes(4, 70, { w: 2.8, slope: 10, kerb: 0.25 }, (t, i) => { t.belt(64, 26, -2.6, 2.6, i % 2 ? 29 : 12, 14).belt(32, 26, -2.6, 2.6, i % 2 ? 12 : 29, 14); })
    .sweep(170, 44, 55, { slope: 10 }, (t) => t.pad(130, 9, -2, 2, 22, 28).pad(80, 9, -2, 2, 22, 28).peg(40, 0, 0.6))
    .humps(66, 13, 3, (t) => t.pad(56, 8, -3, 3, 22, 27).slider(20, 0, 1, 4, 1.8), { left: 7, right: 7 })
    .loops(2, 6, 0.5)
    .lanes(3, 70, { w: 3.4, slope: 10 }, (t, i) => { if (i === 1) t.slider(50, 0, 0.8, 2, 2).slider(24, 0, 0.8, 2, -2); else t.pad(i ? 60 : 34, 9, -2.4, 2.4, 22, 28).mud(i ? 34 : 60, 9, -3.2, 3.2, 12); })
    .comeback(22, 10.5, (t) => t.pad(130, 9, -2, 2, 20, 26).hammer(80, 0, 0.9, 3, 1.9).pad(36, 9, -2, 2, 20, 26))
    .twins(24, 30, { slope: 10.5 }, (l, r) => { l.pad(120, 8, -2, 2, 22, 27).slider(70, 0, 0.8, 2.4, 2); r.pad(150, 9, -3, 3, 22, 28).peg(80, 0, 0.6); })
    .lap(26, 57, { slope: 10, out: 54 }, (t, under) => { t.belt(44, 30, -9, 0, 9).belt(44, 30, 0, 9, 28); under.pad(100, 9, -2, 2, 22, 27).piston(50, 0, 0.9, 1.3, 2); })
    .finish([{ ribbon: 'loop5Run', side: -1, s0: 2, s1: 18 }, { ribbon: 'loop5Run', side: 1, s0: 10, s1: 18 }, { ribbon: 'lap12', side: 1, s0: 29, s1: 41 }, { ribbon: 'sweep2', side: 1, s0: -1, s1: 234 }]);
}
