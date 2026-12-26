import { TrackBuilder } from '../builder.ts';
import { BOARD, esses, fork, merge, section } from './parts.ts';
import { PIPE, at, bend, board, bridge, field, hole, hop, on, runOut } from './lib/t7.ts';
import { withShortcuts } from './shortcuts.ts';

/** Outer-edge angles of the open turns, tuned with bot races. */
export const LIP = { branch: 34 };

export function canopy(lip: Record<keyof typeof LIP, number> = LIP) {
  const b = new TrackBuilder({ id: 'canopy', name: 'Canopy', blurb: 'Rope bridges, forty metres up. Most of the planks are there.', theme: 'jungle', parTime: 89 });
  let t = b.start({ slope: 14 }, 330).straight(20, { slope: 14 });
  // the first bridge: its left rail stops early on, and the toadstools are right underneath
  t = section(t, 'gangway', 'wood').straight(20, { ...BOARD, slope: 8, railL: 0, railR: 1 }, 5).bumps(42, -9, 1, { railL: 1 }); hole(t, 38, 4, 0.8, 3.8); hole(t, 50, 4, -3.8, -0.8);
  t = bend(t, 'bough', 180, 18, 5.5, 8); t.slider(at(t, 45), 0, 1, 3, 1.6);
  t = board(t, 'vines', 48, 6, 9);
  for (let i = 0; i < 4; i++) t.hammer(at(t, 8 + i * 11), i % 2 ? 1.4 : -1.4, 0.85, 4, i % 2 ? 1.9 : -1.7, i * 1.4);
  t = bend(t, 'crook', 180, 22.5, 5.5, 8.5); t.belt(at(t, 24), 18, -5, 0, 24).mud(at(t, 50), 12, -5, 0);
  t = board(t, 'toadstool', 28, 6.5, 8);
  t = hop(t, 'toadstool2', 8, 9, 4, 8.5, 34);
  t = hop(t, 'toadstool3', 9, 10, 4, 8.5, 34);
  t = hop(t, 'landing', 8, 9, 4, 8.5, 36);
  t = bend(t, 'bark', -75, 40, 6, 9);
  t = section(t, 'log', 'wood').straight(18, { ...PIPE, slope: 30 }, 16).straight(14, { slope: 24 }).wiggle(56, 30, { slope: 9 }).straight(10);
  t = board(t, 'nest', 40, 6, 11); field(t, 'peg', 14, 26, 12, 5, 3, 0.5);
  const [l, r] = fork(t, ['branch', 'gulley'], 6, ['wood', 'main']);
  esses(l, -32, 36, lip.branch, 10);
  r.turn(40, 28, { R: 5, left: 6, right: 6, railL: 0, railR: 0, slope: 9 }).slider(10, 0, 0.9, 2.6, 1.6).straight(20).turn(-80, 28).slider(16, 0, 0.9, 2.6, -1.8, 1).straight(20).turn(40, 28);
  t = merge(l, r, -1, 'fallen', 6).straight(16, { slope: 12 });
  // the big one
  t = bridge(t, 'ropes', 216, 6.5, 10, 11, 3);
  hole(t, 30, 5, -5, -1.6); hole(t, 46, 5, 1.6, 5); t.hammer(at(t, 62), 0, 0.9, 4.6, 1.7);
  t.trap(at(t, 80), 6, -2.6, 2.6, 3); hole(t, 98, 5, -6.5, -3.4); hole(t, 98, 5, 3.4, 6.5); t.hammer(at(t, 114), 0, 0.9, 4.6, -1.9, 2);
  t.trap(at(t, 132), 4, -6.5, -2.5, 3, 0.5); t.trap(at(t, 132), 4, 2.5, 6.5, 3); t.hammer(at(t, 150), -1, 0.9, 4, 2, 1);
  hole(t, 168, 3.5, -3.6, -1); t.hammer(at(t, 182), 1, 0.9, 4, -2, 3); hole(t, 194, 4, -5.5, -2); hole(t, 203, 4, 2, 5.5);
  t = section(t, 'strangler').turn(-560, 17, { R: 5, left: 5, right: 6.5, bank: -16, slope: 11, railL: 0.6, railR: 1.2 }, { blend: 0.06 });
  t.belt(at(t, 60), 26, -5, 0.5, 26).slider(at(t, 104), 1, 1, 2.6, 1.7).bounce(at(t, 134), 4, -5, 6.5, 7);
  t = board(t, 'roots', 64, 7, 9);
  t.bumper(at(t, 14), 0, 1.2).bumper(at(t, 24), -4, 1.1).bumper(at(t, 24), 4, 1.1).windmill(at(t, 44), 0, 5, 1.2);
  t = runOut(t);
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'gangway', side: -1, s0: 8, s1: 24 }]);
}
