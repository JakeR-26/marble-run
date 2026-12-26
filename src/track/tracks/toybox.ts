import type { Pose, Shape } from '../builder.ts';
import { TrackBuilder } from '../builder.ts';
import { withShortcuts } from './shortcuts.ts';
import { cannonShot } from './parts.ts';
import { belts, bend, bowl, discs, piano, pinball, trapBridge } from './lib/originals.ts';

/**
 * The first track: a wooden toy run in a playroom. Heads north, corkscrews, comes back south through a fork and a jump,
 * then coils under the start, gets fired out of a toy cannon and goes down the plughole of the bath. Shortcuts: straight over the outer lip as the corkscrew begins (lands on 'blocks'),
 * and off the open right side of the 'shelf' (lands on 'ruler').
 */
export function toybox() {
  const b = new TrackBuilder({ id: 'toybox', name: 'Toybox Tumble', blurb: 'Down the bookshelf, round the corkscrew, and mind the ruler.', theme: 'toybox', parTime: 144 });
  const BOARD: Partial<Shape> = { R: 40, left: 6, right: 6, railL: 1.2, railR: 1.2, bank: 0 };
  const GUTTER: Partial<Shape> = { R: 4, left: 4, right: 4, railL: 0, railR: 0, bank: 0 };

  // out of the box, squeeze into a gutter
  let t = b.start({ slope: 13 }, 330, 'wood').straight(34, { slope: 14 }).slider(20, -2, 0.9, 1.6, 1.5).slider(20, 2, 0.9, 1.6, 1.5, 0).slider(7, 0, 0.9, 2.6, -1.8).straight(20, { ...GUTTER, railL: 0.5, railR: 0.5, slope: 8 });
  t.wiggle(56, 20, { slope: 8, railL: 0, railR: 0, left: 5.3, right: 5.3 }, 1, 12).mud(22, 9, -1.4, 2.4, 13, 12).straight(14, { slope: 13 }).straight(14, { slope: 11, left: 4, right: 4 }).pad(13, 7, 0.4, 3, 10, 20);

  // corkscrew: a full right-hand turn over its own exit. The left lip is low at first, that is the way over
  t = t.gap(0, 0, 'corkscrew', { style: 'main' });
  t.turn(50, 22, { bank: 9, slope: 6.5, left: 4.2, right: 3.9 }, { blend: 0.08, ease: 30 }).turn(321, 22, { bank: 20, railL: 0.9 }, { blend: 0.08, ease: 5 }).pad(92, 9, -3.4, -0.4, 22, 25).piston(120, 1, 0.8, 1.1, 1.8, 2).piston(30, 0.6, 0.8, 1.2, 1.8);

  // building blocks: wide peg board, also the landing for the corkscrew drop
  t = t.gap(0, 0, 'blocks', { style: 'wood' }).straight(30, { ...BOARD, left: 11, right: 7, slope: 8 }, 8).straight(14, { left: 7 }).straight(28, { slope: 13, left: 7, right: 7 });
  for (let i = 0; i < 3; i++) for (let k = -2; k <= 2; k++) t.peg(22 - i * 7, k * 3 + (i % 2 ? -0.9 : 0.6));
  t.straight(18, { R: 6, left: 4.4, right: 4.4, railL: 0, railR: 0.4 });

  // the xylophone: keys that will not stay down
  t = piano(t, 'xylophone', { slope: 8, half: 6.5, style: 'wood' }).straight(14, { R: 6, left: 4.4, right: 4.4, railL: 0, railR: 0.4 });

  // big sweeper back south
  t = t.gap(0, 0, 'sweeper', { style: 'main' });
  t.turn(169, 27, { bank: 17, left: 3.9, right: 4, slope: 6 }, { ease: 16 }).pad(76, 9, -0.8, 2.2, 14, 19);
  t.straight(40, { ...GUTTER, slope: 16 }).slider(26, 0, 0.8, 1.9, 1.6);
  t = belts(t, 'train-set', { half: 6, swaps: 2, slope: 5, style: 'metal' }).straight(16, { ...BOARD, left: 6.6, right: 6.6, slope: 5 });

  // fork: left is the long safe gutter, right is the open, boosted plank
  const end = t.offset(92, 0, 11, { slope: 6, progAdd: 96 });
  const side = (x: number, prog: number, s: Partial<Shape>): Pose => { const p = t.offset(92, x, 10.85, { slope: 6 }); return { ...p, prog, shape: { ...p.shape, ...GUTTER, left: 3.2, right: 3.2, ...s } }; };
  const mid = (f: number, x: number, d: number, turn: number, s: Partial<Shape>): Pose => { const p = t.offset(f, x, d, { slope: 5, turn }); return { ...p, prog: t.prog + f * 1.04, shape: { ...p.shape, ...GUTTER, left: 3.2, right: 3.2, ...s } }; };
  const L = b.ribbon('fork-left', { ...t.offset(0.05, -3.3, 0.1, { shape: { ...BOARD, left: 3.3, right: 3.3 } }) }, 'alt');
  L.connect(mid(46, -17, 4.6, 0, { railL: 0.5, railR: 0.5 })).connect(side(-3.6, end.prog, { railL: 0.8, railR: 0.8, R: 12 }));
  const Rr = b.ribbon('fork-right', { ...t.offset(0.05, 3.3, 0.1, { shape: { ...BOARD, left: 3.3, right: 3.3 } }) }, 'metal');
  Rr.connect(mid(46, 9, 6.4, 0, { R: 8, left: 3.6, right: 3.6, bank: -2 })).pad(30, 8, -2, 2).connect(side(3.6, end.prog, { railL: 0.8, railR: 0.8, R: 12 }));
  t = b.ribbon('merge', { ...end, shape: { ...end.shape, ...BOARD, left: 7.2, right: 7.2 } }, 'wood');

  // spinning tops, then the jump
  t.straight(6);
  t = discs(t, 'tops', { n: 3, slope: 7, style: 'wood' });
  t.straight(24, { left: 5, right: 5, slope: 8 }).straight(18, { slope: 2 }).pad(16, 8, -3, 3);
  t = t.gap(6, 4, 'landing', { slope: 9, shape: { left: 6.5, right: 6.5 } });
  t.straight(30, { slope: 7 }).swing(4, 6.6, 1.7).straight(16, { R: 6, left: 5, right: 4.4, railL: 0, railR: 0.4 });
  t.turn(180, 24, { bank: 19, left: 6, right: 4, slope: 5.5 }, { ease: 16 }).pad(50, 9, -1, 2, 16, 22);

  // dominoes: the bridge with doors in it, and the floor it was standing on
  t = trapBridge(t, ['dominoes', 'carpet'], { style: 'wood' });
  t.peg(30, -3.4, 0.5).peg(30, 3.4, 0.5);

  // shelf: open on the right, the ruler runs 15 m below it
  t = t.gap(0, 0, 'shelf', { style: 'wood' }).straight(54, { R: 40, left: 4.5, right: 4, railL: 1.2, railR: 0, bank: 1.5, slope: 5 }, 10).slider(30, 0.4, 0.7, 2, 1.5);
  t.straight(12, { ...GUTTER, slope: 6 });
  t = t.gap(0, 0, 'coil', { style: 'main' });
  t.turn(-180, 17, { bank: -21, left: 4, right: 3.9 }, { ease: 16 }).pad(30, 8, -2, 1, 12, 19).straight(18, { bank: -12, slope: 9 }).hammer(7, 0, 0.9, 3.4, 1.7).turn(-180, 21.5, { bank: -19, right: 4.4, slope: 6 }, { ease: 16 }).pad(60, 8, -1, 2.5, 20, 22).mud(22, 9, 0, 4, 14, 10);
  t = t.gap(0, 0, 'ruler', { style: 'wood' }).straight(40, { ...BOARD, left: 4, right: 4, railL: 0, railR: 0, slope: 8, bank: 0.5 }, 12).pad(18, 8, -1.4, 1.6, 14, 23).straight(22, { left: 6, right: 6, railL: 1.2, railR: 1.2 }).bounce(4, 3, 0.6, 5.8, 9);
  t.straight(24, { left: 6.5, right: 6.5, slope: 14 }).spinner(10, 2, 2.8, 1.3);

  t.straight(4);
  // the toy cannon, the bath and its plughole
  t = cannonShot(t, 'bath-mat', { fwd: 25, up: 13, down: 12, len: 40 });
  t = bend(t, 'tap', 90, 26).pad(30, 9, -0.5, 2.5, 18, 24);
  t = bowl(t, 'bathtub', 540, 13, { style: 'glass' });
  t = pinball(t, 'bagatelle', { style: 'wood' });

  // last bend and the run to the toy chest
  t.straight(16, { R: 6, left: 4.4, right: 4.4, railL: 0, railR: 0.4, slope: 9 });
  t = t.gap(0, 0, 'last-bend', { style: 'main' }).turn(180, 25, { bank: 17, left: 4.4, right: 4, slope: 7 }, { ease: 16 }).pad(62, 9, -0.6, 2.6, 20, 25).piston(28, 1, 0.8, 1.1, 1.7);
  t.straight(24, { ...GUTTER, slope: 14 }).straight(62, { ...BOARD, slope: 9 }).swing(44, 6.1, 1.5).piston(29, -4, 0.9, 1.3, 1.9).piston(29, 0, 0.9, 1.3, 1.9, 2.1).piston(29, 4, 0.9, 1.3, 1.9, 4.2).pad(16, 8, -4, -0.6).pad(10, 8, 0.6, 4); // the lid of the chest will not stay open
  t.straight(30, { slope: 2 }).straight(36, { slope: 0 });
  for (let k = -3; k <= 3; k++) t.peg(1, k * 1.6, 0.4, 1.6); // the fence that stops everybody
  return withShortcuts(b.finish(t, 48), [{ ribbon: 'corkscrew', side: -1, s0: 8, s1: 22 }, { ribbon: 'shelf', side: 1, s0: 17, s1: 59 }]);
}
