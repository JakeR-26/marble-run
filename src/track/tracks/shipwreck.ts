import { Run } from './lib/run.ts';

/** A ship going down by the bow: decks, rigging, the hold, and out through the hole that started it. */
export function shipwreck() {
  return new Run({ id: 'shipwreck', name: 'All Hands', blurb: 'Everybody to the lifeboats. There is one lifeboat. It is on fire.', theme: 'beach', parTime: 140, way: 'lLLLLRLLL', nerve: 3, safe: { comeback17: 0.4 } })
    .hammers({ n: 4, half: 6.5, slope: 11 })
    .tee({ down: 7 }, (t) => t.slider(16, 0, 1, 4, 1.8))
    .sweep(130, 42, 57, { slope: 10 }, (t) => t.pad(90, 9, -2, 2, 20, 26).swing(50, 5, 1.8).pad(20, 9, -2, 2, 22, 27))
    .bridge(96, 5.5, 10, (t) => t.swing(66, 5.5, 1.7).swing(34, 5.5, 1.7, 2), { waves: 2, railL: 0.4, railR: 0.4 })
    .terraces(4, { half: 7, len: 46, slope: 11 }, (t, i) => { if (i % 2) t.slider(30, 0, 1, 4, 1.7); else t.peg(30, -2.6, 0.8).peg(20, 2.6, 0.8); t.pad(10, 8, -3, 3, 18, 22); })
    .bend(120, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .sieve({ len: 72, rows: 5, half: 7, slope: 9, style: 'wood', under: 'metal' }, (t) => t.piston(58, -4, 1, 1.4, 2).piston(58, 4, 1, 1.4, 2, 2).pad(24, 8, -3, 3, 22, 26))
    .trough(100, 34, (t) => t.pad(90, 8, -2, 2, 24, 29).peg(60, 2.4, 0.8).peg(40, -2.4, 0.8), { waves: 2, slope: 11.5 })
    .plunge(48, 24, (t) => t.pad(14, 9, -3, 3, 26, 32))
    .sink(36, 30, 60, { swirl: 1.5 })
    .lap(26, 58, { slope: 10, out: 56 }, (t, under) => { t.peg(42, -4, 1.2).peg(42, 4, 1.2).slider(22, 0, 1.4, 7, 1.7); under.pad(110, 9, -2, 2, 22, 27).hammer(60, 0, 1, 3, 1.8); })
    .hops(3, { half: 7.5, up: 9.5, across: 10, down: 3.5, slope: 10 })
    .comeback(22, 10.5, (t) => t.pad(130, 9, -2, 2, 20, 26).slider(84, 0, 0.9, 2.8, 1.9).pad(36, 9, -2, 2, 22, 27))
    .loop(6.5)
    .crossing({ n: 4, half: 7.5, slope: 11 })
    .finish([{ ribbon: 'bridge4', side: -1, s0: 6, s1: 54 }, { ribbon: 'lap15', side: 1, s0: 29, s1: 45 }, { ribbon: 'bridge4', side: -1, s0: -1, s1: 54 }, { ribbon: 'rim13', side: 1, s0: -1, s1: 105 }]);
}
