import type { Pose, Shape, Turtle } from '../builder.ts';
import { TrackBuilder } from '../builder.ts';
import { esses, lap, section, sweep } from './parts.ts';
import { belts, flat, piano, pipe, stairs, trough, volley, vortex } from './lib/t2.ts';
import { withShortcuts } from './shortcuts.ts';

const LIP = { rim: 52, collar: 52, shoulder: 52, knee: 52, cone: 52, coast: 52, saddle: 52, heel: 52, obsidian: 58 };

/** Always turning right, all the way round and down the mountain, from the crater rim to the sea bed. Halfway down the path splits in three. */
export function caldera() {
  const b = new TrackBuilder({ id: 'caldera', name: 'Long Way Down', blurb: 'Crater rim to sea bed. The lift is out of order, on fire, and lava.', theme: 'volcano', parTime: 198 });
  let t = b.start({ slope: 11 }, 760);
  t = sweep(t, 'rim', 130, 52, LIP.rim, { slope: 8, wide: 5 }).pad(90, 8, 0, 4, 18, 25);
  t = section(t, 'fumaroles').straight(76, flat(7, 11));
  for (const [back, x] of [[66, -7], [66, 2.4], [50, -2.3], [34, -7], [34, 2.4], [18, -2.3]] as const) t.bounce(back, 5, x, x + 4.6, 9);
  t = sweep(t, 'collar', 100, 44, LIP.collar, { slope: 9 }).pad(98, 7, 0, 3, 14, 23);
  // the plug has gone: straight down, round once, and off
  t = section(t, 'plug').straight(54, { R: 5, left: 4.6, right: 4.6, railL: 0.3, railR: 0.3, slope: 27 }, 16).straight(20, { slope: 0, R: 3, left: 4, right: 4 });
  t = section(t, 'ringOfFire', 'glass').loop(6, 6.6).straight(10, { slope: 6 });
  t = section(t, 'basalt').straight(82, flat(7, 12)); piano(t, 6, 3, { step: 11, pitch: 4.6, back: 8, r: 0.9, h: 1.1, speed: 1.9 });
  t = sweep(t, 'shoulder', 80, 50, LIP.shoulder, { slope: 9 }).pad(72, 8, -1, 3, 14, 23);
  t = stairs(t, 'step', 7, { tread: 10, drop: 2, gap: 2.5, half: 6.5, slope: 6, styles: ['alt', 'main'] });
  t = section(t, 'lavaTube', 'glass').straight(20, { ...pipe(2.8), slope: 12 }).turn(70, 34).wiggle(70, 26, { slope: 11 }).pad(40, 9, -3, 3, 20, 28).turn(40, 34);
  t = section(t, 'ash').straight(74, flat(7.5, 9)); belts(t, 62, 18, 7.5, [22, 8, 22]); belts(t, 38, 18, 7.5, [8, 22, 8]); t.mud(12, 8, -7.5, 0, 9);
  t = sweep(t, 'knee', 90, 46, LIP.knee, { slope: 9 }).bounce(60, 5, 0, 3, 5);
  t = section(t, 'goatTrack', 'alt').wiggle(120, 34, trough(6.5, 7, 9), 2).slider(84, 0, 0.7, 2.6, 1.4).slider(60, 0, 0.9, 3, -1.5, 1).slider(28, 0, 0.9, 3, 1.6, 2);
  t = sweep(t, 'saddle', 100, 42, LIP.saddle, { slope: 9 }).pad(70, 8, -1, 3, 16, 23);
  // three ways down
  t = section(t, 'lookout').straight(66, { ...flat(9.4, 15), railL: 1.6, railR: 1.6, bank: 1.5 }, 16);
  for (let i = 0; i < 3; i++) for (let k = -3; k <= 3; k++) t.peg(38 - i * 10, k * 2.9 + (i % 2 ? 0.75 : -0.7), 0.3, 1.5);
  t = threeWays(b, t);
  t.straight(60, { slope: 13 }).flipper(36, -11, 4.5, 20, 3).flipper(36, 11, 4.5, 160, -3).turntable(16, 5, 0, 5);
  t = sweep(t, 'heel', 90, 44, LIP.heel, { slope: 9 }).pad(88, 8, 0, 4, 16, 23);
  // rotten planks over a drop, with sound ones between
  t = section(t, 'planks', 'wood').straight(90, flat(6, 8, 0.5));
  for (let i = 0; i < 6; i++) { const k = [-1, 1, 0, 1, -1, 0][i]; t.trap(80 - i * 13, 6, k * 4 - 1.7, k * 4 + 1.7, 3, i * 0.37); }
  t = lap(t, 'cone', 1, 26, LIP.cone, { slope: 9, exit: 11, out: 40 });
  b.turtles.at(-3)!.pad(34, 7, 0, 3, 10, 20);
  const u = b.turtles.at(-2)!; u.pad(120, 8, -5, -1, 18, 25).piston(92, -3, 0.9, 1.1, 2).hammer(40, -1, 1.1, 3.6, 1.8);
  // over the gorge
  t.turntable(16, 5, 0, 5);
  t = section(t, 'jetty').straight(24, flat(6, 14)).pad(12, 7, -5, 0, 16, 24);
  t = volley(t, 'gorge', { fwd: 31, up: 22, down: 26, slope: 14, half: 12, len: 50 }).pad(46, 8, -4, 4, 14, 27).turntable(16, 5, 0, 6);
  t = section(t, 'bamboo').straight(72, flat(8, 14));
  for (let i = 0; i < 4; i++) for (const x of i % 2 ? [-6, -2, 2, 6] : [-4, 0, 4]) t.peg(56 - i * 13, x + 0.4, 0.38, 1.6);
  t = sweep(t, 'coast', 120, 48, LIP.coast, { slope: 9 }).pad(125, 8, -5, -1, 16, 24).bounce(70, 5, -1, 3, 6).mud(26, 7, -5, -1, 14, 12);
  t = section(t, 'obsidian', 'metal').straight(6, { slope: 10 }); t = esses(t, 30, 50, LIP.obsidian, 9, 16).pad(156, 8, -1.5, 1.5, 12, 20).peg(118, 0.8, 0.4, 1.4).pad(36, 7, -1, 2, 14, 24);
  t = section(t, 'bumpyRide', 'alt').bumps(96, 9, 3, { ...flat(6, 10) }).hammer(70, 0, 1.2, 4.4, 1.8).hammer(38, 0, 1.2, 4.4, 2, 1.5);
  t = section(t, 'springs').straight(80, flat(7.5, 9)).turntable(62, 5, -2.5, 6).turntable(40, 5, 2.5, -6).windmill(14, 0, 4, 1.5);
  // off the cliff, into the sea, down the whirlpool
  t = section(t, 'cliff').straight(60, { R: 7, left: 6, right: 6, railL: 1, railR: 1, slope: 30 }, 18).straight(12, { slope: 14 });
  t = t.gap(16, 12, 'splash', { slope: 16, shape: { R: 16, left: 11, right: 11, railL: 2, railR: 2 } }).straight(40, { slope: 10 });
  t = vortex(t, 'whirlpool', 630, 36, 16, { R: 12, left: 9, right: 6, railL: 1.5, railR: 1, bank: 20, slope: 7 }, 'glass');
  t.pad(285, 9, -8, -4, 22, 28).turntable(250, 4, -4, -6).mud(222, 8, -9, -6, 13).pad(196, 9, -6, -2, 18, 25).hammer(160, -2, 1.2, 4, 1.7).pad(135, 9, -8, -4, 20, 27).windmill(100, -3, 3.4, 1.6).turntable(66, 4, -3.5, 7).bounce(32, 6, -8, -2, 8);
  t = section(t, 'reef').straight(70, flat(8, 13)).bumper(46, -5, 0.8).bumper(46, 4.4, 0.8).swing(26, 4, 1.6, 0, -4).swing(26, 4, 1.6, 3.1, 4);
  t = section(t, 'end').straight(36, flat(7, 9)).straight(40, { slope: 0 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'cone', side: -1, s0: 27, s1: 39 }]);
}

/** Left: a tunnel. Middle: straight down through everything. Right: a ledge with nothing next to it. All three drop on to the same meadow. */
function threeWays(b: TrackBuilder, t: Turtle): Turtle {
  const F = 270, D = 58, len = 285, base = t.prog;
  const lane: Partial<Shape> = { ...flat(3.6, 8) };
  const at = (f: number, x: number, d: number, turn: number, slope: number, s: Partial<Shape>, p: number): Pose => ({ ...t.offset(f, x, d, { turn, slope, shape: { ...lane, ...s } }), prog: base + p * len });
  const go = (name: string, x: number, style: string, s: Partial<Shape>) => b.ribbon(name, { ...t.offset(0.05, x, 0.05, { shape: { ...lane, ...s } }), prog: base }, style);
  const end = (x: number): Pose => at(F, x, D, 0, 9, { left: 3.4, right: 3.4, railL: 1.2, railR: 1.2 }, 1);
  const L = go('tunnel', -5.8, 'metal', {}).connect(at(70, -34, 18, -30, 13, pipe(2.7), 0.27)).connect(at(150, -62, 34, 8, 9, pipe(2.7), 0.58)).pad(40, 9, -3, 3, 22, 30);
  L.connect(at(215, -36, 47, 24, 10, pipe(2.7), 0.8)).pad(20, 9, -3, 3, 22, 30).connect(end(-8));
  const M = go('gauntlet', 0, 'main', { left: 2.1, right: 2.1 }).connect(at(90, 0, 22, 0, 12, { left: 5, right: 5 }, 0.33)).connect(at(180, 0, 40, 0, 11, { left: 5, right: 5 }, 0.67));
  for (let i = 0; i < 4; i++) M.slider(105 - i * 24, 0, 1, 3, 1.6 + 0.2 * (i % 2), i * 1.7);
  M.connect(end(0)).hammer(60, 0, 1.1, 3.4, 1.9).hammer(40, 0, 1.1, 3.4, 1.9, 1.6);
  const R = go('ledge', 5.8, 'wood', { railL: 1.2, railR: 0.6 }).connect(at(80, 34, 19, 26, 11, { R: 9, left: 3.6, right: 3, bank: -8, railL: 0, railR: 0 }, 0.3)).connect(at(170, 54, 38, -14, 11, { R: 9, left: 3.4, right: 3.4, bank: -12, railL: 0, railR: 0 }, 0.65));
  R.connect(end(8));
  return b.ribbon('meadow', { ...t.offset(F + 5, 0, D + 4, { slope: 13, shape: { ...flat(12, 13, 2), R: 60 } }), prog: base + len + 5 }, 'alt');
}
