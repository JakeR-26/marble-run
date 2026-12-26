import { TrackBuilder } from '../builder.ts';
import { BOARD, esses, fork, lap, merge, section, sweep } from './parts.ts';
import { belts, forest, stairs, volley } from './lib/t4.ts';
import { withShortcuts } from './shortcuts.ts';

const PIPE = { R: 5, left: 7.2, right: 7.2, railL: 0, railR: 0, bank: 0 };

/** Because It's There: summit to base camp. Ledge, ice cave, glacier, ski jump, rope bridge, icefall, bob run home. */
export function everest() {
  const b = new TrackBuilder({ id: 'everest', name: "Because It's There", blurb: 'The highest mountain there is, by the quick way down. Bring a flask.', theme: 'snow', parTime: 176 });
  // the summit: a queue, as usual
  let t = b.start({ slope: 11 }, 640).straight(20, { ...BOARD, left: 7, right: 7, slope: 8 }).straight(44, { slope: 8 }); forest(t, 38, 14, 6.5, 7, 3, 5, 0.35, 1.5); t.swing(6, 7, 1.5);
  // the ledge: nothing on the left, and it is breezy
  t = sweep(t, 'cornice', 85, 44, 50, { slope: 9, style: 'alt' }).hammer(62, 0, 0.9, 3, 1.9);
  t = section(t, 'ledge', 'main').straight(14, { ...BOARD, left: 4.5, right: 4.5, railR: 1.4, slope: 9 }); esses(t, 32, 42, 68, 9, 24); t.wind(150, 20, 1.5).wind(84, 20, 1.5).pad(118, 7, -1.6, 1.6, 18, 25).peg(50, 0.4, 0.45, 1.6);
  // ice cave: the big tunnel, or the crack beside it
  t = section(t, 'mouth', 'alt').straight(26, { ...BOARD, slope: 8 }).windmill(12, 0, 2.6, 1.5);
  const [l, r] = fork(t, ['cave', 'crack'], 5, ['glass', 'metal']);
  l.turn(-46, 32, { R: 4, left: 12, right: 12, railL: 0, railR: 0, slope: 9 }).piston(30, -1.6, 0.9, 1.6, 2.1).piston(14, 1.6, 0.9, 1.6, 2.1, 2.5).straight(50, { slope: 10 }).hammer(34, 0, 1, 3, 2).hammer(14, 0, 1, 3, 2, 2).turn(92, 32).straight(50).pad(40, 8, -3, 3, 20, 27).turn(-46, 32);
  r.turn(50, 30, { R: 2.6, left: 4.6, right: 4.6, railL: 0, railR: 0, slope: 9 }).straight(36, { slope: 10 }).turn(-96, 30).straight(18).turn(40, 30).straight(12);
  t = merge(l, r, -1, 'cwm').straight(16);
  // the western cwm: a great bowl, twice round
  t = section(t, 'bowl', 'glass').straight(20, { R: 11, left: 9, right: 9, railL: 0.8, railR: 0.8, slope: 9 }).turn(560, 27, { left: 13, right: 7, slope: 8 }, { blend: 0.06 }).slider(236, -2, 1.2, 4, 1.7).pad(190, 9, -9, -4, 22, 30).pad(130, 8, -9, -4, 22, 28).mud(96, 9, -3, 2, 11).pad(60, 9, -9, -4, 22, 30).straight(24, { left: 8, right: 8 }).piston(14, -2, 1, 1.5, 2.2).piston(14, 2.5, 1, 1.5, 2.2, 3);
  // glacier: the ice moves, and not all of it your way
  t = section(t, 'glacier', 'main').straight(24, { ...BOARD, left: 9, right: 9, slope: 7 }).straight(90); belts(t, 84, 22, 9, 22, 3, true); belts(t, 48, 22, 9, 22, 3, false);
  t.slider(96, 0, 1.8, 5, 1.5).slider(54, 2, 1.8, 5, 1.7, 2).slider(16, 0, 2.2, 5, 1.4, 1);
  t = sweep(t, 'serac', -105, 48, 59, { slope: 8, style: 'alt' }).pad(110, 7, -4, 0, 18, 24).slider(62, -0.5, 1, 2.6, 1.6);
  t = section(t, 'inrun', 'main').straight(30, { ...BOARD, railL: 1.6, railR: 1.6, slope: 7 }).swing(10, 5, 1.2).mud(8, 8, -5, 5, 10, 22);
  // the ski jump. The hill starts right under the lip, so a slow marble just drops on to it
  t = section(t, 'inrun2', 'glass').straight(60, { R: 9, left: 5, right: 5, slope: 34 }, 30).straight(40, { slope: -9 }, 40).pad(56, 12, -4, 4, 24, 37);
  t = t.gap(3, 9, 'hill', { slope: 27, style: 'main', shape: { R: 90, left: 12, right: 12, railL: 2.4, railR: 2.4, bank: 0 } }).straight(110).straight(60, { R: 12, left: 9, right: 9, slope: 6 }, 60);
  t.bounce(20, 5, -8, -2, 8).bounce(20, 5, 2, 8, 8);
  t = section(t, 'col', 'alt').turn(-140, 48, { R: 9, left: 7, right: 10, slope: 7 }).hammer(70, 0, 0.9, 3.6, 1.9).straight(20, { ...BOARD, slope: 6 });
  // the rope bridge: it sags, it blows about, and some of the planks are missing now and then
  t = section(t, 'bridge', 'wood').straight(12, { ...BOARD, R: 30, left: 4, right: 4, slope: 9 }).straight(16, { railL: 0, railR: 0 }, 8).straight(40, { slope: 5 }).straight(40, { slope: 1 });
  t.trap(76, 9, -4, -1.3, 3, 0).trap(58, 9, 1.3, 4, 3, 0.5).trap(40, 9, -4, -1.3, 3, 0.2).trap(20, 9, 1.3, 4, 3, 0.7).wind(66, 16, -1.4).wind(34, 16, 1.4);
  t = section(t, 'landfall', 'alt').turn(-222, 24, { R: 7, left: 5, right: 7, railL: 1, railR: 0.6, slope: 9 }).pad(84, 7, 0, 5, 18, 24).piston(36, 2, 0.9, 1.4, 2.2);
  t = section(t, 'under', 'main').straight(96, { R: 20, left: 9, right: 9, railL: 1.4, railR: 1.4, slope: 9 }); t.pad(80, 48, -9, 9, 30, 15); forest(t, 28, 14, 7, 12, 3, 8, 0.4);
  // icefall: one block down, then the next
  t = stairs(t, 'icefall', 5, 13, 3, { slope: 4, style: 'glass' });
  for (const k of [2, 4]) b.turtles.find((x) => x.name === 'icefall' + k)!.peg(5, k - 3, 0.6, 1.6);
  t = sweep(t, 'traverse', 80, 42, 59, { slope: 8, style: 'alt' }).hammer(46, 0, 0.9, 3, 2).mud(76, 7, 0, 3, 14).pad(104, 7, -3, 3, 18, 24);
  // camp three keeps a mortar for the avalanches. It will do for marbles
  t = volley(section(t, 'camp3', 'main').straight(13.4, { ...BOARD, slope: 6 }), 'moraine', { fwd: 25, up: 15, down: 14, len: 44, slope: 12, half: 12 }).pad(31, 6, -8, -2, 20, 26).pad(31, 6, 2, 8, 20, 26);
  for (let i = 0; i < 2; i++) for (const k of [-1, 0, 1]) t.piston(20 - i * 9, k * 5.4 + (i % 2 ? 1.6 : -1.6), 1.1, 1.5, 2.2, i * 1.3 + k * 0.8);
  t = lap(section(t, 'camp2', 'main').straight(16, { ...BOARD, slope: 8 }), 'coil', 1, 25, 63, { slope: 8.5, exit: 9, out: 48, style: 'alt' }); t.turntable(24, 6, 0, 3); b.turtles.at(-3)!.pad(62, 7, -1, 3, 18, 24); b.turtles.at(-2)!.pad(124, 7, -3, 2, 18, 24).hammer(78, -1.5, 0.8, 2.2, 2.1).piston(36, -1.6, 0.8, 1.4, 2.2);
  // bob run home
  t = section(t, 'bob', 'glass').straight(24, { ...PIPE, slope: 16 }).pad(12, 8, -3, 3, 22, 32).turn(50, 42, { slope: 11 }).straight(20).piston(10, 0, 0.9, 1.4, 2.3).turn(-75, 42).pad(36, 7, 0, 5, 18, 28).straight(20, { slope: 15 }).pad(12, 8, -3, 3, 22, 34);
  t = section(t, 'bob2', 'main').turn(120, 46, { ...PIPE, slope: 11 }).pad(80, 8, -6, -1, 22, 34).straight(30, { slope: 14 }).hammer(16, 0, 1, 2.8, 2.1).mud(48, 7, -2, 3, 18);
  t = section(t, 'bob3', 'alt').turn(-75, 48, { slope: 13 }).pad(50, 8, 1, 6, 22, 36).straight(24, { slope: 15 }).turn(95, 44, { slope: 11 }).pad(60, 8, -6, -1, 22, 36).straight(26);
  t = t.gap(8, 4, 'basecamp', { slope: 14, style: 'main', shape: { ...BOARD, left: 7, right: 7, railL: 2, railR: 2 } }).straight(60, { slope: 7 }); belts(t, 40, 18, 7, 24, 4, true); t.swing(10, 7, 1.3);
  t = section(t, 'end').straight(44, { slope: 6 }).pad(9, 7, -7, -3, 24, 32).pad(9, 7, 3, 7, 24, 32).windmill(34, -2.6, 2.4, 1.6).windmill(34, 2.6, 2.4, -1.6, 0.8).hammer(16, 0, 1.1, 5, 1.9).straight(24, { slope: 0 }).straight(24, { slope: -5 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'bridge', side: -1, s0: 20, s1: 60 }]);
}
