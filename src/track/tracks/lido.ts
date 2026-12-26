import { TrackBuilder } from '../builder.ts';
import { BOARD, fork, merge, section, sweep } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';

const FLUME = { R: 4, left: 5.6, right: 5.6, railL: 0, railR: 0, bank: 0 };
const PIPE = { R: 3.3, left: 10.4, right: 10.4, railL: 0, railR: 0, bank: 0 };

/** Flume With A View: lazy river, wave machine, two flumes ringing through each other, and the plunge. */
export function lido() {
  const b = new TrackBuilder({ id: 'lido', name: 'Flume With A View', blurb: 'No running, no bombing, no petting. Nothing about marbles.', theme: 'beach', parTime: 97 });
  let t = b.start({ slope: 11 }, 330);
  // lazy river: the current is on one side, then the other
  t = section(t, 'river', 'alt').straight(20, { R: 24, left: 7, right: 7, railL: 1.6, railR: 1.6, slope: 8 }).turn(70, 60, { slope: 7 }).straight(20);
  t.belt(96, 26, -7, -1.5, 24).belt(56, 26, 1.5, 7, 24).slider(70, 2, 1.3, 3.4, 1.4).slider(30, -2, 1.3, 3.4, 1.6, 2).turntable(12, 5, 0, -3);
  // squiggle
  t = section(t, 'squiggle', 'main').straight(12, { ...FLUME, slope: 11 }).wiggle(84, 26, { slope: 10 }, 1.5, 6).straight(10).pad(60, 7, -2.5, 2.5, 18, 25);
  // wave machine: a row of paddles going up and down one after the other
  t = section(t, 'waves', 'metal').straight(18, { ...BOARD, left: 7, right: 7, railL: 1.8, railR: 1.8, slope: 9 }).bumps(48, 10, 3, { slope: 11 }).straight(10, { slope: 8 });
  for (let i = 0; i < 4; i++) for (const k of [-1, 0, 1]) t.piston(52 - i * 12, k * 4.4 + (i % 2 ? 1.3 : -1.3), 0.9, 1.4, 2.4, -i * 1.2);
  // the high board: thin, straight, open, and the next bit runs right underneath
  t = section(t, 'highboard', 'wood').straight(14, { ...BOARD, R: 26, left: 4, right: 4, slope: 9 }).straight(16, { railL: 0, railR: 0 }, 8).straight(64, { slope: 6 }); t.hammer(52, 0, 0.9, 3, 1.8).bounce(26, 4, -4, 0, 7);
  t = section(t, 'hairpin', 'main').turn(222, 24, { ...FLUME, R: 5, left: 7.2, right: 5, slope: 10 }).pad(50, 7, -5, 0, 18, 24);
  t = section(t, 'shallows', 'alt').straight(94, { R: 24, left: 9, right: 9, railL: 1.6, railR: 1.6, slope: 9 }); t.pad(80, 44, -9, 9, 30, 15).bumper(26, -4.6, 1).bumper(26, 4.6, 1).peg(14, 0, 0.6, 1.8);
  // the rings: an open flume and a closed one, looping round through one another
  const [l, r] = fork(section(t, 'steps', 'main').straight(26, { ...BOARD, slope: 7 }).swing(11, 5, 1.6), ['skyflume', 'tubeflume'], 5, ['glass', 'metal']);
  l.turn(-80, 18, { ...FLUME, slope: 4 }).turn(800, 27, { left: 6.6, slope: 9 }, { blend: 0.05 }).mud(290, 8, -6, -2, 18).hammer(200, -1, 0.8, 2.4, 2).pad(110, 7, -5, 0, 20, 26).turn(50, 26, { slope: 13 }).straight(24, { slope: 18 }).hammer(14, 0.6, 0.8, 1.8, 2.2).turn(-50, 36, { slope: 14 }).straight(36, { slope: 10 }).pad(30, 7, -2, 2, 16, 24).pad(8, 7, -2, 2, 18, 25);
  r.turn(80, 18, { ...PIPE, slope: 32 }).turn(-800, 27, { slope: 9 }, { blend: 0.05 }).pad(300, 9, -5, 5, 24, 33).piston(200, -2, 0.7, 1.2, 2.2).pad(110, 9, -5, 5, 24, 31).turn(-50, 38, { slope: 6 }).straight(16).mud(34, 12, -9, 9, 17, 16).pad(6, 6, -3, 3, 20, 25);
  t = merge(l, r, -1, 'paddling').straight(20, { left: 8, right: 8, railL: 1.8, railR: 1.8 }).straight(36, { slope: 8 });
  t.spinner(40, -3, 2.6, 1.7).pad(40, 7, 3, 7, 20, 26).pad(18, 7, -7, -3, 20, 26);
  t = sweep(t, 'terrace', 120, 44, 56, { slope: 9, style: 'alt' }).belt(128, 9, -4, 0, 24).pad(24, 7, 0, 3, 18, 24).slider(50, 0, 0.9, 2.6, 1.8);
  // the plunge
  t = section(t, 'queue', 'wood').straight(30, { ...BOARD, left: 6, right: 6, railL: 1.8, railR: 1.8, slope: 7 }).swing(8, 6, 1.2);
  t = section(t, 'plunge', 'glass').straight(26, { R: 14, left: 7, right: 7, slope: 30 }, 26).straight(60, { slope: 46 }, 34).straight(44, { slope: 2 }, 44);
  t = t.gap(16, 5, 'pool', { slope: 10, style: 'main', shape: { ...BOARD, left: 9, right: 9, railL: 2.4, railR: 2.4 } }).straight(56, { slope: 6 });
  t.mud(34, 14, -9, -2, 13).pad(34, 8, 3, 7, 22, 34).windmill(12, -4.4, 3, 1.6).windmill(12, 4.4, 3, -1.6, 0.8);
  t = section(t, 'end').straight(30, { left: 7, right: 7, slope: 5 }).bounce(24, 3, -3, 3, 8).straight(20, { slope: 0 }).pad(19, 6, -7, -3, 24, 32).pad(19, 6, 3, 7, 24, 32).straight(34, { slope: -5 });
  return withShortcuts(b.finish(t, 48), [{ ribbon: 'highboard', side: 1, s0: 26, s1: 60 }]);
}
