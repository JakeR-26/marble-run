import { TrackBuilder } from '../builder.ts';
import { BOARD, GUTTER, cannonShot, esses, fork, lap, merge, section, sweep } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';

/** Epic: one of every kind of toy, with the train set as the centrepiece. */
export function marathon() {
  const b = new TrackBuilder({ id: 'marathon', name: 'The Whole Toy Cupboard', blurb: 'Somebody has to tidy all this up. Not you, you are busy falling off it.', theme: 'toybox', parTime: 184 });
  let t = b.start({ slope: 12, left: 6.5, right: 6.5 }, 590, 'wood');
  // skittles
  t = section(t, 'skittles', 'wood').straight(46, { ...BOARD, left: 7.5, right: 7.5, slope: 13 });
  for (let i = 0; i < 4; i++) for (let k = 0; k <= i; k++) if (i < 3 || k % 3 === 0) t.peg(24 - i * 4, (k - i / 2) * 3.4, 0.45, 2);
  // dominoes lying on top of each other: down the steps
  for (let i = 0; i < 4; i++) t = t.gap(4, 3.4, 'domino' + i, { slope: 9, style: i % 2 ? 'main' : 'alt', shape: { left: 7, right: 7 } }).straight(15);
  t = sweep(t, 'racetrack', 130, 40, 50, { slope: 9 }).pad(84, 8, 0, 2.6, 22, 27).mud(40, 10, 0, 3, 14);
  // slot cars: two lanes, two loops side by side
  t = section(t, 'grid').straight(54, { ...BOARD, slope: 12, bank: -8 }).bumper(26, 2.6, 1, 1.2).bumper(8, 0, 0.9, 1.2);
  const [a, c] = fork(t, ['slotL', 'slotR'], 5, ['alt', 'metal']);
  for (const [q, s] of [[a, -1], [c, 1]] as const) q.straight(34, { ...GUTTER, left: 2.5, right: 2.5, railL: 0.8, railR: 0.8, slope: 32 }, 14).straight(16, { slope: 0 }).pad(14, 10, -2, 2, 34, 31).loop(5.5, s * 6).straight(20, { slope: 6 });
  t = b.ribbon('pits', a.offset(3, 8.5, 4, { slope: 11, shape: { ...BOARD, left: 12, right: 12, railL: 2, railR: 2 } }), 'wood').straight(30).straight(20, { left: 6, right: 6 });
  // helter-skelter
  t = section(t, 'helter', 'glass').straight(12, { R: 2.6, left: 8.16, right: 8.16, railL: 0, railR: 0 }).turn(-600, 20, { slope: 11 }, { blend: 0.05 }).pad(120, 8, -3, 3, 24, 28);
  // spinning tops
  t = section(t, 'tops', 'wood').straight(80, { ...BOARD, left: 10, right: 10, railL: 1.8, railR: 1.8, slope: 11 }, 12);
  t.turntable(58, 6, -3.5, 2.6).turntable(40, 6, 3.5, -2.6).turntable(22, 6, -3.5, 2.6).bumper(46, -7.5, 1.2).bumper(30, 7.5, 1.2);
  // yo-yo: out and back underneath
  t = lap(t, 'yoyo', -1, 24, 52, { slope: 9, exit: 11, out: 40 });
  b.turtles.at(-3)!.pad(26, 8, 0, 3, 22, 27); b.turtles.at(-2)!.windmill(92, 0.5, 3, 1.6).pad(46, 8, -1, 3, 22, 27);
  // the piano: every key goes down in turn
  t = section(t, 'piano', 'metal').straight(20, { ...BOARD, left: 9, right: 9, railL: 1.6, railR: 1.6, slope: 13 }).straight(66);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) t.piston(70 - i * 11, -6.6 + k * 4.4 + (i % 2 ? 1.1 : -1.1), 0.8, 1.3, 2.4, k * 0.9 + i * 0.5);
  t = section(t, 'pedal').turn(70, 34, { ...GUTTER, railL: 0.8, railR: 0.8, slope: 10 }).hammer(26, 0, 1, 3, 1.9);
  // jack-in-the-box, onto a row of trampolines
  t = cannonShot(section(t, 'crank', 'metal').straight(11.6, { ...BOARD, slope: 6 }), 'lid', { fwd: 25, up: 16, down: 14, slope: 12, len: 40, half: 9 }).bumper(15, -3.6, 1.2).bumper(9, 3.2, 1.2);
  t = section(t, 'cushions', 'alt').straight(60, { ...BOARD, left: 8, right: 8, railL: 2.4, railR: 2.4, slope: 13 });
  t.bounce(46, 6, -8, 0, 7).bounce(34, 6, 0, 8, 7).bounce(22, 6, -8, 0, 7).bounce(10, 6, 0, 8, 7);
  // THE TRAIN SET: a figure of eight on two moving tracks. One is always the express and they swap over at every signal
  const line = { R: 30, left: 6, right: 6, railL: 1.8, railR: 1.8, bank: 0 };
  t = section(t, 'station', 'wood').straight(44, { ...line, slope: 7 }).windmill(18, 0, 3.6, 1.6).belt(12, 12, -6, 0, 32, 26).belt(12, 12, 0, 6, 14, 14);
  t = section(t, 'express', 'metal').turn(-250, 44, { ...line, bank: -30, slope: 5 }, { blend: 0.1 });
  t.belt(180, 62, -6, 0, 34, 26).belt(180, 62, 0, 6, 12, 12).belt(108, 90, 0, 6, 36, 26).belt(108, 90, -6, 0, 12, 12);
  t = section(t, 'crossing', 'wood').straight(34, { bank: 0, slope: 15 }, 12).straight(116, { slope: 6 }).swing(122, 6, 1.7).belt(114, 50, -6, 0, 38, 30).belt(114, 50, 0, 6, 7, 10).belt(60, 52, 0, 6, 38, 30).belt(60, 52, -6, 0, 7, 10);
  t = section(t, 'tunnel', 'glass').turn(250, 44, { R: 5, left: 15.7, right: 15.7, railL: 0, railR: 0, slope: 6 }, { blend: 0.1 }).pad(150, 10, -4, 4, 26, 32);
  // the bridge is missing
  t = section(t, 'trestle', 'wood').straight(50, { ...line, slope: 12 }).straight(18, { slope: -8 }).belt(40, 38, -6, 6, 36, 30);
  t = t.gap(20, 7, 'siding', { slope: 14, style: 'alt', shape: { R: 18, left: 10, right: 10, railL: 2, railR: 2 } }).straight(50).mud(16, 14, -7, 7, 21, 16);
  t = sweep(t, 'skirting', 108, 56, 57, { slope: 8 }).pad(58, 9, 0.5, 3, 24, 28);
  // a jigsaw with pieces that drop out
  t = section(t, 'jigsaw', 'alt').straight(84, { ...BOARD, left: 7.5, right: 7.5, slope: 11 });
  t.trap(66, 7, -7.5, -1.5, 3.4).trap(46, 7, 1.5, 7.5, 3.4, 0.35).trap(24, 7, -3, 3, 3.4, 0.7).pad(54, 8, 2, 6, 22, 26).pad(34, 8, -6, -2, 22, 26);
  // snakes and ladders
  t = section(t, 'dice').straight(28, { ...BOARD, slope: 17 }, 8).bumper(7, 0, 0.9, 1.2);
  const [snake, ladder] = fork(t, ['snake', 'ladder'], 5, ['main', 'wood']);
  esses(snake, -30, 34, 46, 11);
  ladder.straight(128, { slope: 8 }).belt(116, 52, -2.5, 2.5, 26, 16).belt(56, 40, -2.5, 2.5, 26, 16);
  t = merge(ladder, snake, 1, 'board').straight(16);
  // hoopla: through two hoops, one after the other
  t = section(t, 'hoopla').straight(38, { ...GUTTER, slope: 30, railL: 0.8, railR: 0.8 }, 16).straight(18, { slope: 0 }).pad(14, 10, -2, 2, 34, 32).loop(6, -9).straight(18, { slope: 14 }, 8).pad(16, 14, -3, 3, 40, 31).straight(8, { slope: 0 }).loop(4.6, -8).straight(18, { R: 8, left: 6, right: 6, slope: 12, railL: 1.4, railR: 1.4 }, 6);
  // bath time: ducks, then down the plughole
  t = section(t, 'bath', 'metal').straight(20, { R: 7, left: 9, right: 9, railL: 0.4, railR: 0.4, slope: 10 }).turn(100, 54, {}, { blend: 0.3 }).straight(20);
  t.slider(112, 0, 1.1, 4, 1.4).slider(88, 0, 1.1, 4, 1.7, 1).slider(64, 0, 1.1, 4, 1.4, 2).slider(40, 0, 1.1, 4, 1.7, 3).slider(16, 0, 1.1, 4, 1.4, 4);
  t = section(t, 'plughole', 'glass').turn(-300, 22, { R: 7, left: 4, right: 7, railL: 0.5, railR: 0.6, bank: -18, slope: 9 }, { blend: 0.08 }).pad(66, 8, 2, 6, 22, 28).turn(-380, 11, { bank: -30, slope: 14 }, { blend: 0.05 }).mud(62, 8, -3, 1, 9);
  // kite: open on both sides and it is blowing
  t = section(t, 'kite', 'wood').straight(80, { ...BOARD, left: 7, right: 7, railL: 0, railR: 0, slope: 9 }).wind(69, 28, 5).wind(38, 32, -5);
  // a pop-gun, for anybody who has fallen behind: it only goes off every so often
  t = cannonShot(section(t, 'popgun', 'metal').straight(18, { ...BOARD, railL: 1.6, railR: 1.6, slope: 8 }), 'lampshade', { fwd: 28, up: 17, down: 20, slope: 14, len: 44, half: 11 }).pad(20, 9, -7, -2, 22, 28).mud(20, 9, 0, 7, 14);
  t = section(t, 'slinky', 'metal').turn(-90, 34, { R: 5, left: 6, right: 6, railL: 0.6, railR: 0.6, slope: 10 }).bumps(54, 7, 3, { slope: 12 }).turn(90, 34, { slope: 10 }).pad(160, 8, -3, 0, 22, 27).mud(40, 9, -4, 0, 14).pad(26, 8, 0, 3, 22, 27);
  // everything back in the box: one last look at all of it
  t = section(t, 'tidy').straight(20, { ...BOARD, left: 8, right: 8, slope: 18 }).straight(60);
  t.windmill(52, 0, 3.6, 1.5).spinner(36, -4, 3, 1.8).spinner(36, 4, 3, -1.8).bumper(24, -2.6, 1.2).bumper(18, 3.4, 1.2).swing(6, 8, 2);
  t = section(t, 'end').straight(34, { ...BOARD, slope: 20 }).straight(40, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'yoyo', side: 1, s0: 12, s1: 32 }]);
}
