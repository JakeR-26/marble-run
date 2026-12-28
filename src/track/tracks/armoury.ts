import { Run } from './lib/run.ts';

/** Racks and racks of things on hinges, all of them loose. */
export function armoury() {
  return new Run({ id: 'armoury', name: 'Pointy End First', blurb: 'Everything in here is sharp except the staff.', theme: 'castle', parTime: 65, way: 'LRLR', nerve: 0, safe: { sweep4: 0.4 } })
    .hammers({ n: 5, half: 6.5, slope: 11.5 })
    .zigzag(4, { slope: 10.5 }, (t, i) => { if (i % 2) t.spinner(8, 0, 2.6, 1.7); else t.pad(14, 7, -2, 2, 18, 24); })
    .mills({ n: 3, half: 7.5, slope: 11.5 })
    .sweep(140, 42, 56, { slope: 10.5 }, (t) => t.pad(100, 9, -2, 2, 22, 27).slider(56, 0, 0.9, 2.8, 1.8))
    .stairs(6, { half: 6.5, tread: 11, down: 2.3 }, (t) => t.swing(5, 6))
    .ring(64, { half: 6.5, slope: 8.5, style: 'metal' }, (up, low) => { up.pad(58, 8, -3, 3, 22, 26).windmill(38, 0, 4, 1.6).pad(14, 8, -3, 3, 22, 27); low.peg(56, -5, 0.9).peg(56, 5, 0.9).slider(36, 0, 1.1, 6, 1.7); })
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.swing(38, 9, 1.7).swing(20, 9, 1.7, 2); under.pad(100, 9, -2, 2, 22, 27).hammer(50, 0, 0.9, 3, 1.8); })
    .loop(6)
    .pinball({ pairs: 2, half: 8, slope: 12.5 })
    .finish([{ ribbon: 'lap7', side: 1, s0: 29, s1: 41 }, { ribbon: 'lap7', side: 1, s0: -1, s1: 41 }]);
}
