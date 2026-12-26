import { TrackBuilder } from '../builder.ts';
import { lap, section, sweep } from './parts.ts';
import { flat, pipe } from './lib/t6.ts';
import { withShortcuts } from './shortcuts.ts';

/** Trampolines and turntables. The big thing is the harlequin court: a chequerboard of trampolines, turntables and trapdoors. */
export function jester() {
  const b = new TrackBuilder({ id: 'jester', name: "Jester's Privilege", blurb: 'The floor was designed by someone who finds other people falling over funny.', theme: 'castle', parTime: 51 });
  // the welcome mat: small trampolines, then a big one that throws everybody over the moat
  let t = b.start(flat(6.5, 13), 160).straight(34, flat(7, 13));
  t.bounce(28, 5, -7, -2.4, 7).bounce(20, 5, -2.3, 2.3, 9).bounce(12, 5, 2.4, 7, 7);
  t.straight(18, flat(6, 5, 1.8)).bounce(4, 4, -6, 6, 11);
  t = t.gap(13, 4, 'moat', { slope: 12, shape: flat(8, 12, 2) }).straight(30);
  // teacups: three turntables, each going the other way
  t = section(t, 'teacups').straight(62, flat(9, 8, 2));
  t.turntable(50, 7, -2, 6).turntable(33, 7, 3, -6).turntable(15, 7, -2, 6).bumper(41, 6).bumper(24, -6);
  t = sweep(t, 'motley', -130, 33, 58, { slope: 8, tail: 10, rail: 0.22 }).bounce(98, 4, -2.5, 1.5, 6).turntable(8, 4, 0, 5);
  // a loop, and straight after it the floor runs backwards on one side
  t = section(t, 'cartwheel').straight(26, pipe(3.4, 5, 16)).pad(10, 9, -3, 3, 26, 28).straight(12, { slope: 0 }).loop(5, 7).straight(14, { slope: 8 });
  t = section(t, 'backwards').straight(44, flat(7, 8)).belt(32, 18, -7, -1, -4, 8).belt(32, 24, 1, 7, 22, 16).bumper(4, 0, 1);
  // the cap: a whole turn over itself. Go over the side at the very top and the bottom of it catches you
  t = lap(t, 'cap', 1, 23, 53, { slope: 9, exit: 9, out: 46, lead: 10 });
  b.turtles.at(-3)!.bounce(12, 4, 0, 2.6, 5);
  b.turtles.at(-2)!.bounce(84, 5, -3, 3, 8).hammer(50, 0, 1.2, 3.4, 2).bounce(24, 5, -3, 3, 8);
  t.turntable(34, 6.5, -3, 7).bounce(20, 5, -8, -1, 8).bounce(13, 5, 1, 8, 9);
  // the harlequin court
  t = section(t, 'court').straight(16, flat(13, 10, 2.6)).straight(108);
  for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) {
    if ((i + k) % 2) continue;
    const x = -9.6 + k * 6.4, back = 106 - i * 9.4, what = (i * 3 + k) % 5;
    if (what === 1 || what === 4) t.turntable(back - 4, 4, x, i % 2 ? 6 : -6); else if (what === 2 && i > 2 && i < 9) t.trap(back, 6.4, x - 2.6, x + 2.6, 3, i * 0.19); else t.bounce(back, 6.4, x - 3, x + 3, 6 + ((i * 5 + k * 3) % 5));
  }
  for (const [back, x] of [[93, 0.6], [65, -7], [65, 7], [37, -0.6], [18, 6]] as const) t.bumper(back, x, 1.2);
  t.straight(18, flat(7, 7, 2.2)).swing(4, 7, 1.7);
  t = section(t, 'last-laugh').straight(46, flat(7, 15), 12).bounce(4, 4, -7, 7, 11);
  t = t.gap(11, 7, 'bow', { slope: 11, shape: flat(9, 11, 2) }).straight(34).bounce(7, 5, 1, 8, 8).turntable(4, 5, -4, -5).straight(30, flat(8, 9)).bumper(20, 3, 1.1).bumper(8, -3, 1.1).straight(40, flat(7, -1));
  return withShortcuts(b.finish(t, 46), [{ ribbon: 'cap', side: -1, s0: 5, s1: 41 }]);
}
