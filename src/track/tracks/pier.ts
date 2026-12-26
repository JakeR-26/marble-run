import { TrackBuilder } from '../builder.ts';
import { BOARD, GUTTER, esses, fork, merge, section, sweep } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';
import { openBend, scatter, spiral, wide } from './lib/shore.ts';

/** The rides, one after another. The helter-skelter widens as it goes down, so over its edge is the next lap of itself. */
export function pier() {
  const b = new TrackBuilder({ id: 'pier', name: 'End Of The Pier', blurb: 'Every ride included. Height restrictions ignored, sick bags extra.', theme: 'beach', parTime: 139 });
  let t = b.start({ slope: 12, left: 6, right: 6 }, 400, 'wood').straight(30, { slope: 9 });

  // turnstiles
  t.straight(24, { slope: 10 }).swing(4, 6, 1.5, 0);
  t = sweep(t, 'prom', -105, 44, 55, { slope: 8, wide: 5 }).pad(56, 7, -4.5, -2, 22, 27).windmill(4, 0, 4.2, 1.8);

  // the waltzer: big turntables, every one the other way round
  t = section(t, 'waltzer', 'wood').straight(16, { ...wide(8, 1.8), slope: 8 }).straight(78, { slope: 9 });
  for (let i = 0; i < 4; i++) t.turntable(70 - i * 19, 6, i % 2 ? 2 : -2, i % 2 ? -5 : 5);
  for (let i = 0; i < 4; i += 2) t.peg(70 - i * 19, i % 2 ? 2 : -2, 0.7, 1.6);
  t.straight(14, { ...GUTTER, left: 4.4, right: 4.4, railL: 0.6, railR: 0.6 });

  // the cakewalk: a floor that will not keep still
  t = section(t, 'cakewalk', 'alt').turn(80, 34, { slope: 9 }).bumps(66, 11, 3, { ...wide(5, 1.8), slope: 9 }).straight(40, { slope: 14 });
  for (let i = 0; i < 5; i++) for (let k = -1; k <= 1; k += 1 + (i % 2)) t.piston(34 - i * 7, k * 3.4, 0.95, 0.8, 2.4, i * 0.9 + k * 0.5);

  // the ghost train
  t = section(t, 'ghost', 'glass').straight(16, { slope: 7 }).swing(4, 5, 2.2, 2);
  t.straight(18, { R: 3, left: 9.5, right: 9.5, railL: 0, railR: 0, slope: 10 }).turn(-70, 30).wiggle(60, 26, { slope: 13 });
  t.slider(66, 0, 0.7, 1.5, 2.4).slider(28, 0, 0.7, 1.5, -2.9, 1).turn(-60, 26);

  // the log flume: up a bit, a long way down, splash
  t = section(t, 'flume', 'main').straight(20, { ...wide(4.5), R: 9, slope: 3 }).straight(46, { slope: 34 }, 16).straight(18, { slope: 2 });
  t = t.gap(9, 3.5, 'splash', { slope: 12, shape: wide(7, 1.8) }).straight(44, { slope: 9 }).mud(34, 10, -7, 1, 12, 16);
  t.windmill(4, 0, 4.2, 1.6);
  t = sweep(t, 'arcade', -120, 42, 63, { slope: 8 }).pad(60, 7, -2.6, 0.4, 20, 24);

  // dodgems
  t = section(t, 'dodgems', 'metal').straight(14, { ...wide(9, 1.8), slope: 8 }).straight(84, { slope: 14 });
  scatter(76, 5, 8.5, 3, (s, x) => t.bumper(s, x, 1.15, 1.3));
  t.belt(84, 84, -9, 9, 16, 11);
  t.straight(24, { ...GUTTER, slope: 6 });

  // the helter-skelter: over the edge is the next lap down, until it is not
  t = section(t, 'helter', 'alt').straight(14, { ...openBend(1, 34, { wide: 4.6 }), slope: 6 });
  spiral(t, 180, 17, 22.5).pad(47, 7, -4.4, -2.2, 14, 18);
  spiral(t, 180, 22.5, 28).hammer(20, 0, 0.8, 3.6, 1.9).pad(54, 6, -4.4, -2.2, 14, 18);
  spiral(t, 180, 28, 33).mud(30, 7, -1, 3, 11);
  t = spiral(section(t, 'skelter', 'main'), 330, 34, 42, openBend(1, 46, { wide: 5.5 })).hammer(95, 0, 0.8, 4, 2.2).pad(150, 8, -4.5, -1.5, 22, 27);

  // the big dipper
  t = section(t, 'dipper', 'metal').straight(30, { R: 2.6, left: 4.2, right: 4.2, railL: 0, railR: 0, bank: 0, slope: 24 }, 14).straight(14, { slope: 0 }).pad(12, 10, -3, 3, 30, 30);
  t = section(t, 'loop', 'metal').loop(5.5, 5);
  t = section(t, 'camels', 'metal').bumps(66, 14, 2, { slope: 9, R: 4, left: 4, right: 4 }).straight(16, { slope: -5 });
  t = t.gap(8, 2.5, 'lastHump', { slope: 14, shape: { R: 9, left: 7, right: 7, railL: 1, railR: 1 } }).straight(24, { slope: 9 });
  t = sweep(t, 'kiosk', 170, 36, 59, { slope: 8 }).mud(76, 8, 0.5, 3, 13).pad(76, 8, -4, -1.2, 22, 26);

  // tuppenny falls: shelves that push and shelves that pull
  t = section(t, 'tuppenny', 'wood').straight(14, { ...wide(7), slope: 8 }).straight(60, { slope: 11 });
  for (let i = 0; i < 3; i++) t.belt(56 - i * 19, 7, i % 2 ? 1.6 : -7, i % 2 ? 7 : -1.6, -4, 7).belt(56 - i * 19, 14, i % 2 ? -7 : 0, i % 2 ? 0 : 7, 24, 14).peg(41 - i * 19, 0, 0.6, 1.4);
  const [l, r] = fork(t.straight(16, wide(5)), ['mirrors', 'plank'], 5, ['glass', 'wood']);
  l.turn(-46, 26, { R: 2.4, left: 5, right: 5, railL: 0, railR: 0, slope: 9 }).straight(14).turn(92, 26).slider(20, 0, 0.6, 1.3, 2.6).pad(4, 8, -3, 3, 20, 24).straight(14).turn(-46, 26);
  esses(r, 34, 34, 42, 9).pad(84, 7, 0, 2.6, 24, 27).hammer(36, 0, 0.6, 3.4, 2);
  t = merge(r, l, 1, 'jetty').straight(20, { slope: 8 });

  // last orders, then off the end
  t.straight(30, { slope: 8 }).swing(6, 5, 1.2, 1).windmill(26, 0, 3.4, 1.7);
  t = section(t, 'end', 'wood').straight(34, { ...BOARD, slope: 26 }, 16).straight(16, { slope: -7 });
  t = t.gap(16, 7, 'sea', { slope: 15, style: 'alt', shape: { ...wide(9, 2), R: 20 } }).straight(24, { slope: 9 }).straight(30, { slope: 5, ...wide(7) }).straight(30, { slope: 1 }).straight(20, { slope: -4 });
  return withShortcuts(b.finish(t, 46), [{ ribbon: 'helter', side: -1, s0: 47, s1: 106 }]);
}
