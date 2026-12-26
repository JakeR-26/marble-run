import type { Turtle } from '../builder.ts';
import { TrackBuilder } from '../builder.ts';
import { esses, fork, lap, merge, section, sweep } from './parts.ts';
import { flat, pipe, trough, vortex } from './lib/t2.ts';
import { withShortcuts } from './shortcuts.ts';

const LIP = { bank: 62, ledge: 42, eddy: 56, holding: 56 };

/** Winds that push one way and then the other, and three glides from island to island, each longer than the last. */
export function jetstream() {
  const b = new TrackBuilder({ id: 'jetstream', name: 'Jet Stream', blurb: 'Light turbulence expected. Please return your marble to the upright position.', theme: 'sky', parTime: 100 });
  let t = b.start({ slope: 11, left: 6, right: 6 }, 520);
  // first hop
  t = section(t, 'taxiway').straight(30, flat(6, 13)).pad(16, 9, -4, 4, 24, 27).straight(12, { slope: -5 });
  t = t.gap(20, 5, 'hop', { slope: 12, shape: flat(9, 12, 1.6) }).straight(44);
  t = gusts(section(t, 'crosswind', 'alt').straight(124, flat(7, 8, 0)), 112, 4, 9);
  t = sweep(t, 'bank', 120, 42, LIP.bank, { slope: 9 }).mud(118, 9, -5, 0, 18, 12).pad(50, 8, -1, 3, 14, 22);
  t = section(t, 'windsock').wiggle(96, 30, trough(7, 7.5, 9), 1.5).peg(70, 0, 0.45, 1.4).peg(40, 0, 0.45, 1.4); t.wind(84, 20, 6).wind(54, 20, -6).wind(24, 18, 6);
  // second glide
  t = runway(t, 'dive', 46, 27, 32, -8);
  t = t.gap(36, 21, 'island', { slope: 14, shape: flat(11, 14, 2) }).straight(76, { slope: 9 });
  t.turntable(38, 5.5, -4, 6).turntable(24, 5.5, 4, -6).windmill(6, 0, 4.4, 1.5);
  t = lap(t, 'eddy', 1, 24, LIP.eddy, { round: 262, slope: 9, exit: 10, out: 36 });
  const u = b.turtles.at(-2)!; u.wind(116, 16, -5).piston(80, -3, 0.9, 1.1, 2).pad(56, 9, -6, -2, 20, 27).wind(36, 22, 6);
  // tailwind through the tube, or a skinny ledge with a gust across it
  const [l, r] = fork(t, ['ledge', 'tunnel'], 5, ['wood', 'glass']);
  esses(l, -32, 38, LIP.ledge, 10); l.wind(84, 14, 5).wind(56, 14, -5);
  r.turn(46, 26, { ...pipe(2.6), slope: 9 }).straight(20).pad(16, 10, -3, 3, 24, 30).turn(-92, 26).straight(20).turn(46, 26);
  t = merge(l, r, -1, 'departures').straight(16, { slope: 10 });
  t = vortex(t, 'cyclone', 470, 30, 18, { R: 13, left: 8, right: 5, railL: 1.4, railR: 1, bank: 18, slope: 6.5 }, 'glass');
  t.pad(185, 8, -5, -1, 14, 23).bounce(140, 6, -8, -2, 5).hammer(100, -2, 1.1, 3.8, 1.8).wind(66, 24, 8).pad(24, 8, -5, -1, 14, 23);
  // the long glide
  t = section(t, 'gateHouse').straight(26, flat(6, 8)).swing(6, 6, 1.4);
  t = runway(t, 'plunge', 84, 34, 40, -14);
  t = t.gap(64, 54, 'longGlide', { slope: 17, shape: { ...flat(14, 17, 2.4), R: 60 }, style: 'alt' }).straight(96, { slope: 8 }).turntable(44, 6, -6, 6).turntable(24, 6, 5, -6);
  t = gusts(section(t, 'turbulence').straight(110, flat(7, 8, 0.4)), 100, 4, 8);
  t.bounce(64, 5, -7, 7, 7).hammer(18, 0, 1.2, 5, 1.8);
  t = sweep(t, 'holding', 110, 38, LIP.holding, { slope: 9 }).pad(62, 8, -1, 3, 12, 21);
  t = section(t, 'approach').straight(66, flat(7.5, 11)).pad(58, 8, -6, -2, 18, 26).pad(58, 8, 2, 6, 18, 26).swing(30, 3.8, 1.6, 0, -3.8).swing(30, 3.8, 1.6, 3.1, 3.8).wind(24, 16, 5);
  t = section(t, 'end').straight(36, flat(7, 8)).straight(40, { slope: 0 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'eddy', side: -1, s0: 17, s1: 30 }]);
}

/** `n` winds in a row over the last `from` metres, each blowing against the one before. */
function gusts(t: Turtle, from: number, n: number, push: number): Turtle {
  const step = from / n; for (let i = 0; i < n; i++) t.wind(from - i * step, step - 5, i % 2 ? -push : push); return t;
}
/** Steep run down to a kicker. Boost pads bring everybody to about the same speed, so that everybody reaches the other side. */
function runway(t: Turtle, name: string, len: number, slope: number, speed: number, kick: number): Turtle {
  return section(t, name, 'metal').straight(len, { ...trough(12, 6, slope), railL: 1.2, railR: 1.2 }, 16).straight(26, { slope: 0 }).pad(26, 24, -6, 6, 40, speed).straight(14, { slope: kick });
}
