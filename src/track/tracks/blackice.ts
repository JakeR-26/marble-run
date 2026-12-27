import { Run } from './lib/run.ts';

/** Slick, fast and barely any walls: mostly banking and hoping. */
export function blackice() {
  return new Run({ id: 'blackice', name: 'Black Ice', blurb: 'You cannot see it, but it has been looking forward to meeting you.', theme: 'snow', parTime: 61, way: 'LRLRR', nerve: 6, safe: { ledge1: 0.4, lap6: 0.4, comeback7: 0.4 } })
    .esses(40, 42, 52, 11, (t) => t.pad(100, 8, -1.5, 1.5, 22, 27).peg(56, 1, 0.6))
    .sweep(160, 46, 58, { slope: 11 }, (t) => t.pad(110, 9, -2, 2, 22, 27).slider(70, 0, 0.9, 2.8, 2).pad(30, 9, -2, 2, 22, 27))
    .plunge(40, 24, (t) => t.pad(14, 9, -3, 3, 26, 32))
    .jump(30, 9, { half: 10 }, (t) => t.bumper(16, -4, 1.3).bumper(16, 4, 1.3))
    .lap(24, 56, { slope: 10.5, out: 48 }, (t, under) => { t.bumper(24, -4, 1.3).bumper(24, 4, 1.3); under.pad(80, 9, -2, 2, 22, 27); })
    .comeback(24, 11, (t) => t.pad(150, 9, -2, 2, 22, 27).hammer(90, 0, 0.9, 3, 2).pad(44, 9, -2, 2, 22, 27))
    .trough(80, 36, (t) => t.pad(70, 8, -2, 2, 24, 30).peg(40, 2, 0.6).peg(28, -2, 0.6), { waves: 1, slope: 13 })
    .hammers({ n: 4, half: 6.5, slope: 12, speed: 2.1 })
    .finish([{ ribbon: 'lap6', side: 1, s0: 29, s1: 37 }, { ribbon: 'lap6', side: 1, s0: -1, s1: 37 }]);
}
