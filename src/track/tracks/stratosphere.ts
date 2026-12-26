import { TrackBuilder } from '../builder.ts';
import { esses, fork, lap, merge, section, sweep } from './parts.ts';
import { HALF, PIPE, loop, pegs, skiJump, spill, wide } from './lib/t3.ts';
import { withShortcuts } from './shortcuts.ts';

export function stratosphere() {
  const b = new TrackBuilder({ id: 'stratosphere', name: 'Mind The Gap', blurb: 'Eight gaps, each a little wider than the last. The last one has its own weather.', theme: 'sky', parTime: 192 });
  let t = b.start({ slope: 12 }, 700);
  // one: a gap you could step over
  t.straight(20, { ...wide(7), slope: 8 }, 14).straight(10, { slope: -4 });
  t = skiJump(t, 'one', { v: 19, slow: 0.6, down: 3, half: 7, out: 8, run: 20 });
  t.piston(12, -4.5, 0.9, 1.4, 2.2).piston(12, 0, 0.9, 1.4, 2.2, 2).piston(12, 4.5, 0.9, 1.4, 2.2, 4);
  t = sweep(t, 'crook', 98, 50, 58, { slope: 9, rail: 0.2 }).pad(70, 12, 0, 2.6, 22, 24).mud(40, 10, -4, -0.5, 14);
  // two: with a windmill on the far side
  t = section(t, 'run2').straight(28, { ...wide(7), slope: 12 }).straight(12, { slope: -7 });
  t = skiJump(t, 'two', { v: 25, slow: 0.65, down: 5, half: 8, out: 8, run: 24 });
  t.windmill(9, 0, 5.5, 1.7);
  t = section(t, 'dish', 'wood').straight(12, { R: 6, left: 6, right: 4, bank: 12, slope: 9, railL: 1, railR: 1 }).turn(724, 25, { slope: 9.5 }, { blend: 0.06 });
  t.windmill(300, -1, 4, 1.7).pad(262, 14, -4.5, -1, 24, 30).hammer(225, -1, 0.9, 3.4, 2).belt(196, 14, -5, -2, 32, 16).slider(150, -1, 0.8, 2.4, 2.2).pad(112, 14, -4.5, -1, 24, 30).mud(112, 14, 0.2, 3.5, 11).slider(60, -1, 0.8, 2.4, 2.6);
  // three: the stepping stones
  t = section(t, 'run3').straight(20, { ...wide(6), slope: 13 }).straight(10, { slope: -4 });
  for (let i = 0; i < 4; i++) t = t.gap(6, 1.5, `stone${i}`, { slope: 3, style: i % 2 ? 'alt' : 'wood', shape: wide(5.5 - i * 0.2, { railL: 0.5, railR: 0.5 }) }).straight(18, { slope: 5 }).pad(8, 6, -5, 5, 20, 21);
  t = skiJump(t, 'three', { v: 24, slow: 0.6, down: 4, half: 8, out: 9, run: 36 });
  // four: straight out of a loop
  t = sweep(t, 'elbow', -180, 50, 58, { slope: 8.5, rail: 0.2 }).pad(120, 12, -2.6, 0, 22, 24);
  t = loop(t, 'over', 6.5, 7, { slope: 6 });
  t = section(t, 'run4').straight(18, { ...wide(6), slope: 12 }).straight(14, { slope: -10 }).pad(13, 12, -5, 5, 30, 30);
  t = skiJump(t, 'four', { v: 28, slow: 0.7, down: 8, half: 8, out: 5, run: 40 });
  t.mud(34, 26, -7.8, 5.6, 19, 22).slider(8, 0, 0.9, 5, 1.6);
  // a lap with a view of where you will be in a minute
  t = lap(t, 'ledge', 1, 27, 60, { slope: 8, exit: 10, out: 56 });
  b.turtles.at(-3)!.mud(50, 12, 0, 2.8, 12);
  b.turtles.at(-2)!.slider(100, 0, 0.8, 2.2, 2.2).belt(70, 14, -4, 0, 30, 15).hammer(36, 0, 0.9, 3.2, 1.8);
  // five: over the top, or down the drain
  t = section(t, 'choice').straight(30, { ...wide(6), slope: 9, bank: -3 }, 10).hammer(14, 0, 0.9, 3.8, 1.7);
  const [l, r] = fork(t, ['high', 'drain'], 6, ['alt', 'glass']);
  l.straight(18, { ...wide(3.6), slope: 14 }).straight(12, { slope: -8 }).pad(11, 10, -3, 3, 34, 30);
  const five = skiJump(l, 'five', { v: 27, slow: 0.7, down: 8, half: 5, out: 8, run: 36 }).straight(20);
  r.straight(12, { R: 2.4, left: 4.6, right: 4.6, slope: 12 }).turn(50, 28, { ...PIPE, slope: 12 }).straight(14, { slope: 12 }).turn(-90, 28); spill(r, five, 12);
  t = section(five, 'after').straight(10, { ...wide(6), slope: 9 });
  t = sweep(t, 'brink', 145, 50, 58, { slope: 8, rail: 0.2 }).pad(100, 12, 0, 2.6, 22, 24);
  // six: off a trampoline
  t = section(t, 'run6').straight(24, { ...wide(6), slope: 12 }).straight(10, { slope: 0 });
  t = t.gap(10, 2.5, 'tramp', { slope: 4, style: 'glass', shape: wide(8) }).straight(30, { slope: 5 }).belt(24, 15, -7.8, 7.8, 25, 28).bounce(7, 7, -8, 8, 12);
  t = skiJump(t, 'six', { v: 25, from: -23, slow: 0.8, down: 12, half: 9, out: 9, run: 40 });
  t.pad(56, 10, -8, -2, 26, 40).pad(38, 10, 2, 8, 26, 40).hammer(14, 0, 1.2, 6, 1.6);
  // pachinko down a steep board
  t = section(t, 'pins', 'wood').straight(34, { ...wide(8), slope: 13, railL: 2.6, railR: 2.6 }).mud(33, 28, -6, 7.8, 15, 24).straight(46, { slope: 15 }); pegs(t, 46, 5, 8.5, 8, 4, 0.3);
  t = section(t, 'plug').straight(22, { R: 4, left: 5.5, right: 5.5, railL: 1.4, railR: 1.4, slope: 11 });
  t = section(t, 'screw', 'glass').straight(16, { ...PIPE, slope: 11 }, 14).turn(-540, 18, { slope: 11 }, { blend: 0.06 }).pad(120, 10, -3, 3, 24, 28).straight(10);
  // a bridge with holes that come and go
  t = section(t, 'bridge', 'metal').straight(58, { ...wide(6), slope: 10 }, 12).trap(46, 4.5, -5, -1.6, 2.6).trap(34, 4.5, 1.6, 5, 2.6, 0.5).trap(22, 4.5, -5, -1.6, 2.6).trap(10, 4.5, 1.6, 5, 2.6, 0.5);
  t = esses(section(t, 'wire'), 30, 42, 53, 9).pad(118, 10, -2, 2, 22, 25).wind(84, 14, 5).mud(70, 12, 0.8, 3.1, 12).belt(32, 12, -3, -0.5, 24, 12);
  t = lap(t, 'halo', -1, 26, 60, { slope: 8.5, exit: 9, out: 50 });
  b.turtles.at(-3)!.mud(50, 12, -2.8, 0, 12);
  b.turtles.at(-2)!.pad(118, 12, -3, 0.5, 22, 25).hammer(84, 0, 0.9, 3.2, 1.9).belt(60, 14, 0, 4, 30, 15).slider(26, 0, 0.8, 2.2, 2.4);
  // seven: a proper ski jump
  t = section(t, 'run7').straight(12, { ...wide(6), slope: 9 }).swing(4, 6, 1.1).straight(44, { slope: 24 }).straight(18, { slope: -10 }, 18).belt(17, 16, -5.8, 5.8, 33, 30);
  t = skiJump(t, 'seven', { v: 33, slow: 0.8, down: 22, half: 10, out: 8, run: 50 }).bounce(40, 5, -8, -2, 7).pad(26, 12, 2, 8, 26, 44);
  t = sweep(t, 'hairpin', -148, 54, 60, { slope: 8, wide: 5, rail: 0.2 }).pad(120, 12, -2.6, 0, 22, 24).mud(150, 12, 0.5, 4, 18).belt(60, 12, -2.8, 0, 30, 14);
  // a bowl, round and round and out of the bottom
  t = section(t, 'bowl', 'glass').straight(12, { R: 7, left: 9, right: 4, bank: 20, slope: 8, railL: 1, railR: 1 }).turn(700, 17, { slope: 9.5 }, { blend: 0.05 }).pad(170, 10, -6, -2, 24, 26).pad(60, 10, -6, -2, 24, 26);
  t = section(t, 'gusts', 'alt').straight(16, { ...HALF, slope: 9 }).straight(66, { slope: 10 }).wind(66, 20, 12).wind(42, 20, -14).wind(18, 18, 14);
  t = section(t, 'spine', 'wood').straight(14, { ...wide(5), slope: 9 }).bumps(60, 11, 3, { slope: 9, railL: 1, railR: 1 }).hammer(30, 0, 0.9, 3.6, 1.9);
  // eight: the big one
  t = section(t, 'tower').straight(16, { ...wide(8), slope: 6 }).swing(5, 8, 1).straight(80, { slope: 33 }, 20).straight(26, { slope: -12 }, 26).belt(25, 24, -7.8, 7.8, 42, 30);
  t = skiJump(t, 'eight', { v: 41, slow: 0.94, down: 60, half: 14, out: 8, run: 70, R: 30 });
  t.pad(100, 12, -3, 3, 26, 46).pad(76, 12, -9, -3, 26, 46).pad(76, 12, 3, 9, 26, 46).windmill(44, 0, 11, 1.5).belt(24, 16, -13, -5, 44, 12).belt(24, 16, 5, 13, 24, 12);
  // what is left of the race: a wall of a bend, two unequal lanes, and one more gap to mind
  t = section(t, 'basin', 'wood').straight(10, { R: 10, left: 11, right: 6, bank: 16, slope: 8, railL: 1.2, railR: 1 }).turn(170, 34, { slope: 8 }, { blend: 0.1 }).pad(96, 12, -8, -4, 26, 34).hammer(62, -2, 1, 4, 1.8).straight(10, wide(8)).bumper(24, 1, 0.8);
  t = section(t, 'lanes').straight(60, { ...wide(8), slope: 9 }).belt(56, 44, -7.8, -4.4, 34, 18).mud(56, 12, -3.4, 7.8, 13).bumper(36, 5).bumper(26, 0.5).pad(12, 10, -4, 4, 24, 28);
  t = t.gap(4, 1, 'mind', { slope: 6, style: 'alt', shape: wide(8) }).straight(30, { slope: 6 }).windmill(12, 0, 5, 1.8);
  t = section(t, 'end').straight(44, { ...wide(7), slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'ledge', side: -1, s0: 22, s1: 40 }, { ribbon: 'halo', side: 1, s0: 22, s1: 40 }]);
}
