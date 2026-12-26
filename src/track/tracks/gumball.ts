import { TrackBuilder } from '../builder.ts';
import { section } from './parts.ts';
import { flat, pipe, volley } from './lib/t2.ts';
import { withShortcuts } from './shortcuts.ts';

const LIP = 3.5;
/** Round the glass globe among the gumballs, fired out of the machine all at once, down one enormous corkscrew, into the tray. */
export function gumball() {
  const b = new TrackBuilder({ id: 'gumball', name: 'Gumball Machine', blurb: 'Insert twelve marbles, turn the handle, stand well back.', theme: 'candy', parTime: 58 });
  let t = b.start({ slope: 10 }, 216);
  // the globe: a wide banked dish full of gumballs, the outside edge low enough to be bumped over
  t = section(t, 'globe', 'glass').turn(300, 24, { R: 16, left: 9, right: 6, railL: 2, railR: 1.6, bank: 14, slope: 9 }, { blend: 0.1, ease: 16 });
  for (const [back, x, r] of [[104, -4.5, 1], [90, 1, 0.9], [76, -6, 1], [48, -5, 1], [36, 1.5, 0.9]] as const) t.bumper(back, x, r, 1.4);
  // the handle turns, and out they all go
  t = section(t, 'funnel').straight(22, flat(6, 14), 12);
  t = volley(t, 'catcher', { fwd: 31, up: 18, down: 16, slope: 14, len: 46 });
  t.straight(16, { ...pipe(2.8), slope: 9 });
  // the corkscrew: glass, open on the outside for most of a turn, glass again, then a broad open coil round the foot of it
  t = section(t, 'screwTop', 'glass').turn(480, 15, { slope: 10 }, { blend: 0.03 }).pad(100, 10, -3, 3, 22, 28).spinner(62, -4, 2, 2.2).pad(30, 10, -3, 3, 20, 28);
  t = section(t, 'screwOpen', 'alt').turn(70, 15, { R: 3, left: 6.6, right: 4, bank: 14 }, { blend: 0.05 }).turn(190, 15, { left: LIP }, { blend: 0.04, ease: 12 }).pad(46, 10, -3, 3, 20, 25);
  t = section(t, 'screwPop', 'glass').turn(170, 15, { ...pipe(3) }, { blend: 0.03 }).pad(43, 5, -9, 9, 16, 24);
  for (let i = 0; i < 3; i++) t.piston(36 - i * 11, i % 2 ? -5 : -1.5, 0.75, 1.3, 2.4, i * 1.4);
  t = section(t, 'screwWide', 'alt').turn(330, 26, { R: 14, left: 8, right: 5, railL: 0, railR: 1.2, bank: 17, slope: 9 }, { blend: 0.08 });
  t.mud(140, 9, -9, -3.5).pad(120, 8, -9, -5, 22, 28).slider(92, -3, 1, 3, 1.7).windmill(60, -3, 3.4, 1.5).bounce(30, 6, -9, -2.5, 8);
  // the tray: a drop, a pinball field, and a flap that only lets some of them out
  t = section(t, 'spout').straight(30, { ...flat(7), slope: 24 }, 12);
  t = t.gap(6, 4, 'tray', { slope: 12, shape: flat(9, 12, 1.6) }).straight(70);
  for (const [back, x] of [[58, 0.8], [52, -5], [52, 5.4], [42, -1.2]] as const) t.bumper(back, x, 1.3, 1.4);
  t.flipper(30, -8, 4.6, 25, 3.2).flipper(30, 8, 4.6, 155, -3.2).trap(24, 5, -4.5, -0.5, 2.6).swing(9, 9, 1.9);
  t = section(t, 'end').straight(30, { ...flat(8, 7) }).straight(40, { slope: 0 });
  return withShortcuts(b.finish(t, 58), [{ ribbon: 'screwOpen', side: -1, s0: 14, s1: 40 }]);
}
