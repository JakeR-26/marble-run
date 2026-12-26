import { TrackBuilder } from '../builder.ts';
import { fork, lap, section, sweep } from './parts.ts';
import { PIPE, loop, skiJump, spill, wide } from './lib/t3.ts';
import { withShortcuts } from './shortcuts.ts';

export function arcade() {
  const b = new TrackBuilder({ id: 'arcade', name: 'Insert Coin', blurb: 'Seven loops, no brakes worth mentioning, and a high score table that only remembers first place.', theme: 'neon', parTime: 56 });
  let t = b.start({ slope: 14 }, 260);
  // coin slot: three coins bob up in the way, pads between them
  t.straight(34, { ...wide(7), slope: 10 }, 16).piston(20, -4, 1.1, 1.5, 2.6).piston(20, 0, 1.1, 1.5, 2.6, 2.1).piston(20, 4, 1.1, 1.5, 2.6, 4.2).pad(13, 9, -5, -2.4, 30, 30).pad(13, 9, 2.4, 5, 30, 30);
  t = loop(t, 'one', 5, 7, { slope: 10 });
  t = sweep(t, 'corner', -110, 42, 56, { slope: 9, rail: 0.1 }).pad(60, 12, -2.6, 0, 24, 26);
  // player one takes the loop, player two the pipe under it
  t = section(t, 'select').straight(36, { ...wide(6), slope: 10, bank: 3 }, 12).hammer(20, 0, 1, 4, 2.3);
  const [l, r] = fork(t, ['p1', 'p2'], 6, ['alt', 'glass']);
  let p1 = loop(l, 'two', 6, -7, { slope: 10 }).straight(56, { ...wide(6), slope: 12 }, 16);
  r.straight(10, { R: 2.4, left: 4.6, right: 4.6, slope: 7 }).turn(38, 24, { ...PIPE, slope: 5 }).pad(14, 10, -3, 3, 24, 28).turn(-76, 24); spill(r, p1, 14);
  t = lap(section(p1, 'join').straight(10, { ...wide(5), slope: 9 }), 'warp', -1, 24, 56, { slope: 9, exit: 10, out: 50 });
  b.turtles.at(-3)!.pad(58, 8, -4, 0, 24, 26).mud(28, 10, -2.8, 0, 13);
  b.turtles.at(-2)!.pad(110, 12, -3.5, 0, 28, 28).slider(70, 0, 0.8, 2.2, 2.6).pad(40, 12, -3.5, 0, 28, 28);
  // tilt: a small pinball table
  t = section(t, 'tilt').straight(50, { ...wide(8), slope: 10 }, 12).bumper(40, -4.5).bumper(40, 4.5).hammer(30, 0, 1.1, 4.5, 2.4).flipper(18, -7.8, 4.6, 30, 4).flipper(18, 7.8, 4.6, 150, -4).swing(8, 8, 1.15).pad(6, 6, -7, 7, 34, 26);
  // the big five, each one taller than the last
  for (let i = 0; i < 5; i++) t = loop(t, 'big' + i, 5 + i, i % 2 ? -7 : 7, { slope: 6, run: 20 + i * 2 });
  t = section(t, 'up').straight(14, { ...wide(5), slope: -8 }, 14).belt(13, 12, -4.8, 4.8, 34, 30);
  t = skiJump(t, 'bonus', { v: 34, slow: 0.72, down: 9, half: 9, out: 7, run: 46 });
  t.bumper(26, -4).bumper(26, 4).bumper(14, -7.5).bumper(14, 7.5);
  t.mud(10, 10, -5.5, 9, 22, 34);
  t = section(t, 'scores', 'alt').straight(44, { ...wide(8), slope: 9, railL: 2.8, railR: 2.8 }, 8).belt(40, 34, -7.8, -4.5, 34, 16).slider(30, 1.5, 0.9, 4, 2.2).slider(16, 1.5, 0.9, 4, -2.8).pad(24, 5, -1, 6, 28, 30);
  t = section(t, 'end').straight(24, { ...wide(7), slope: 6 }).pad(20, 12, -1.5, 1.5, 30, 34).straight(34, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'warp', side: 1, s0: 22, s1: 40 }]);
}
