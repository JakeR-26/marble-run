import { TrackBuilder } from '../builder.ts';
import { BOARD, GUTTER, esses, fork, merge, section, sweep } from './parts.ts';
import { bowl } from './lib/t1.ts';
import { withShortcuts } from './shortcuts.ts';

/** Medium: sweets of all kinds on the way to a giant bowl, which everybody circles until they fall through the hole in the bottom. */
export function jawbreaker() {
  const b = new TrackBuilder({ id: 'jawbreaker', name: 'Jawbreaker', blurb: 'Round and round and round and down the hole. Lasts about as long as the real thing.', theme: 'candy', parTime: 86 });
  let t = b.start({ slope: 12, left: 6.5, right: 6.5 }, 330);
  // mints sliding about on a counter
  t = section(t, 'mints', 'alt').straight(52, { ...BOARD, left: 8, right: 8, slope: 13 });
  t.slider(40, -3.5, 1.1, 2.6, 1.5).slider(30, 3.5, 1.1, 2.6, 1.8, 1).slider(20, -3.5, 1.1, 2.6, 1.5, 2).slider(10, 3.5, 1.1, 2.6, 1.8, 3);
  // a liquorice bootlace with nothing either side of it
  t = section(t, 'bootlace', 'metal').straight(10, { ...GUTTER, slope: 11 }); esses(t, 40, 34, 53, 10, 10).pad(116, 7, -1.4, 1.4, 20, 24).hammer(76, 0, 0.8, 2.8, 2).pad(44, 7, -1.4, 1.4, 20, 24);
  // sherbet fountain: up and over
  t = section(t, 'sherbet').straight(34, { ...BOARD, left: 7, right: 7, slope: 16 }).bounce(9, 9, -7, 7, 11);
  t = t.gap(14, 7, 'dip', { slope: 14, style: 'alt', shape: { R: 24, left: 9, right: 9, railL: 1.8, railR: 1.8 } }).straight(44);
  t.turntable(20, 6, 0, 2.6);
  // chewing gum, and lollipops turning on their sticks
  t = sweep(t, 'gum', -100, 44, 60, { slope: 9 }).mud(66, 12, -3, 0.5, 12).pad(40, 8, -3, -0.5, 22, 28);
  t = section(t, 'lollies', 'alt').straight(56, { ...BOARD, left: 7.5, right: 7.5, slope: 13 }).windmill(38, -3.7, 3.1, 1.7).windmill(24, 3.7, 3.1, -1.7).swing(4, 7.5, 1.8);
  // THE BOWL. The road runs once round above it first, and the rail on the inside does not go all the way
  t = section(t, 'rimroad', 'metal').straight(24, { ...BOARD, left: 6, right: 4, slope: 12 }).turn(110, 36, { bank: 20, railL: 1.2, railR: 0.8, slope: 9 }).pad(52, 9, -4, -1, 22, 27).mud(24, 10, -1, 4, 13).turn(70, 36, { railR: 0, bank: 38, right: 3.4 }, { blend: 0.03, ease: 16 }).hammer(20, -0.5, 0.8, 2, 1.8).turn(80, 36, { R: 20, bank: 50, left: 1, right: 5, railL: 1.3, railR: 0, slope: 7 }, { blend: 0.03, ease: 50 });
  t = bowl(t, 'bowl', 1, 36, { rim: 36.8, hole: 4, depth: 30, prog: 90, exit: 60 });
  t.straight(8).straight(26, { slope: 14 }, 24);
  // down the gullet and once round the stomach
  t = section(t, 'gullet', 'glass').straight(30, { R: 3.2, left: 5, right: 5, railL: 0.6, railR: 0.6, slope: 24 }).straight(14, { slope: 0 }).pad(12, 9, -2, 2, 34, 31).loop(5.5, 8).straight(16, { R: 8, left: 5, right: 5, slope: 12, railL: 1.4, railR: 1.4 }, 5);
  t = section(t, 'pick').straight(28, { ...BOARD, slope: 12, bank: -8 }).bumper(8, 0, 0.9, 1.2);
  const [l, r] = fork(t, ['treacle', 'fizz'], 5, ['wood', 'alt']);
  l.straight(74, { slope: 9 }).mud(60, 14, -2.5, 0.4, 9).mud(30, 14, -0.4, 2.5, 9);
  r.wiggle(62, 18, { R: 3.4, slope: 10 }).hammer(44, 0, 0.9, 2.2, 2).pad(56, 9, -2, 2, 22, 26);
  t = merge(l, r, -1, 'mix').straight(40, { left: 7, right: 7, slope: 14 }).bumper(28, -3, 1.2).bumper(28, 3, 1.2).bumper(18, 0.8, 1.2).spinner(6, 0, 2.6, 1.6);
  t = section(t, 'end').straight(30, { ...BOARD, slope: 14 }).straight(38, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'rimroad', side: 1, s0: 110, s1: 160 }]);
}
