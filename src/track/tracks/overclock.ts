import { TrackBuilder } from '../builder.ts';
import type { Turtle } from '../builder.ts';
import { cannonShot, lap, section, sweep } from './parts.ts';
import { HALF, PIPE, skiJump, wide } from './lib/t3.ts';
import { withShortcuts } from './shortcuts.ts';

/** One bar. Everything that moves on this track does it once a bar, or exactly twice towards the end. */
const BAR = 2.4, W = (2 * Math.PI) / BAR, UP = -Math.PI / 2;
/** Phase of something that should peak `beat` quarter-bars into each bar. */
const at = (beat: number) => UP + Math.PI - (beat * Math.PI) / 2;
/** A row of piston keys at `back`; `beats[i]` is when key i comes up, null leaves a hole. */
const keys = (t: Turtle, back: number, xs: number[], beats: (number | null)[], r = 1, h = 1.4, k = 1) => { xs.forEach((x, i) => { const q = beats[i % beats.length]; if (q !== null) t.piston(back, x, r, h, W * k, at(q)); }); return t; };

export function overclock() {
  const b = new TrackBuilder({ id: 'overclock', name: 'Overclocked', blurb: 'Everything here keeps perfect time. You are the only thing on the track that does not.', theme: 'neon', parTime: 82 });
  let t = b.start({ slope: 12 }, 330);
  // count-in: one, two, three, four, left to right
  t.straight(44, { ...wide(8), slope: 9 }, 16); keys(t, 26, [-6, -2, 2, 6], [0, 1, 2, 3], 1.2); keys(t, 10, [-6, -2, 2, 6], [3, 2, 1, 0], 1.2);
  t = sweep(t, 'fan', -110, 44, 55, { slope: 9 }).pad(70, 12, -2.6, 0, 22, 25);
  // the green wave: gates that open one after another at exactly rolling speed
  t = section(t, 'bus', 'metal').straight(96, { ...wide(6), slope: 9 }, 12);
  for (let i = 0; i < 4; i++) t.swing(80 - i * 22, 6, W, at((i * 4) / BAR));
  t.pad(90, 8, -5, 5, 24, 22).pad(68, 6, -5, 5, 24, 22).pad(46, 6, -5, 5, 24, 22).pad(24, 6, -5, 5, 24, 22);
  t = lap(t, 'heatsink', 1, 25, 58, { slope: 8.5, exit: 10, out: 54 });
  b.turtles.at(-3)!.pad(58, 8, 0, 4, 24, 26).mud(28, 10, 0, 2.8, 13);
  const under = b.turtles.at(-2)!; under.pad(112, 12, 0, 3.5, 24, 26); under.hammer(84, 0, 0.9, 3.2, W).hammer(62, 0, 0.9, 3.2, W, Math.PI).hammer(40, 0, 0.9, 3.2, W);
  // metronomes on a hopping floor
  t = section(t, 'woofer', 'alt').straight(60, { ...wide(8), slope: 10 }, 10).bounce(48, 5, -6, -1, 8).bounce(36, 5, 1, 6, 8).bounce(24, 5, -6, -1, 8).hammer(12, 0, 1.2, 6, W);
  t = section(t, 'jack').straight(16, { R: 4, left: 5.5, right: 5.5, railL: 1.4, railR: 1.4, slope: 10 });
  t = section(t, 'pipe', 'glass').straight(22, { ...PIPE, slope: 10 }, 20).turn(100, 30, { slope: 10 }).straight(16).pad(12, 10, -3, 3, 24, 28).turn(100, 30);
  // THE SEQUENCER: eight steps by five tracks. Pistons play the tune, trapdoors play the bass, the gaps move across the board with the bar
  t = section(t, 'sequencer', 'main').straight(14, { ...wide(9, { railL: 2, railR: 2 }), slope: 9 }, 14).swing(2, 9, W / 2, at(0)).straight(118, { slope: 10.5 });
  const xs = [-7.2, -3.6, 0, 3.6, 7.2], tune: (number | null)[][] = [[0, 1, 2, 3, 0], [null, 2, null, 0, null], [0, 1, 2, 3, 0], [null, 0, null, 2, null], [0, 3, 2, 1, 0], [null, 2, null, 0, null], [0, 3, 2, 1, 0], [null, 0, null, 2, null]];
  tune.forEach((row, i) => { const s = 112 - i * 14; if (i % 2) t.trap(s + 2, 4, -9, -5.4, BAR, 0.25 * i).trap(s + 2, 4, 5.4, 9, BAR, 0.25 * i + 0.5).pad(s + 1, 5, -1.6, 1.6, 26, 22); keys(t, s, xs, row, 1.05); });
  t = sweep(t, 'ribbon', 140, 44, 56, { slope: 8.5 }).pad(80, 12, 0, 2.6, 22, 25);
  // double time
  t = section(t, 'overdrive', 'metal').straight(14, { ...HALF, slope: 11 }).straight(70, { slope: 11 });
  for (let i = 0; i < 5; i++) t.piston(64 - i * 13, i % 2 ? 2.6 : -2.6, 1, 1.5, W * 2, at(i * 2));
  // the drop: hold it, hold it
  t = cannonShot(section(t, 'hold').straight(13, { ...wide(5), slope: 6 }), 'drop', { fwd: 26, up: 15, down: 16, slope: 14, len: 50, half: 9 });
  t.pad(33, 8, -7, -2.5, 26, 34).pad(33, 8, 2.5, 7, 26, 34).hammer(22, 0, 1.2, 6, W);
  t = section(t, 'outro').straight(56, { ...wide(8), slope: 10, railL: 2, railR: 2 }, 14); keys(t, 40, [-5.4, 0, 5.4], [0, 2, 0], 1.1, 1.4, 2); t.swing(20, 8, W * 2, at(0)).pad(16, 10, -7, 7, 32, 32);
  t = section(t, 'end').straight(30, { ...wide(7), slope: 5 }).straight(38, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'heatsink', side: -1, s0: 22, s1: 40 }]);
}
