import type { Pose, Shape } from '../builder.ts';
import { TrackBuilder } from '../builder.ts';
import { withShortcuts } from './shortcuts.ts';
import { cannonShot, section } from './parts.ts';
import { belts, crossing, discs, hops, mills, piano, stairs } from './lib/originals.ts';

/**
 * Bouncy and crowded: plinko, bumpers, hammers, a wide board with its middle missing, a row of sprung marshmallows.
 * Shortcuts: through the hole between 'crust-left' and 'crust-right' (lands on 'caramel'),
 * and over the outer lip of the small swirl (lands on the big swirl around it).
 */
export function candy() {
  const b = new TrackBuilder({ id: 'candy', name: 'Sugar Rush', blurb: 'Gumdrops that punch back and a wafer with the middle eaten out.', theme: 'candy', parTime: 125 });
  const BOARD: Partial<Shape> = { R: 40, left: 7, right: 7, railL: 1.2, railR: 1.2, bank: 0 };
  const GUTTER: Partial<Shape> = { R: 4.5, left: 4.4, right: 4.4, railL: 0, railR: 0, bank: 0 };

  // sprinkles: plinko straight out of the gate
  let t = b.start({ slope: 14 }, 320, 'main').straight(16, { left: 8, right: 8, slope: 18 }).straight(32);
  for (let i = 0; i < 4; i++) for (let k = -2; k <= 2; k++) t.peg(28 - i * 7, k * 3.2 + (i % 2 ? 1.6 : 0), 0.45, 1.5);
  t.straight(22, { ...GUTTER, railL: 0.4, railR: 0, slope: 9 });
  t = t.gap(0, 0, 'first-bend', { style: 'glass' }).turn(-180, 25, { bank: -15, left: 4.2, right: 4, slope: 6 }, { ease: 16 }).piston(76, -0.8, 0.8, 1.1, 1.7).pad(44, 9, -2.4, 0.4, 14, 20);

  // gumdrops: bumpers on a wide board
  t = t.gap(0, 0, 'gumdrops', { style: 'main' }).straight(16, { ...BOARD, R: 90, left: 8, right: 8, slope: 14 }).straight(42);
  for (const [back, x] of [[40, 0.7], [33, -4.5], [33, 4.5], [23, -0.7], [13, 4]] as const) t.bumper(back, x);
  // the wafer: left and right crusts, nothing in between but air and the caramel 20 m down
  t.straight(16, { left: 8.4, right: 8.4, slope: 7 }).bumper(4, 0.6, 1.3, 1.2);
  const crust = (name: string, side: number) => b.ribbon(name, t.offset(0.05, side * 5.35, 0.08, { shape: { ...BOARD, left: 2.95, right: 2.95, railL: side < 0 ? 1.2 : 0, railR: side < 0 ? 0 : 1.2 } }), 'wood').straight(40, { bank: side * -1 }, 8);
  const hole = t.offset(40.1, 0, 40.1 * Math.tan((7 * Math.PI) / 180) + 0.45);
  crust('crust-left', -1); crust('crust-right', 1);
  t = b.ribbon('wafer-end', { ...hole, shape: { ...hole.shape, ...BOARD, left: 8.4, right: 8.4 } }, 'main');
  t.straight(12, { ...GUTTER, slope: 10 });
  t = t.gap(0, 0, 'oval', { style: 'glass' }).turn(-180, 16, { bank: -24, left: 4, right: 4 }, { ease: 14 }).straight(58, { bank: -10, slope: 10 }).pad(84, 8, -1.6, 1, 12, 18).slider(34, 0, 0.8, 2, 1.7).mud(14, 9, 0.6, 4, 13, 10).turn(-180, 16, { bank: -25, right: 4.3, slope: 6 }, { ease: 14 });

  // caramel: catches whoever went through the hole, then drops into the hammers
  t = t.gap(0, 0, 'caramel', { style: 'main' }).straight(46, { ...BOARD, left: 7, right: 7, slope: 6 }, 10).mud(24, 12, -6.8, -0.5, 9, 12).mud(9, 7, 1, 6.8, 9, 12);
  t = mills(t, 'whisks', { n: 3, slope: 9, style: 'wood' }).straight(8, { left: 5, right: 5 }).swing(3, 5, 1.3);
  t.straight(30, { ...GUTTER, slope: 20 });
  t = t.gap(0, 0, 'elbow', { style: 'glass' }).turn(-90, 30, { bank: -20, slope: 6 }, { ease: 14 }).straight(40, { ...BOARD, slope: 7 }, 16);
  t.hammer(18, 0, 1.3, 4.6, 1.5).hammer(8, 0, 1.3, 4.6, 1.5, 1.6);
  t.straight(16, { left: 5, right: 5, slope: 4 }).pad(14, 13, -5, 5, 26, 26);
  t = t.gap(5, 4, 'soft-landing', { slope: 9, shape: { left: 6.5, right: 6.5 } }).straight(26, { slope: 8 });
  t = piano(t, 'popping', { rows: 3, keys: 4, r: 0.8, h: 1.2, speed: 3, slope: 12, half: 7, style: 'wood' }).straight(16, { ...GUTTER, slope: 7 });

  // liquorice swirl: a small loop, then a big one around and under it
  t = t.gap(0, 0, 'small-swirl', { style: 'glass' }).turn(360, 17, { bank: 22, left: 3.4, right: 4, slope: 6.5 }, { blend: 0.12, ease: 18 }).piston(72, 0.8, 0.8, 1.1, 1.7).pad(24, 8, -3, 0, 18, 23);
  t = t.gap(0, 0, 'big-swirl', { style: 'glass' }).turn(360, 25, { bank: 24, left: 6.2, right: 5, slope: 6 }, { blend: 0.1, ease: 16 });
  for (const [back, x] of [[140, 1.5], [96, 2.5], [52, 1]] as const) t.piston(back, x, 0.9, 1.2, 1.8, back);
  t.pad(78, 9, 0.5, 3.5, 20, 25).mud(16, 9, -4, 0, 13, 10).straight(19.5, { ...GUTTER, slope: 8 });
  // marshmallows: five of them, all sprung
  t = hops(t, ['mallow1', 'mallow2', 'mallow3', 'mallow4', 'mallow5'], { half: 7, up: 10, across: 10, down: 3, len: 25, slope: 8, style: 'main' }).straight(14, { ...GUTTER, slope: 8 });
  t = t.gap(0, 0, 'long-bend', { style: 'glass' }).turn(-180, 27, { bank: -17, left: 4, right: 4.6, slope: 7.5 }, { ease: 16 }).pad(50, 9, -2, 1, 16, 22);
  t = stairs(t, 'biscuit', 5, { style: 'wood', half: 5.5, down: 2.4, tread: 12 }).straight(16, { ...GUTTER, slope: 10 }).straight(24, { ...BOARD, left: 6.6, right: 6.6, slope: 7 });

  // the drinking straw: down, round and out
  t = section(t, 'straw', 'glass').straight(34, { R: 2.2, left: 7, right: 7, railL: 0, railR: 0, slope: 20 }, 16).straight(16, { slope: 0 }).pad(14, 12, -4, 4, 30, 27);
  t = section(t, 'curl', 'glass').loop(5.5, 5.4).pad(30, 14, -4, 4, 34, 24);
  t = section(t, 'sip', 'main').straight(14, { R: 3, left: 4, right: 4, slope: 8 }, 10).straight(24, { ...BOARD, left: 6.6, right: 6.6, slope: 7 });

  // fork: bumper alley on the left, open boosted lace on the right
  const end = t.offset(90, 0, 13, { slope: 6, progAdd: 94 });
  const at = (f: number, x: number, d: number, s: Partial<Shape>, prog = t.prog + f * 1.04): Pose => { const p = t.offset(f, x, d, { slope: 6 }); return { ...p, prog, shape: { ...p.shape, ...GUTTER, left: 3.2, right: 3.2, ...s } }; };
  const half: Partial<Shape> = { ...BOARD, left: 3.3, right: 3.3 };
  const L = b.ribbon('gum-alley', t.offset(0.05, -3.3, 0.1, { shape: half }), 'alt');
  L.connect(at(45, -13, 6.4, { ...BOARD, left: 5.5, right: 5.5 })).bumper(14, -3.6, 0.8).bumper(4, 3.6, 0.8).connect(at(90, -3.4, 12.9, half, end.prog));
  const Rr = b.ribbon('lace', t.offset(0.05, 3.3, 0.1, { shape: half }), 'metal');
  Rr.connect(at(45, 9, 7.4, { left: 3.9, right: 3.9, R: 7 })).pad(28, 8, -2, 2).connect(at(90, 3.4, 12.9, half, end.prog));
  t = b.ribbon('merge', { ...end, shape: { ...end.shape, ...BOARD, left: 7.2, right: 7.2 } }, 'main');
  t.straight(30, { slope: 12 }).spinner(12, -1.5, 3.3, -1.3).straight(16, { ...GUTTER, slope: 9 });

  t.straight(6);
  // a well shaken bottle of pop, then sherbet whirls
  t = cannonShot(t, 'fizz', { fwd: 24, up: 15, down: 12, len: 34 });
  t = discs(t, 'whirls', { n: 3, slope: 8, spin: 3, style: 'main' }).straight(12, { ...GUTTER, slope: 9 });
  t = t.gap(0, 0, 'last-bend', { style: 'glass' }).turn(-180, 24, { bank: -18, left: 4, right: 4.8, slope: 7 }, { ease: 16 }).pad(40, 8, -2.4, 0.2, 14, 21);
  // the sweet counter: pick a belt, then get past the gobstoppers
  t = belts(t, 'counter', { half: 6, swaps: 1, each: 16, slope: 8, style: 'metal' });
  t = crossing(t, 'gobstoppers', { half: 6.5, n: 3, step: 11, r: 1.05, slope: 11, style: 'main' }).straight(16, { ...BOARD, slope: 8 }).swing(11, 7, 1.7).pad(8, 7, -4, 4);
  t.straight(30, { slope: 2 }).straight(36, { slope: 0 });
  for (let k = -3; k <= 3; k++) t.peg(1, k * 1.6, 0.4, 1.6); // the fence that stops everybody
  return withShortcuts(b.finish(t, 48), [{ ribbon: 'crust-left', side: 1, s0: 1, s1: 39 }, { ribbon: 'crust-right', side: -1, s0: 1, s1: 39 }, { ribbon: 'small-swirl', side: -1, s0: 4, s1: 18 }]);
}
