import { TrackBuilder } from '../builder.ts';
import { BOARD, lap, section } from './parts.ts';
import { PIPE, at, bend, board, flags, on, pyramid, runOut, ziggurat } from './lib/t7.ts';
import { withShortcuts } from './shortcuts.ts';

/** Outer-edge angles of the open turns, tuned with bot races. */
export const LIP = { idol: 50 };

export function ruins(lip: Record<keyof typeof LIP, number> = LIP) {
  const b = new TrackBuilder({ id: 'ruins', name: 'Please Do Not Touch', blurb: 'The floor is four thousand years old and has had enough of you.', theme: 'jungle', parTime: 141 });
  let t = b.start({ slope: 13 }, 420).straight(20, { slope: 11 });
  t = flags(board(t, 'causeway', 62, 6.5, 9), 18, 3, 14, 6.5, 3.2);
  // sliding blocks
  t = board(t, 'gallery', 88, 7, 9.5);
  for (let i = 0; i < 5; i++) t.slider(at(t, 14 + i * 15), i % 2 ? 1.5 : -1.5, 1.7, 3.6, i % 2 ? 1.5 : -1.3, i * 1.9);
  t = bend(t, 'apse', -115, 38, 6, 8); t.pad(at(t, 50), 8, -5, -1, 22, 28);
  // the grand staircase
  t = board(t, 'steps', 14, 7, 6);
  for (let i = 1; i <= 5; i++) t = t.gap(1.2, 2.2, 'steps' + i, { slope: 5, style: i % 2 ? 'alt' : 'main' }).straight(i === 5 ? 18 : 13);
  t = section(t, 'serpent').straight(12, { R: 6, left: 6.5, right: 6.5, slope: 10 }).wiggle(120, 38, { slope: 9.5 }, 2);
  t.piston(at(t, 40), 0, 1.1, 1.8, 2).piston(at(t, 70), 2, 1.1, 1.8, 2, 2).piston(at(t, 70), -2, 1.1, 1.8, 2, 5).piston(at(t, 100), 0, 1.1, 1.8, 2, 3);
  t = board(t, 'turnstiles', 54, 6, 9, { style: 'metal' }); t.swing(at(t, 18), 6, 1.7).swing(at(t, 40), 6, 1.7, 2.6);
  t = lap(t, 'idol', -1, 23, lip.idol, { slope: 9, exit: 9, out: 44, lead: 8 }); on(t, 'idol').pad(28, 8, -2.5, 0.5, 20, 26);
  { const u = on(t, 'idolUnder'); u.pad(at(u, 20), 8, -1, 3).hammer(at(u, 72), 0, 0.9, 3.2, 1.8); t.mud(at(t, 26), 12, 1, 9).belt(at(t, 26), 14, -9, -1, 25); }
  t = board(t, 'darts', 80, 7, 10, { style: 'main' }); t.wind(at(t, 8), 20, 9, -7, 7).wind(at(t, 32), 20, -9, -7, 7).wind(at(t, 56), 18, 9, -7, 7);
  for (const [d, x] of [[18, 4], [26, -2], [42, -4], [50, 2], [66, 4]]) t.piston(at(t, d), x, 0.9, 1.6, 2.3, d);
  t = bend(t, 'vestibule', 100, 34, 6, 8); t.windmill(at(t, 40), 0, 4.6, 1.2);
  t = t.gap(8, 4, 'summit', { slope: 10, shape: { ...BOARD, left: 6, right: 6 } }).straight(34, { slope: 8 });
  // two routes round the pyramid
  ziggurat(t, t.pose(), 66, [[7, 4], [10.5, 14], [14, 24], [17.5, 34], [24, 49], [30, 57], [36, 65]]);
  t = pyramid(t, ['treasures', 'curses', 'tomb'], 46, { steep: 10, shallow: 6, grow: 14, styles: ['wood', 'alt'] });
  { const l = on(t, 'treasures'), r = on(t, 'curses');
    for (const [d, x] of [[46, -2], [82, 2], [104, -2], [196, 2], [296, -2], [318, 2]]) l.trap(at(l, d), 5, x - 1.9, x + 1.9, 3, (d % 7) / 7);
    l.hammer(at(l, 136), 0, 0.8, 2.8, 1.8).pad(at(l, 172), 8, -3, 3, 22, 26).hammer(at(l, 232), 0, 0.8, 2.8, -1.9, 2).bounce(at(l, 268), 4, -4, 4, 7).pad(at(l, 364), 8, -3, 3, 22, 26).slider(at(l, 436), 0, 1, 2.6, 1.7);
    r.pad(at(r, 30), 8, -3, 3, 22, 24).slider(at(r, 58), 0, 1, 2.8, 1.6).belt(at(r, 90), 20, -4, 4, 24).hammer(at(r, 122), 0, 0.8, 2.8, 1.7).pad(at(r, 180), 8, -3, 3, 22, 26);
    r.slider(at(r, 212), 0, 1, 2.8, -1.7, 1).slider(at(r, 262), 0, 1, 2.8, 1.8, 2).slider(at(r, 306), 0, 1, 2.8, -1.8, 2).slider(at(r, 350), 0, 1, 2.8, 1.8, 2).pad(at(r, 386), 8, -3, 3, 22, 26).hammer(at(r, 460), 0, 0.8, 2.8, 1.8); }
  t.straight(26, { slope: 10 }).hammer(12, 0, 1, 4, 1.6);
  t = section(t, 'shaft', 'metal').straight(20, { ...PIPE, slope: 32 }, 16).straight(20, { slope: 22 }).turn(70, 24, { slope: 9 }).straight(12);
  t = section(t, 'well').straight(10, { R: 9, left: 7, right: 7, slope: 7 }).turn(470, 14, { left: 9, right: 6, bank: 12, railL: 0.8, slope: 9.5 }, { blend: 0.08 });
  t.belt(at(t, 24), 16, -7, -1, 24).slider(at(t, 62), 0, 1, 3, 1.6).pad(at(t, 84), 8, -7, -2, 22, 26).hammer(at(t, 112), 0, 0.9, 3.4, 1.7);
  // the organ: rows of stone keys
  t = board(t, 'organ', 74, 7, 12);
  for (let i = 0; i < 5; i++) for (let k = -1; k <= 1; k++) t.piston(at(t, 14 + i * 11), k * 4.4 + (i % 2) * 2.2 - 1.1, 1.1, 1.7, 2.1, i * 0.9 + k * 1.2);
  t = bend(t, 'plunder', 80, 36, 6.5, 9); t.windmill(at(t, 44), 0, 5, -1.3);
  t = flags(board(t, 'collapse', 96, 8, 10, { style: 'main' }), 14, 5, 13, 8, 2.8); t.swing(at(t, 86), 8, 1.8);
  t = runOut(t, 6.5);
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'idol', side: 1, s0: 16, s1: 36 }]);
}
