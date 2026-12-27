import { Run } from './lib/run.ts';

/** A rough road the whole way: humps, lumps, boulders and a lot of getting back up. */
export function rockyroad() {
  return new Run({ id: 'rockyroad', name: 'Rocky Road', blurb: 'Marshmallow, biscuit, and a surprising amount of actual rock.', theme: 'candy', parTime: 128, way: 'RRLRLL', nerve: 0 })
    .humps(70, 12, 3, (t) => t.peg(50, -3, 0.7).peg(50, 3, 0.7).peg(26, 0, 0.7), { left: 7.5, right: 7.5 })
    .forest(74, 9, 4, { slope: 12, r: 0.8 })
    .sweep(130, 42, 57, { slope: 10 }, (t) => t.peg(80, 0, 0.7).pad(50, 9, -2, 2, 20, 26))
    .trough(110, 30, (t) => t.peg(96, 3, 1).pad(84, 8, -2, 2, 22, 27).peg(64, -3, 1).peg(40, 2.5, 1).pad(24, 8, -3, 3, 22, 27), { waves: 2, slope: 11 })
    .jump(27, 8, { half: 10, run: 40 }, (t) => t.peg(28, -4, 0.9).peg(28, 4, 0.9).peg(16, 0, 0.9).peg(6, -5, 0.9).peg(6, 5, 0.9))
    .orbit(32, 1.1, 13, { slope: 9 }, (t) => t.pad(170, 9, -3, 3, 22, 27).slider(120, 0, 1.2, 3.4, 1.6).pad(60, 9, -3, 3, 22, 27))
    .bridge(90, 5.5, 9, (t) => t.hammer(56, 0, 1, 4.4, 1.8).hammer(26, 0, 1, 4.4, -1.8), { waves: 2 })
    .board(70, 8, 12, (t) => { for (let i = 0; i < 4; i++) t.slider(58 - i * 15, i % 2 ? 2 : -2, 1.4, 5, i % 2 ? 1.6 : -1.6, i); })
    .terraces(3, { half: 7, slope: 12 }, (t) => t.peg(32, -2.6, 0.7).peg(22, 2.6, 0.7).pad(12, 8, -3, 3, 18, 22))
    .plunge(40, 20, (t) => t.pad(14, 9, -3, 3, 26, 30))
    .loop(6.5)
    .lap(26, 58, { slope: 9.5, out: 60 }, (t, under) => { t.bumper(40, -5, 1.4).bumper(40, 5, 1.4).bumper(24, 0, 1.6); under.peg(110, -1, 0.7).pad(70, 9, -2, 2, 22, 26).hammer(34, 0, 1, 3, 1.8); })
    .pinball({ pairs: 1, half: 8, slope: 12 })
    .hammers({ n: 5, r: 1.3, half: 6.5, slope: 11 })
    .humps(60, 13, 3, (t) => t.pad(56, 8, -3, 3, 22, 26), { left: 7, right: 7, slope: 11 })
    .finish([{ ribbon: 'funnel7', side: 1, s0: 46, s1: 74 }, { ribbon: 'funnel7', side: 1, s0: 275, s1: 283 }, { ribbon: 'funnel7', side: -1, s0: 14, s1: 30 }, { ribbon: 'lap15', side: 1, s0: 29, s1: 41 }]);
}
