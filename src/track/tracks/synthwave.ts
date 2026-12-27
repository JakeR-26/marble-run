import { Run } from './lib/run.ts';

/** One long drive to the horizon: sweepers, tunnels and a chrome loop bigger than the last one, each time. */
export function synthwave() {
  return new Run({ id: 'synthwave', name: 'Nineteen Eighty Something', blurb: 'The sun has been setting for forty years. Nobody minds.', theme: 'neon', parTime: 143, way: 'LrRLRLlRRRLr', nerve: 6, safe: { ledge8: 0.4, lap11: 0.4 } })
    .humps(70, 11, 3, (t) => t.pad(64, 8, -3, 3, 22, 27))
    .sweep(170, 60, 58, { slope: 10 }, (t) => t.pad(150, 9, -2, 2, 22, 27).slider(110, 0, 0.9, 3, 1.8).pad(66, 9, -2, 2, 22, 27).hammer(30, 0, 0.9, 3.4, 1.8))
    .loop(5)
    .tube(120, 38, (t) => t.pad(110, 10, -3, 3, 24, 29).peg(76, 0, 0.6).pad(48, 10, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .bend(130, 36, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).hammer(16, 0, 0.8, 3.6, 1.8))
    .board(56, 8, 11, (t) => t.bumper(44, 0, 1.4).bumper(30, -5, 1.3).bumper(30, 5, 1.3).turntable(14, 6, 0, 4))
    .loop(6.5)
    .esses(40, 50, 53, 10, (t) => t.pad(110, 8, -1.5, 1.5, 22, 27).hammer(70, 0, 0.8, 2.6, 1.9))
    .jump(31, 11, { half: 11, run: 44 }, (t) => t.piston(24, -5, 1, 1.4, 2).piston(24, 0, 1, 1.4, 2, 1).piston(24, 5, 1, 1.4, 2, 2))
    .lap(28, 58, { slope: 10, out: 60 }, (t, under) => { t.spinner(38, 0, 4, 1.8).peg(20, -5, 0.8).peg(20, 5, 0.8); under.pad(120, 9, -2, 2, 22, 27).slider(70, 0, 0.9, 2.8, 1.8); })
    .loop(8)
    .trough(110, 40, (t) => t.pad(100, 8, -2, 2, 24, 29).slider(60, 0, 0.9, 3, 1.8).pad(28, 8, -3, 3, 24, 29), { waves: 2, slope: 11 })
    .bend(110, 36, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).peg(16, 0, 0.7))
    .tower(22, 1.5, { slope: 10 }, (road, floor) => { road.pad(150, 9, -2, 2, 22, 27).slider(90, 0, 0.9, 2.6, 1.8); floor.windmill(26, 0, 6, 1.6); })
    .mills({ n: 4, half: 7.5, slope: 11 })
    .sweep(200, 50, 58, { slope: 10 }, (t) => t.pad(160, 9, -2, 2, 22, 27).bounce(116, 4, -3, 2, 6).pad(70, 9, -2, 2, 22, 27).hammer(30, 0, 0.9, 3.4, 2))
    .geysers({ slope: 11, half: 8, up: 8 })
    .piano({ rows: 5, keys: 5, half: 8, slope: 11, r: 0.8 })
    .finish([{ ribbon: 'tower15', side: -1, s0: 10, s1: 110 }, { ribbon: 'trough13', side: 1, s0: 66, s1: 98 }, { ribbon: 'trough13', side: -1, s0: -1, s1: 78 }, { ribbon: 'trough13', side: 1, s0: -1, s1: 98 }]);
}
