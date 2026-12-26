import { TrackBuilder } from '../builder.ts';
import { BOARD, esses, fork, lap, merge, section } from './parts.ts';
import { PIPE, RIVER, at, bend, board, bridge, flags, geyser, hole, hop, on, river, rocks, runOut, ziggurat } from './lib/t7.ts';
import { withShortcuts } from './shortcuts.ts';

/** Outer-edge angles of the open turns, tuned with bot races. */
export const LIP = { bigtree: 58, twig: 40, altar: 57 };
/** A cave passage: a half-pipe that closes in overhead. */
const CAVE = { R: 7, left: 14, right: 14, railL: 0, railR: 0, bank: 0 };

export function expedition(lip: Record<keyof typeof LIP, number> = LIP) {
  const b = new TrackBuilder({ id: 'expedition', name: 'Are We There Yet', blurb: 'Treetops, caves, a river, a temple. The brochure said light walking.', theme: 'jungle', parTime: 183 });
  // ---- the canopy
  let t = b.start({ slope: 13 }, 660).straight(20, { slope: 12 });
  t = bridge(t, 'planks', 96, 6, 9, 9, 2); hole(t, 28, 5, -4.6, -1.4); hole(t, 48, 5, 1.4, 4.6); t.hammer(at(t, 68), 0, 0.9, 4, 1.7);
  t = bend(t, 'swing', -90, 40, 6, 9); t.hammer(at(t, 36), 0, 0.9, 4, -1.7).hammer(at(t, 60), 0, 0.9, 4, 1.8, 2);
  t = board(t, 'stump', 28, 6.5, 8);
  t = hop(t, 'stump2', 8, 9, 4, 8.5, 34, { slope: 10 });
  t = hop(t, 'stump3', 9, 10, 4, 8.5, 36, { slope: 10 });
  const [l, r] = fork(t, ['twig', 'trunk'], 8.5, ['wood', 'main']);
  esses(l, -32, 36, lip.twig, 9.5); l.straight(10);
  r.turn(38, 30, { R: 6, left: 6, right: 6, railL: 0.6, railR: 0.6, slope: 9 }).belt(16, 16, -4, 1, 24).straight(20).turn(-76, 30).slider(20, 0, 1, 2.8, 1.6).straight(20).turn(38, 30, { left: 5, right: 5 });
  t = merge(l, r, -1, 'takeoff', 8).straight(34, { slope: 17 }).straight(12, { slope: 4 }).bumper(38, 0, 1.1).pad(20, 9, -4, 4, 24, 32);
  t = t.gap(14, 9, 'nest', { slope: 14, shape: { ...BOARD, left: 9, right: 9, railL: 1.6, railR: 1.6 } }).straight(50, { slope: 9 });
  t.pad(at(t, 24), 8, -7, -3, 22, 28).hammer(at(t, 34), 1, 1.1, 5, 1.6);
  t = lap(t, 'bigtree', -1, 24, lip.bigtree, { slope: 8.5, exit: 9, out: 46, lead: 8, style: 'wood' });
  { const u = on(t, 'bigtreeUnder'); u.pad(at(u, 20), 8, -4, 0).hammer(at(u, 52), 0, 0.9, 3.2, 1.8).slider(at(u, 92), 0, 1, 3, 1.5); t.windmill(at(t, 28), 0, 5, 1.2); }
  // ---- down the hollow tree and into the caves
  t = section(t, 'hollow', 'wood').straight(12, { R: 5, left: 5, right: 5, railL: 1.4, railR: 1.4, slope: 12 }).straight(14, { ...PIPE, slope: 18 }).turn(610, 15, { slope: 17 }, { blend: 0.06 }).straight(10, { slope: 10 });
  t = section(t, 'cavern', 'metal').straight(20, { ...CAVE, slope: 9 }, 14).wiggle(130, 36, { slope: 9 }, 2);
  rocks(t, [[34, -3.5, 1.1], [56, 4, 1.2], [78, -4.5, 1.1], [100, 3, 1.1], [124, -3.5, 1.2]]).hammer(at(t, 88), 0, 1, 4, 1.7).pad(at(t, 136), 8, -4, 4, 22, 28);
  t = section(t, 'minecart', 'metal').straight(16, { R: 3, left: 4.4, right: 4.4, slope: 16 }).bumps(74, 11, 3, { slope: 12 }).straight(16, { ...PIPE, left: 5, right: 5, slope: 0 }, 14).pad(16, 16, -4, 4, 30, 30);
  t = section(t, 'loop', 'metal').loop(6.5, 5.2).pad(40, 22, -4, 4, 30, 28);
  t = section(t, 'siding').straight(16, { R: 2.4, left: 3.2, right: 3.2, slope: 9 }, 10);
  t = bend(t, 'chamber', -100, 36, 6.5, 8.5, { style: 'metal' }); t.spinner(at(t, 44), 0, 3.6, 1.5).swing(at(t, 88), 6.5, 1.1);
  t = board(t, 'crystals', 92, 7.5, 9.5, { style: 'metal' });
  t.turntable(at(t, 18), 6, -1.5, 2.2).turntable(at(t, 44), 6, 1.5, -2.2).windmill(at(t, 66), 0, 5.4, 1.2);
  for (const [d, x] of [[18, 5], [31, -5], [44, -5.5]]) t.bumper(at(t, d), x, 1);
  t = section(t, 'grotto', 'metal').straight(12, { R: 9, left: 8, right: 8, slope: 8, railL: 0.6, railR: 0.6 }).turn(360, 15, { left: 9, right: 6, bank: 12, slope: 9.5 }, { blend: 0.08 }).straight(10, { bank: 0 });
  t.belt(at(t, 26), 20, -8, -2, 26).slider(at(t, 58), 0, 1, 3, 1.6).bounce(at(t, 82), 4, -9, 6, 7);
  t = section(t, 'shaft', 'metal').straight(16, { ...CAVE, slope: 14 }, 16).straight(26, { slope: 42 }, 26).straight(20).straight(20, { slope: 6 }, 20);
  // the geyser: everybody out of the cave at once, over the gorge and into the river
  t = geyser(t, 'splash', { fwd: 34, up: 27, down: 26, half: 12, len: 74, slope: 13 });
  // ---- the river
  t = river(t, 'bends').wiggle(120, 32, { ...RIVER, slope: 9.5 }, 2);
  rocks(t, [[100, 5.5, 1]]).pad(at(t, 26), 8, -7, -2, 22, 28).belt(at(t, 62), 22, -8, -1, 27).belt(at(t, 62), 22, 2, 8, 7, 8);
  t = river(t, 'horseshoe').turn(-100, 36, { ...RIVER, bank: -12, railR: 1.4, slope: 8 }, { blend: 0.3 }).straight(8, { bank: 0 }); t.pad(at(t, 34), 8, -7, -1, 22, 28).slider(at(t, 62), 0, 1.2, 4, 1.5);
  for (let i = 1; i <= 3; i++) { t = t.gap(5, 5, 'weir' + i, { slope: 9, style: 'alt', shape: { ...RIVER, R: 20 } }).straight(30, { slope: 9 }); rocks(t, [[20, i % 2 ? -3.5 : 3.5, 1.2]]); }
  t = river(t, 'pool').straight(10, { R: 9, left: 7, right: 7, slope: 8 }).turn(-430, 15, { left: 6, right: 9, bank: -12, slope: 9 }, { blend: 0.07 });
  t.belt(at(t, 30), 22, 2, 8, 26).slider(at(t, 66), 0, 1, 3, 1.6).bounce(at(t, 96), 4, -6, 9, 7);
  t = river(t, 'gorge').straight(34, { ...RIVER, slope: 44 }, 34).straight(34, { R: 7, left: 8.5, right: 8.5, railL: 0.2, railR: 0.2 }, 34).straight(24, { slope: 8 }, 24).wiggle(112, 26, {}, 2);
  t.pad(at(t, 76), 8, -3, 3, 22, 34).pad(at(t, 112), 8, 2, 7, 22, 32).hammer(at(t, 142), 0, 1, 4, 1.8).pad(at(t, 160), 8, -7, -2, 22, 30).slider(at(t, 178), 0, 0.9, 4.4, 1.7);
  // ---- the temple
  t = board(t, 'gatehouse', 76, 6.5, 9, { style: 'metal' }); t.swing(at(t, 20), 6.5, 1.3).swing(at(t, 58), 6.5, 1.3, 2.8);
  for (const x of [-4.4, 0, 4.4]) t.piston(at(t, 38), x, 1.1, 1.7, 2.1, x);
  t = board(t, 'steps', 12, 7, 6);
  for (let i = 1; i <= 4; i++) t = t.gap(1.2, 2.4, 'steps' + i, { slope: 5, style: i % 2 ? 'main' : 'metal' }).straight(i === 4 ? 22 : 13);
  t = lap(t, 'altar', 1, 24, lip.altar, { slope: 9, exit: 9, out: 46, lead: 8 });
  { const a = on(t, 'altar').pose(); ziggurat(t, { p: a.p, yaw: a.yaw - Math.PI / 2 }, 24.5, [[2.5, -16], [4, -7], [5.5, 3], [7, 14], [7.6, 40]]); }
  { const u = on(t, 'altarUnder'), a = on(t, 'altar'); a.pad(at(a, 28), 8, -0.5, 2.5, 20, 26); u.hammer(at(u, 30), 0, 0.9, 3.2, 1.7).pad(at(u, 60), 8, 0, 4).slider(at(u, 92), 0, 1, 3, -1.6); t.mud(at(t, 20), 12, -9, -1).belt(at(t, 20), 14, 1, 9, 25); }
  t = board(t, 'darts', 68, 7, 10, { style: 'metal' }); t.wind(at(t, 8), 20, -9, -7, 7).wind(at(t, 32), 20, 9, -7, 7).wind(at(t, 54), 14, -9, -7, 7);
  for (const [d, x] of [[18, -4], [26, 2], [42, 4], [50, -2]]) t.piston(at(t, d), x, 0.9, 1.6, 2.3, d);
  t = bend(t, 'cloister', 100, 32, 6.5, 9); t.windmill(at(t, 40), 0, 5, 1.2);
  t = board(t, 'relics', 62, 7.5, 12); t.bumper(at(t, 16), -4, 0.9).bumper(at(t, 16), 4, 0.9).turntable(at(t, 33), 5, 0, 2.4); t.flipper(at(t, 50), -7, 3, 40, 2.6).flipper(at(t, 50), 7, 3, 140, -2.6);
  t = bend(t, 'treasury', 90, 36, 6.5, 9); t.slider(at(t, 30), 0, 1.2, 3.6, 1.6).pad(at(t, 50), 8, 1, 5);
  t = flags(board(t, 'collapse', 88, 8, 10), 14, 4, 13, 8, 2.8); t.swing(at(t, 76), 8, 1.8);
  t = runOut(t, 7);
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'bigtree', side: 1, s0: 16, s1: 36 }, { ribbon: 'altar', side: -1, s0: 16, s1: 36 }]);
}
