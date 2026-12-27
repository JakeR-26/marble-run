import { Run } from './lib/run.ts';

/** A night tour of the haunted wing: stairs, trapdoors, a suit of armour that swings and the well at the bottom. */
export function ghosts() {
  return new Run({ id: 'ghosts', name: 'Lady In Beige', blurb: 'Walks these halls at midnight, sighing, looking for a decent phone signal.', theme: 'castle', parTime: 139, way: 'lLLLLRL', nerve: 0, safe: { sweep3: 0.4, comeback16: 0.4 } })
    .stairs(6, { half: 6.5, tread: 10, down: 2.2 }, (t) => t.swing(5, 6))
    .sieve({ len: 72, rows: 5, half: 7, slope: 9, under: 'glass' }, (t) => t.windmill(54, 0, 4.4, 1.6).pad(24, 8, -3, 3, 22, 26))
    .sweep(140, 42, 57, { slope: 10 }, (t) => t.pad(100, 9, -2, 2, 20, 26).hammer(64, 0, 0.9, 3.4, 1.9).pad(28, 9, -2, 2, 22, 27))
    .tube(110, 36, (t) => t.pad(100, 10, -3, 3, 22, 28).peg(70, 0, 0.6).pad(40, 10, -3, 3, 22, 28), { waves: 2, slope: 12 })
    .hammers({ n: 5, half: 6.5, slope: 11, speed: 1.6 })
    .tee({ down: 8 }, (t) => t.spinner(18, 0, 3.4, 1.8))
    .tower(24, 2.25, { slope: 9.5, style: 'glass' }, (road, floor) => { road.pad(280, 9, -2, 2, 20, 26).slider(220, 0, 0.9, 2.8, 1.8).pad(150, 9, -2, 2, 20, 26).hammer(80, 0, 0.9, 3.2, 1.9); floor.spinner(28, -4, 3.4, 1.8).spinner(28, 4, 3.4, -1.8); })
    .geysers({ slope: 10.5, half: 8, up: 8 })
    .loop(6)
    .twins(22, 28, { slope: 10.5 }, (l, r) => { l.pad(110, 8, -2, 2, 22, 27).hammer(60, 0, 0.8, 2.4, 2); r.pad(140, 9, -3, 3, 22, 28).piston(80, 0, 0.8, 1.3, 2); })
    .mills({ n: 4, half: 7.5, slope: 11 })
    .comeback(22, 10.5, (t) => t.pad(130, 9, -2, 2, 20, 26).hammer(80, 0, 0.9, 3, 1.9).pad(36, 9, -2, 2, 22, 27))
    .sink(36, 30, 90, { swirl: 1.5 })
    .crossing({ n: 3, half: 7.5, slope: 11 })
    .finish([{ ribbon: 'tower7', side: -1, s0: 10, s1: 98 }, { ribbon: 'tower7', side: -1, s0: 202, s1: 234 }, { ribbon: 'tower7', side: -1, s0: 174, s1: 190 }, { ribbon: 'tower7', side: -1, s0: -1, s1: 234 }]);
}
