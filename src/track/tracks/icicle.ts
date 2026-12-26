import { TrackBuilder } from '../builder.ts';
import { BOARD, lap, section, sweep } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';

const TUBE = { R: 2.3, left: 9, right: 9, railL: 0.4, railR: 0.4, bank: 0 };

/** Brain Freeze: up to the lid of a frozen tower, all let go together, straight down the middle and round the corkscrew. */
export function icicle() {
  const b = new TrackBuilder({ id: 'icicle', name: 'Brain Freeze', blurb: 'The first drop is nearly vertical. The rest is mostly regret.', theme: 'snow', parTime: 59 });
  let t = b.start({ slope: 12 }, 420);
  // a rippling row of ice blocks
  t.straight(44, { ...BOARD, left: 6, right: 6, railL: 2, railR: 2, slope: 10 }); for (let i = 0; i < 3; i++) for (const k of [-1, 0, 1]) t.piston(32 - i * 9, k * 3.3 + (i % 2 ? 1 : -1), 0.75, 1.3, 2.4, i * 1.1 + k * 0.7);
  t = sweep(t, 'chill', -80, 36, 40, { slope: 9, style: 'alt' });
  // the lid: the gate lets everybody go at once
  t = section(t, 'lid', 'main').straight(34, { ...BOARD, left: 4.5, right: 4.5, railL: 1.6, railR: 1.6, slope: 7 }).belt(28, 10, -4.5, -0.4, 22).belt(28, 10, 0.4, 4.5, 4).swing(9, 4.5, 1.5).straight(12, { slope: 6 }).mud(17, 17, -5, 5, 11, 22);
  t = section(t, 'drop', 'glass').straight(14, { R: 3, left: 6.2, right: 6.2, railL: 1.4, railR: 1.4, slope: 18 }).straight(10, { ...TUBE, slope: 26 }).straight(14, { slope: 50 }).straight(24, { slope: 65 }, 24).straight(34, { slope: 75 }, 34).straight(14);
  t = section(t, 'corkscrew', 'glass').straight(18, { slope: 45 }).turn(1080, 13, { slope: 41 }, { ease: 40, blend: 0.05 });
  t = section(t, 'plunge', 'alt').straight(24, { R: 4.5, left: 6.4, right: 6.4, slope: 55 }, 20).straight(50, { slope: 60 }).straight(56, { R: 6, left: 7.5, right: 7.5, slope: 4 }, 56);
  // carrying all of it round the bottom
  t = section(t, 'skid', 'main').turn(90, 60, { R: 6, left: 9.2, right: 7, slope: 6 }, { blend: 0.25 }).pad(40, 8, -8, 0, 24, 36).straight(12, { ...BOARD, left: 6, right: 6, slope: 6 });
  t = t.gap(8, 6, 'floe', { slope: 12, style: 'alt', shape: { left: 8, right: 8, railL: 1.8, railR: 1.8 } }).straight(42, { slope: 7 });
  t.slider(26, -3.5, 1.2, 2.6, 1.6).slider(12, 3.5, 1.2, 2.6, 1.8, 2);
  t = lap(t, 'last', -1, 24, 53, { slope: 8, exit: 9, out: 28, lead: 10, style: 'glass' }).pad(30, 7, 1, 6, 22, 28); b.turtles.at(-2)!.pad(122, 7, -3, 2, 18, 24).hammer(60, -1.5, 0.8, 2.2, 2.2); b.turtles.at(-3)!.mud(56, 7, -4, 0, 13);
  t = section(t, 'end', 'main').straight(20, { ...BOARD, left: 6, right: 6, slope: 7 }).windmill(6, 0, 3, 1.6).straight(18, { slope: 5 }).pad(14, 7, -5, -2, 24, 32).pad(8, 6, 2, 5, 24, 32)  .straight(20, { slope: 0 }).straight(30, { slope: -5 });
  return withShortcuts(b.finish(t, 42), [{ ribbon: 'last', side: 1, s0: 16, s1: 34 }]);
}
