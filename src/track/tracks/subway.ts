import { TrackBuilder } from '../builder.ts';
import type { Turtle } from '../builder.ts';
import { GUTTER, lap, section, sweep } from './parts.ts';
import { HALF, PIPE, interchange, skiJump, wide } from './lib/t3.ts';
import { withShortcuts } from './shortcuts.ts';

/** Ticket barriers: three narrow gates side by side, never all shut together. */
const barriers = (t: Turtle, back: number, half: number, speed: number) => { const w = half / 3; for (const k of [-1, 0, 1]) t.swing(back, w, speed, 2.1 * (k + 1), k * 2 * w); return t; };

export function subway() {
  const b = new TrackBuilder({ id: 'subway', name: 'Last Train Home', blurb: 'Red line, blue line, green line. All of them are delayed, none of them are sorry.', theme: 'neon', parTime: 131 });
  let t = b.start({ slope: 12 }, 420);
  // the ticket hall
  t.straight(40, { ...wide(8), slope: 8 }, 18); barriers(t, 10, 8, 1.5);
  // stairs
  for (let i = 0; i < 4; i++) t = t.gap(1.5, 1.3, 'stair' + i, { slope: 9, style: i % 2 ? 'main' : 'alt', shape: wide(6, { railL: 1.8, railR: 1.8 }) }).straight(11);
  t = section(t, 'tunnel', 'glass').straight(24, { ...PIPE, slope: 11 }, 22).turn(-70, 34, { slope: 10 }).straight(14).turn(-70, 34).pad(20, 10, -3, 3, 22, 27);
  // escalators: the left one goes down, the right one goes up
  t = section(t, 'moving').straight(20, { ...wide(7), slope: 9 }, 14).straight(50, { slope: 9 }).belt(56, 22, -6.8, -0.4, 30, 16).belt(56, 22, 0.4, 6.8, -4, 9).belt(28, 22, 0.4, 6.8, 30, 16).belt(28, 22, -6.8, -0.4, -4, 9).peg(57, 0, 0.35).peg(29, 0, 0.35);
  t = sweep(t, 'viaduct', 150, 44, 55, { slope: 8.5 }).pad(118, 12, 0, 2.6, 22, 25).mud(70, 12, -4, -0.3, 15);
  // the sewer: a half-pipe with things coming up through the drains
  t = section(t, 'sewer', 'metal').straight(14, { ...HALF, slope: 10 }).straight(74, { slope: 10 });
  for (let i = 0; i < 5; i++) t.piston(70 - i * 14, i % 2 ? 2.4 : -2.4, 1, 1.5, 2.4, i * 1.2);
  t = lap(t, 'depot', -1, 26, 58, { slope: 8.5, exit: 10, out: 56 });
  b.turtles.at(-3)!.pad(60, 8, -4, 0, 24, 26);
  b.turtles.at(-2)!.pad(118, 12, -3.5, 0, 24, 26).slider(76, 0, 0.8, 2.2, 2.4).belt(44, 14, 0, 3.8, 30, 15);
  // the buffers
  t = section(t, 'yard').straight(60, { ...wide(8), slope: 11 }, 10).bumper(46, -5).bumper(46, 5).slider(34, 0, 1, 5, 1.8).bumper(22, -3.6, 0.9).bumper(22, 3.6, 0.9).mud(14, 8, -3, 3, 12);
  t = sweep(t, 'signal', 105, 46, 55, { slope: 8.5 }).pad(80, 12, 0, 2.6, 22, 25);
  // THE INTERCHANGE: three lines that swap over, a station to change at, and three more
  t = section(t, 'station').straight(52, { ...wide(9), slope: 10, railL: 2, railR: 2 }, 14).hammer(40, 0, 0.9, 6, 1.6).piston(14, 0, 1.2, 1.2, 1.6, 1);
  const one = interchange(t, [{ name: 'red', style: 'glass', shape: PIPE }, { name: 'blue', style: 'alt', shape: { ...wide(3), railL: 0, railR: 0, R: 9 } }, { name: 'green', style: 'metal', shape: { ...GUTTER, railL: 0.6, railR: 0.6 } }], 'crossways', { len: 230, down: 38, swing: 26 });
  one.lanes[0].pad(110, 10, -3, 3, 22, 28); one.lanes[1].hammer(90, 0, 0.8, 3.4, 1.8); one.lanes[2].pad(120, 10, -2, 2, 22, 27);
  t = one.hub.straight(30, { slope: 8 }).slider(16, 0, 1, 6, 1.5);
  t = section(t, 'terminus', 'metal').straight(10, { R: 9, left: 6, right: 10, bank: -14, slope: 9 }).turn(-180, 40, { slope: 8 }, { blend: 0.15 }).straight(12, { ...wide(9), slope: 9 }).pad(100, 12, 2, 7, 24, 27).piston(60, 1, 1, 1.5, 2.2);
  t = section(t, 'change').straight(40, { ...wide(9), slope: 11 }).hammer(28, 0, 0.9, 6, 1.6).piston(13, 0, 1.2, 1.2, 1.6, 1);
  const two = interchange(t, [{ name: 'red2', style: 'metal', shape: { ...GUTTER, railL: 0.6, railR: 0.6 } }, { name: 'blue2', style: 'alt', shape: { ...wide(3), R: 14 } }, { name: 'green2', style: 'glass', shape: PIPE }], 'central', { len: 230, down: 38, swing: 28, over: 1 });
  two.lanes[0].pad(120, 10, -2, 2, 22, 27); two.lanes[1].piston(110, -1.4, 0.8, 1.4, 2.2).piston(90, 1.4, 0.8, 1.4, 2.2, 1.5).piston(70, -1.4, 0.8, 1.4, 2.2, 3); two.lanes[2].pad(110, 10, -3, 3, 22, 28);
  t = two.hub.straight(50, { slope: 8 }).turntable(24, 6.5, 0, 5);
  t = sweep(t, 'embankment', -95, 42, 54, { slope: 9 }).pad(60, 12, -2.6, 0, 24, 26);
  t = section(t, 'ramp').straight(26, { ...wide(6), slope: 13 }).straight(12, { slope: -8 }).belt(11, 10, -5.8, 5.8, 27, 30);
  t = skiJump(t, 'daylight', { v: 27, slow: 0.7, down: 9, half: 9, out: 8, run: 40 });
  t = section(t, 'spiral', 'glass').straight(16, { R: 4, left: 6, right: 6, railL: 1, railR: 1, slope: 10 }).turn(-420, 22, { ...PIPE, slope: 10 }, { blend: 0.06, ease: 20 }).pad(130, 10, -3, 3, 22, 26).pad(60, 10, -3, 3, 22, 26);
  t = section(t, 'last').straight(84, { ...wide(8), slope: 8 }, 16); barriers(t, 48, 8, 1.7); barriers(t, 20, 8, 1.9);
  t.pad(40, 8, -7, 7, 30, 26).pad(12, 9, -7, 7, 32, 30);
  t = section(t, 'end').straight(34, { ...wide(7), slope: 4 }).straight(40, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'depot', side: 1, s0: 22, s1: 40 }]);
}
