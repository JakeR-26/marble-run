import { TrackBuilder } from '../builder.ts';
import type { Turtle } from '../builder.ts';
import { BOARD, fork, lap, merge, section } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';

const PIPE = { R: 5, left: 7, right: 7, railL: 0, railR: 0, bank: 0 };
/** An ice bend: the outer wall goes up to `lip` degrees and no further, the inner one is low so you can see round. */
const bend = (t: Turtle, deg: number, radius: number, lip: number, slope: number, R = 5) => {
  const out = (lip * R * Math.PI) / 180, side = deg > 0;
  return t.turn(deg, radius, { R, left: side ? out : 5.5, right: side ? 5.5 : out, railL: 0, railR: 0, slope }, { blend: 0.28 });
};

/** Bobsleigh: an ice channel that never stops getting faster. The bends are named after what people said in them. */
export function bobsleigh() {
  const b = new TrackBuilder({ id: 'bobsleigh', name: 'Bobsleigh', blurb: 'A proper ice channel, each bend quicker than the last. You are the sleigh.', theme: 'snow', parTime: 104 });
  // the push: a run at it, with the pace set by which strip you find
  let t = b.start({ slope: 10 }, 360).straight(30, { ...BOARD, slope: 7 }).pad(24, 8, -5, -2, 20, 27).pad(14, 8, 2, 5, 20, 27).straight(22, { ...PIPE, slope: 12 });
  t = bend(section(t, 'eins', 'glass'), 100, 38, 84, 10); t.straight(26, PIPE).hammer(12, 0, 0.9, 3.2, 2);
  t = section(t, 'labyrinth', 'alt'); bend(bend(t, -45, 30, 82, 10), 90, 30, 82, 10).pad(100, 7, -3, 3, 18, 25).straight(10).piston(5, 0, 0.8, 1.3, 2.2); bend(bend(t, -90, 30, 82, 10), 45, 30, 82, 10).straight(18, PIPE).pad(64, 7, -3, 3, 20, 26);
  t = section(t, 'timing', 'main').straight(26, { ...BOARD, slope: 9 }).swing(6, 5, 1.5).straight(12);
  const [l, r] = fork(t, ['tunnel', 'gallery'], 5, ['glass', 'alt']);
  l.turn(-44, 30, { R: 2.6, left: 8.2, right: 8.2, railL: 0, railR: 0, slope: 11 }).straight(40).pad(30, 8, -3, 3, 22, 30).turn(88, 30).straight(40).turn(-44, 30);
  r.turn(50, 30, { ...PIPE, slope: 10 }).straight(24).piston(12, 0, 1, 1.4, 2.2).turn(-96, 30).straight(8).turn(40, 30).straight(10, { bank: 0 });
  t = merge(l, r, -1, 'reunion').straight(14); t = t.gap(5, 5, 'icefall', { slope: 18, style: 'glass', shape: { ...PIPE, R: 9, left: 9, right: 9, railL: 1.6, railR: 1.6 } }).straight(30, { ...PIPE, slope: 12 });
  t = bend(section(t, 'omega', 'main'), -200, 38, 70, 10); t.pad(172, 8, -5, 0, 20, 27).slider(100, 1.5, 0.9, 2.6, 1.8).pad(50, 7, -4, 1, 20, 27).straight(30, { ...PIPE, slope: 13 }).slider(14, 0, 1, 2.6, 2);
  // the kreisel: a whole lap and more, back out underneath itself
  t = lap(t, 'kreisel', 1, 27, 66, { slope: 9, exit: 10, out: 48, lead: 14, style: 'glass' });
  b.turtles.at(-2)!.pad(134, 7, -3, 3, 20, 25).hammer(82, 1.5, 0.8, 2.4, 2.1).piston(30, 1, 0.8, 1.3, 2.2);
  t.bounce(30, 5, -8, 0, 8).pad(20, 8, 0, 6, 22, 30);
  // the fast half: nothing but ice, and steeper all the way down
  t = section(t, 'schuss', 'alt').straight(20, { ...PIPE, slope: 18 }).straight(50, { slope: 20 }).pad(30, 10, -3, 3, 24, 38);
  t = bend(section(t, 'wall', 'main'), -150, 52, 78, 11, 6); t.pad(110, 8, -1, 4, 22, 38); t.straight(24, { ...PIPE, slope: 6 }).pad(18, 8, -3, 3, 20, 38);
  t = t.gap(13, 5, 'leap', { slope: 17, style: 'alt', shape: { ...PIPE, R: 9, left: 10, right: 10, railL: 2, railR: 2 } }).straight(36, { slope: 14 });
  t = bend(section(t, 'widow', 'glass'), 170, 46, 80, 12, 6); t.pad(150, 8, -8, -3, 24, 38).piston(70, -4, 1, 1.4, 2.4).straight(24, { ...PIPE, R: 6 });
  t = section(t, 'regulation', 'metal').straight(26, { ...PIPE, R: 4, left: 5, right: 5, slope: 0 }).pad(16, 10, -4, 4, 30, 36).loop(6, 6).straight(20, { slope: 8 });
  t = section(t, 'finish', 'main').straight(24, { ...BOARD, left: 6, right: 6, slope: 6 }).straight(50, { slope: 6 }); t.windmill(40, 0, 2.8, 1.8).swing(10, 6, 1.4);
  t = section(t, 'end').straight(26, { slope: 5 }).pad(18, 6, -6, -3, 24, 30).mud(18, 8, 1, 6, 9).straight(20, { slope: 0 }).straight(30, { slope: -5 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'kreisel', side: -1, s0: 18, s1: 36 }]);
}
