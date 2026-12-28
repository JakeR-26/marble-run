import { Run } from './lib/run.ts';

/** An old arcade game: levels, each one down a ladder from the last, and a boss. */
export function highscore() {
  return new Run({ id: 'highscore', name: 'One More Go', blurb: 'Your mum said ten minutes. That was in 1987.', theme: 'neon', parTime: 82, way: 'LRLR', nerve: 0, safe: { comeback10: 0.4, ring11: 0.4, ring11Under: 0.4 } })
    .board(60, 8, 12.5, (t) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) t.slider(50 - r * 15, -5 + c * 5, 0.7, 1.2, 1.6, r * 1.2); })
    .terraces(4, { half: 7, len: 50, slope: 11.5 }, (t, i) => { t.pad(42, 8, -3, 3, 20, 25); if (i % 2) t.slider(24, 0, 0.9, 4, 1.8).slider(12, 0, 0.9, 4, -1.8); else t.bumper(26, -3, 1).bumper(26, 3, 1); })
    .stones(6, { half: 3.8, slope: 8 }, (s, i) => { if (i % 2) s.pad(10, 7, -2, 2, 22, 26); })
    .tube(100, 36, (t) => t.pad(90, 10, -3, 3, 24, 29).pad(40, 10, -3, 3, 24, 29).pad(70, 8, -3, 3, 22, 27), { waves: 2, slope: 12 })
    .pinball({ pairs: 3, half: 8.5, slope: 12.5 })
    .loop(6.5)
    .comeback(22, 10.5, (t) => t.pad(130, 9, -2, 2, 22, 27).slider(80, 0, 0.9, 2.8, 1.9).pad(36, 9, -2, 2, 22, 27))
    .ring(58, { half: 7, slope: 8.5, under: 11 }, (up, low) => { up.spinner(34, 0, 3.6, 1.6).pad(52, 8, -4, 4, 22, 27).pad(12, 8, -4, 4, 24, 28); low.piston(50, -5, 1.2, 1.4, 2).piston(50, 5, 1.2, 1.4, 2, 2); })
    .finish([{ ribbon: 'terrace2', side: 1, s0: -1, s1: 37 }]);
}
