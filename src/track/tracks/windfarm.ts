import { TrackBuilder } from '../builder.ts';
import { GUTTER, esses, fork, merge, section, sweep } from './parts.ts';
import { HALF, PIPE, loop, skiJump, wide } from './lib/t3.ts';
import { withShortcuts } from './shortcuts.ts';

export function windfarm() {
  const b = new TrackBuilder({ id: 'windfarm', name: 'Wind Farm', blurb: 'Thirteen windmills. Unlucky for some, breezy for everybody.', theme: 'sky', parTime: 135 });
  let t = b.start({ slope: 12 }, 420);
  // the farm gate: two small mills side by side, turning into each other
  t.straight(40, { ...wide(8), slope: 9 }, 20).windmill(12, -4, 3.4, 1.9).windmill(12, 4, 3.4, -1.9, 0.6);
  t = sweep(t, 'lane', -100, 46, 58, { slope: 9, rail: 0.25 });
  // side winds in a half-pipe: blown up one wall, then up the other
  t = section(t, 'draught', 'alt').straight(16, { ...HALF, slope: 9 }).straight(84, { slope: 10 }).wind(84, 20, 11).wind(60, 20, -13).wind(36, 20, 13).wind(14, 13, -11);
  // the first good one: it sweeps you to the right, on to the quick belt; the left is mud
  t = section(t, 'yard').straight(16, { ...wide(8), slope: 8 }).straight(54, { slope: 8 }).windmill(50, -3.2, 5.2, 1.7).belt(40, 26, 1.5, 7.6, 30, 16).mud(38, 16, -7.8, -1.2, 9);
  t = section(t, 'hop').straight(10, { ...wide(6), slope: -8 }).pad(9, 9, -5.6, 5.6, 26, 26);
  t = skiJump(t, 'field', { v: 25, slow: 0.55, down: 8, half: 9, out: 8, run: 34 });
  // the helter-skelter: down round the inside of a tower mill
  t = section(t, 'tower', 'wood').straight(10, { R: 5, left: 6, right: 4, bank: 14, slope: 9, railR: 1, railL: 1 }).turn(560, 24, { slope: 9.5, railL: 0.45 }, { blend: 0.05 });
  t.slider(205, -1, 0.8, 2.2, 2).pad(170, 14, -4.6, -1.4, 22, 32).slider(130, -1, 0.8, 2.2, 2.4, 1).pad(95, 14, -4.6, -1.4, 22, 32).slider(52, -1, 0.8, 2.2, -2.8, 2);
  t = section(t, 'track').straight(30, { ...wide(6), slope: 10 }).swing(6, 6, 1.2).bumps(48, 11, 3);
  t = sweep(t, 'hedge', -120, 44, 55, { slope: 8 }).pad(80, 12, 0, 2.6, 24, 25);
  // over the ridge in the open, or down the cable shaft in the dry
  t = section(t, 'pylon').straight(38, { ...wide(6), bank: 8, slope: 9 }, 12).windmill(24, -1.5, 4, 2.1);
  const [l, r] = fork(t, ['ridge', 'shaft'], 6, ['alt', 'glass']);
  esses(l, -32, 38, 50, 9.5);
  r.turn(40, 28, { ...PIPE, slope: 9 }).straight(20).pad(16, 10, -3, 3, 20, 26).turn(-80, 28).straight(20).turn(40, 28);
  t = merge(l, r, -1, 'cutting', 6).straight(16, { slope: 11 });
  t = loop(t, 'gyre', 6, 7, { slope: 10 });
  t = sweep(t, 'brow', 125, 42, 58, { rail: 0.2, slope: 9 });
  // THE BIG THREE: huge mills on a road with no left-hand edge. They bat you off it, and that is the way to win: the road comes back underneath
  t = section(t, 'giants', 'wood').straight(14, { ...wide(6), slope: 6 }).straight(76, { ...wide(5, { railL: 0 }), slope: 5 }).mud(84, 12, -3.4, 5, 11, 20);
  t.windmill(64, 1.5, 9, -1.3).windmill(44, 1, 9, -1.3, 0.55).windmill(24, 0.5, 9, -1.3, 1.1);
  t = section(t, 'mill').turn(180, 24, { R: 8, left: 8, right: 4, bank: 18, railL: 1.4, railR: 1, slope: 7 }, { blend: 0.1 }).pad(74, 12, -3.5, 0.5, 26, 24).mud(38, 12, -0.5, 3.6, 10).straight(64, { ...wide(7), bank: 0, slope: 7 }).spinner(48, -4, 2.6, 1.6).spinner(24, 4, 2.6, -1.6).pad(40, 8, -1, 3, 26, 26);
  t = section(t, 'millpond').turn(180, 33, { R: 8, left: 8, right: 4, bank: 18, railL: 1.4, railR: 1, slope: 7 }, { blend: 0.1 }).pad(104, 12, -3.5, 0, 26, 25).slider(52, -2, 0.8, 2.4, 2.7);
  t = section(t, 'barn', 'alt').straight(130, { R: 18, left: 13, right: 13, railL: 2, railR: 2, bank: 0, slope: 8 }, 10);
  t.bumper(60, -7).bumper(60, 7).bumper(46, -5).bumper(46, 9).swing(8, 7, 1);
  // the wind tunnel
  t = section(t, 'funnel').straight(24, { R: 5, left: 6, right: 6, railL: 1, railR: 1, slope: 10 });
  t = section(t, 'tunnel', 'glass').straight(20, { ...PIPE, slope: 10 }, 12).wiggle(90, 30, { slope: 10 }, 1).pad(80, 10, -3, 3, 20, 28).pad(30, 10, -3, 3, 20, 28);
  t = section(t, 'spout').straight(24, { ...wide(5), slope: 10 }, 12).swing(8, 5, 1, 2).pad(5, 5, -4.6, 4.6, 26, 22);
  // sails: an open slant in a steady gale from the right, mud where it is sheltered
  t = section(t, 'sails', 'wood').straight(90, { ...wide(6, { railL: 0, railR: 1.2 }), bank: 9, slope: 10 }, 16).wind(76, 24, -5.5).wind(40, 24, -5.5).mud(64, 12, 2.5, 5.8, 10).mud(28, 12, 2.5, 5.8, 10).peg(50, -2, 0.4).peg(20, 1, 0.4);
  t = sweep(t, 'gable', -150, 36, 56, { slope: 9, rail: 0.15 }).pad(104, 14, -2.6, 0.5, 20, 23);
  // haystacks
  t = section(t, 'stacks', 'alt').straight(66, { ...wide(8), slope: 10 }).bounce(56, 5, -7, -2, 7).bounce(44, 5, 0.5, 5, 7).bounce(32, 5, -4, 0.5, 7).windmill(12, 0, 6, 1.4);
  t = section(t, 'spin').straight(10, { R: 5, left: 4, right: 6, bank: -14, slope: 9, railL: 1, railR: 0.6 }).turn(-400, 26, { slope: 9.5 }, { blend: 0.05 }).pad(188, 12, 1, 4.5, 26, 27).belt(158, 14, 2, 5.6, 30, 16).hammer(130, 0.5, 0.9, 3.2, 1.9).belt(100, 14, 2, 5.6, 30, 16).hammer(60, 0.5, 0.9, 3.2, 2.3);
  // the last field: four mills, one of them turning your way
  t = section(t, 'gauntlet').straight(96, { ...wide(9), slope: 8 }).windmill(80, -4.5, 4, 1.6).windmill(80, 4.5, 4, -1.6).windmill(58, 0, 5, 2).windmill(36, -4.5, 4, -1.8, 0.4).windmill(36, 4.5, 4, 1.8, 0.4).pad(28, 10, -2, 2, 30, 34);
  t = section(t, 'ramp').straight(14, { ...wide(7), slope: -9 }).pad(13, 9, -6.5, 6.5, 40, 26);
  t = skiJump(t, 'home', { v: 27, slow: 0.62, down: 8, half: 10, out: 3, run: 44 });
  t = section(t, 'end').straight(44, { ...wide(7), slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'giants', side: -1, s0: 20, s1: 88 }]);
}
