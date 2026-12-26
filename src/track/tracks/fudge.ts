import type { Turtle } from '../builder.ts';
import { TrackBuilder } from '../builder.ts';
import { BOARD, GUTTER, cannonShot, fork, lap, merge, section, sweep } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';

const FLOOR = { R: 90, left: 9.5, right: 9.5, railL: 1.8, railR: 1.8, bank: 0, slope: 12 };
/** Two belts side by side going opposite ways, with a still strip down the middle. fast = the side that helps. The other one is short enough to charge across. */
const belts = (t: Turtle, back: number, len: number, fast: -1 | 1) => {
  t.belt(back, len, fast < 0 ? -9.5 : 1.2, fast < 0 ? -1.2 : 9.5, 28, 22);
  for (const d of [0, 18]) if (d + 10 <= len) t.belt(back - d, 10, fast < 0 ? 2.2 : -9.5, fast < 0 ? 9.5 : -2.2, -4, 8);
};

/** Long: raw sugar in at the top, a three-storey production line in the middle, wrapped and out of the loading bay at the bottom. */
export function fudge() {
  const b = new TrackBuilder({ id: 'fudge', name: 'Fudge Factory', blurb: 'Stirred, stamped, sliced and posted. Hair nets must be worn.', theme: 'candy', parTime: 137 });
  let t = b.start({ slope: 13, left: 6, right: 6 }, 400);
  // down the hopper, over the edge into the sugar
  t = section(t, 'hopper', 'metal').straight(40, { R: 6, left: 6, right: 6, railL: 0.6, railR: 0.6, slope: 28 }, 16).straight(14, { slope: 4 }, 14);
  t = t.gap(16, 6, 'sugar', { slope: 13, style: 'main', shape: { R: 20, left: 9, right: 9, railL: 2, railR: 2 } }).straight(48);
  t.bumper(16, -4, 1.2).bumper(16, 4, 1.2).bumper(7, 0.8, 1.2);
  t = lap(t, 'syrup', 1, 24, 54, { slope: 9, exit: 11, out: 44, lead: 10 });
  b.turtles.at(-3)!.pad(30, 8, -3.4, -0.4, 22, 28); b.turtles.at(-2)!.mud(88, 12, -4.5, 0.5, 11).pad(50, 8, -3, 1, 22, 27);
  // cocoa beans
  t = section(t, 'beans', 'wood').straight(56, { ...BOARD, left: 8, right: 8, slope: 17 });
  for (let i = 0; i < 4; i++) for (let k = -1; k <= 1; k++) t.peg(44 - i * 9, k * 5 + (i % 2 ? 2.4 : 0), 0.5, 1.2);
  // two ways through the boiler house: the glass pipe is longer and has a push in it, the ledge is short and bare
  t = section(t, 'valve').straight(28, { ...BOARD, slope: 17 }).bumper(8, 0, 0.9, 1.2);
  const [pipe, ledge] = fork(t, ['pipe', 'ledge'], 5, ['glass', 'alt']);
  pipe.straight(8, { R: 2.6, left: 5.4, right: 5.4, railL: 1, railR: 1 }).turn(-46, 28, { R: 2.4, left: 7.54, right: 7.54, railL: 0, railR: 0, slope: 10 }).straight(24).turn(92, 28).pad(20, 9, -2, 2, 26, 30).straight(24).turn(-46, 28);
  ledge.straight(40, { R: 12, railL: 0, railR: 0, left: 2.8, right: 2.8, slope: 9 }).wiggle(100, 14, {}, 2, 12).straight(12, { bank: 0 }).hammer(70, 0, 0.8, 2.6, 2);
  t = merge(ledge, pipe, 1, 'cooling', 5);
  // cooling fans
  t.straight(60, { left: 6.5, right: 6.5, railL: 0.35, railR: 0.35, slope: 10 }).wind(54, 24, 6).wind(26, 24, -6);
  t = sweep(t, 'bend', 100, 44, 56, { slope: 9 }).pad(76, 8, 0.5, 3, 22, 27).mud(38, 10, -0.5, 3, 13);
  t = cannonShot(section(t, 'press', 'metal').straight(30, { R: 5, left: 5, right: 5, railL: 1.2, railR: 1.2, bank: 0, slope: 9 }), 'intake', { fwd: 26, up: 15, down: 14, slope: 11, len: 40, half: 9.5 });
  // THE LINE, top floor: belts that run against each other, and the stamps coming down between them
  t = section(t, 'stamping', 'metal').straight(120, FLOOR, 12);
  belts(t, 112, 30, -1); belts(t, 76, 30, 1); belts(t, 40, 30, -1);
  for (const [d, o] of [[78, 0], [42, 1.6], [6, 3.2]]) for (let k = -1; k <= 1; k++) t.piston(d, k * 5.6 + (o === 1.6 ? 1.6 : -1), 0.8, 1.6, 2.4, o + k * 1.4);
  t = section(t, 'ubend', 'glass').turn(180, 24, { R: 7, left: 9, right: 6, railL: 0.6, railR: 0.4, slope: 9 }, { blend: 0.12 }).slider(44, 0, 0.7, 3, 1.6).pad(24, 8, -4, 0, 22, 28);
  // middle floor: vats of fudge with mixers going round in them
  t = section(t, 'mixing', 'wood').straight(124, FLOOR, 16);
  t.mud(108, 20, -7.5, 1, 9).windmill(98, -3.2, 3.6, 1.6).mud(74, 20, -1, 7.5, 9).windmill(64, 3.2, 3.6, -1.6).mud(40, 20, -7.5, 1, 9).windmill(30, -3.2, 3.6, 1.6);
  t.pad(108, 10, 3.5, 8, 24, 30).pad(66, 10, -8, -3.5, 24, 30).pad(32, 10, 3.5, 8, 24, 30);
  t = section(t, 'ubend2', 'glass').turn(-180, 24, { R: 7, left: 6, right: 9, railL: 0.4, railR: 0.6, slope: 9 }, { blend: 0.12 }).pad(56, 8, 0, 4, 22, 28).hammer(26, 0, 1, 3, 2);
  // bottom floor: sliced, sorted and inspected
  t = section(t, 'slicing', 'metal').straight(128, FLOOR, 16);
  belts(t, 112, 26, 1); t.swing(82, 9.5, 1.8).spinner(66, -4.7, 3.6, 2).spinner(66, 4.7, 3.6, -2); belts(t, 56, 26, -1); t.flipper(24, -9, 5.5, 14, 2).flipper(24, 9, 5.5, 166, -2).trap(27, 8, -3.4, 3.4, 3.2);
  // rejects go down the hole; what passes goes once round the wrapping machine and comes out underneath it
  t = section(t, 'wrapping', 'glass').straight(12, { R: 5, left: 6.5, right: 6.5, railL: 1.4, railR: 1.4 }).turn(180, 23, { R: 3, left: 9.42, right: 9.42, railL: 0, railR: 0, slope: 10 }, { blend: 0.06, ease: 10 }).straight(56).pad(40, 9, -3, 3, 24, 28).turn(180, 23, {}, { blend: 0.06 });
  t = section(t, 'chute', 'alt').straight(100, { R: 20, left: 10, right: 10, railL: 2, railR: 2, slope: 11 }, 8).pad(24, 9, -6, 0, 22, 30).mud(24, 9, 1, 8, 14);
  // boxes being shoved about
  t = section(t, 'boxes', 'wood').straight(60, { ...BOARD, left: 8, right: 8, slope: 16 });
  t.slider(48, -3, 1, 3, 1.5).slider(36, 3, 1.3, 3, 1.5, 1.6).slider(24, -3, 1.3, 3, 1.8, 0.8).slider(12, 3, 1.3, 3, 1.8, 2.4);
  // cold store: a long half-pipe that swings from side to side
  t = section(t, 'coldstore').wiggle(84, 38, { R: 5, left: 7.5, right: 7.5, railL: 0.3, railR: 0.3, slope: 10 }, 1).pad(40, 8, -4, -1, 22, 28).turn(180, 40).straight(12).pad(110, 8, -5, -2, 22, 28).hammer(60, 0, 1, 3.4, 1.9).hammer(24, 0, 1, 3.4, 1.9, 2);
  // round the ribbon machine, then two queues for the loading bay
  t = section(t, 'ribbon', 'metal').straight(34, { ...GUTTER, slope: 28, railL: 0.6, railR: 0.6 }, 16).straight(16, { slope: 0 }).pad(13, 10, -2, 2, 34, 31).loop(5.5, -9).straight(18, { R: 9, left: 6, right: 6, slope: 12, railL: 1.4, railR: 1.4 }, 6);
  t = section(t, 'queue').straight(30, { ...BOARD, slope: 16 }).bumper(8, 0.7, 0.7, 1.2);
  const [fast, slow] = fork(t, ['firstclass', 'secondclass'], 5, ['alt', 'wood']);
  fast.straight(72, { slope: 9 }).belt(70, 66, -2.5, 2.5, 33, 16).swing(34, 2.5, 1.7);
  slow.wiggle(58, 16, { R: 4, slope: 10 }).mud(26, 9, -2.5, 0.3, 14);
  t = merge(fast, slow, -1, 'bay').straight(30, { left: 7, right: 7, slope: 16 }).bounce(15, 7, -7, 0.5, 9);
  t = t.gap(9, 6, 'lorry', { slope: 11, style: 'metal', shape: { left: 9, right: 9, railL: 2, railR: 2 } }).straight(40).windmill(22, 0, 3.6, 1.5);
  t = section(t, 'end').straight(24, { ...BOARD, slope: 14 }).straight(38, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'syrup', side: -1, s0: 14, s1: 34 }]);
}
