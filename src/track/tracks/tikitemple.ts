import type { Turtle } from '../builder.ts';
import { TrackBuilder } from '../builder.ts';
import { esses, fork, lap, merge, section, sweep } from './parts.ts';
import { belts, flat, piano, pipe, stairs, trough, vortex } from './lib/t2.ts';
import { withShortcuts } from './shortcuts.ts';

const LIP = { path: 57, cone: 51, cliff: 50, ledge: 38 };

/** Down the temple steps, round the idol, over the trapdoor bridge (there is a crypt under it), then run for it among the boulders before the door shuts. */
export function tikitemple() {
  const b = new TrackBuilder({ id: 'tikitemple', name: 'Idol Curiosity', blurb: 'Do not touch the idol. Somebody has touched the idol.', theme: 'volcano', parTime: 148 });
  let t = b.start({ slope: 12, left: 6, right: 6 }, 430);
  t = stairs(t, 'step', 6, { tread: 10, drop: 1.8, gap: 2.5, half: 6.5, slope: 6, styles: ['alt', 'main'] });
  t = sweep(t, 'path', 110, 44, LIP.path, { slope: 9, wide: 5 }).pad(104, 8, 0, 4, 18, 25).pad(64, 7, 0, 3, 14, 23);
  // the hammer gallery
  t = section(t, 'gallery', 'wood').straight(86, flat(6, 9), 12);
  for (let i = 0; i < 5; i++) t.hammer(74 - i * 15, 0, 1.3, 4.6, 1.7 + (i % 2) * 0.3, i * 1.5);
  t = section(t, 'serpent').wiggle(120, 38, trough(6, 7, 9), 2).peg(90, 0, 0.5, 1.4).peg(60, 0, 0.5, 1.4).pad(30, 8, -2, 2, 20, 27);
  // round the idol
  t = vortex(t, 'idol', -580, 34, 20, { R: 14, left: 5, right: 8, railL: 1.3, railR: 1.6, bank: 16, slope: 7 }, 'alt');
  t.turntable(212, 4, 2, 7).bounce(160, 6, 2, 8, 7).piston(118, 0, 1, 1.4, 2).piston(110, 3.5, 1, 1.4, 2, 2).pad(84, 8, 4, 7.5, 20, 27).slider(46, 2, 1, 3, 1.8);
  // choose wisely: a skinny ledge, or a longer tube
  t = section(t, 'choice').straight(34, flat(5, 9));
  const [l, r] = fork(t, ['ledge', 'drain'], 5, ['wood', 'metal']);
  esses(l, -32, 36, LIP.ledge, 10);
  r.turn(46, 26, { ...pipe(2.6), slope: 9 }).straight(20).pad(14, 8, -3, 3, 20, 27).turn(-92, 26).straight(20).turn(46, 26);
  t = merge(l, r, -1, 'landing').straight(24, { slope: 14 });
  // the bridge, and the crypt under it
  t = section(t, 'porch').straight(16, { ...flat(5, 5), left: 5, right: 5 });
  const crypt = b.ribbon('crypt', { ...t.offset(6, 0, 13, { shape: { ...flat(10, 6, 2), R: 30 } }), prog: t.prog + 6 }, 'main');
  t = section(t, 'bridge', 'wood').straight(130, { ...flat(5, 5, 0) }, 8);
  for (let i = 0; i < 9; i++) { const k = (i * 2) % 3 - 1; t.trap(120 - i * 13, 7, k * 3.33 - 1.67, k * 3.33 + 1.67, 3, i * 0.31); if (i % 2) t.trap(120 - i * 13, 7, -k * 3.33 - 1.67 + (k ? 0 : 3.33), -k * 3.33 + 1.67 + (k ? 0 : 3.33), 3, i * 0.31 + 0.5); }
  crypt.straight(124, { slope: 5 });
  for (const [back, x] of [[96, -4], [96, 4], [72, 0], [48, -5], [48, 3]] as const) crypt.piston(back, x, 1.1, 1.4, 1.9, back);
  crypt.mud(84, 9, -10, 0, 8).mud(60, 9, 0, 10, 8).pad(26, 9, -3, 3, 22, 26);
  t = b.ribbon('hall', { ...crypt.offset(0, 0, 0), prog: Math.max(t.prog, crypt.prog) + 1 }, 'main').straight(76, { ...flat(9, 9, 1.8) }, 16);
  t.spinner(34, -4.4, 2.8, 1.6).spinner(34, 4.4, 2.8, -1.6).windmill(8, 0, 4, 1.4);
  t = lap(t, 'cone', -1, 24, LIP.cone, { lead: 6, slope: 9, exit: 11, out: 40 });
  const u = b.turtles.at(-2)!; u.piston(96, 0, 1, 1.4, 2).piston(86, 4, 1, 1.4, 2, 2).pad(60, 9, 2, 6, 20, 27).hammer(30, 1, 1.1, 3.6, 1.8);
  // the idol is not happy: boulders
  t = section(t, 'chute').straight(30, { ...trough(8, 9, 24) }, 16);
  t = section(t, 'boulders', 'alt').straight(70, { ...trough(12, 9, 14), railL: 1.4, railR: 1.4 }).slider(56, 0, 1.8, 5, 1.2).hammer(38, 0, 2, 6, 1.3, 1).slider(20, 0, 1.8, 5, 1.4, 2);
  t.turn(-60, 80, { bank: -10 }).straight(56, { bank: 0 }).slider(120, -2, 1.8, 4, 1.3, 1).hammer(92, 0, 2, 6, 1.2, 3).slider(60, 0, 1.8, 5, 1.2, 4).hammer(36, 0, 2, 6, 1.4, 5);
  t = t.gap(5, 6, 'ziggurat', { slope: 10, shape: flat(8, 10, 1.5) }).straight(36).mud(26, 12, -8, 3, 13, 12);
  t = zigzag(t, 4);
  t = sweep(t, 'cliff', -110, 40, LIP.cliff, { slope: 9 }).bounce(70, 5, -3, 1, 6);
  // the river under the temple: currents
  t = section(t, 'river', 'glass').straight(70, flat(7.5, 8));
  belts(t, 60, 18, 7.5, [24, 6, 24]); belts(t, 36, 18, 7.5, [6, 24, 6]); belts(t, 14, 12, 7.5, [22, 0, 8]);
  // the door
  t = section(t, 'door').straight(60, flat(6, 11)).swing(30, 3, 1.5, 0, -3).swing(30, 3, 1.5, 3.1, 3).swing(8, 6, 1.7);
  t = section(t, 'end').straight(36, flat(7, 9)).straight(40, { slope: 0 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'cone', side: 1, s0: 21, s1: 33 }, { ribbon: 'terrace1', side: -1, s0: 35, s1: 53 }, { ribbon: 'terrace2', side: 1, s0: 40, s1: 50 }, { ribbon: 'terrace3', side: -1, s0: 35, s1: 53 }]);
}

/** Terraces: there and back again, each one under the open edge of the one above. */
function zigzag(t: Turtle, n: number): Turtle {
  for (let i = 0; i < n; i++) { const k = i % 2 ? -1 : 1, out = k > 0 ? { left: 9, right: 6, railL: 1.6, railR: 0.4 } : { left: 6, right: 9, railL: 0.4, railR: 1.6 };
    t = section(t, 'terrace' + (i + 1), i % 2 ? 'main' : 'alt').turn(k * 180, 7.5, { R: 7, bank: k * 18, slope: 11, ...out }, { blend: 0.15, ease: 12 });
    t.straight(44, { ...flat(7, 11, 0), railL: k > 0 ? 0 : 1.3, railR: k > 0 ? 1.3 : 0 });
    if (i === 1) t.pad(54, 7, -3, 3, 14, 18);
    if (i === 0) for (const [back, x] of [[34, -2.5], [34, 2.5], [23, 0], [12, -2.5], [12, 2.5]] as const) t.peg(back, x, 0.35, 1.5);
    if (i === 1) belts(t, 38, 32, 6, [10, 24]);
    if (i === 2) piano(t, 4, 2, { step: 9, back: 9, pitch: 5.5, r: 0.8, h: 1.1 });
    if (i === 3) t.turntable(24, 5, 0, 7); }
  return t;
}
