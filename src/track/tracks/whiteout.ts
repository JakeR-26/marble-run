import { Run } from './lib/run.ts';

/** A storm on a mountain ridge, with the shelter at the bottom. */
export function whiteout() {
  return new Run({ id: 'whiteout', name: 'Whiteout', blurb: 'Visibility: nose. Conditions: worse. Outlook: also worse.', theme: 'snow', parTime: 123, way: 'RLRLLRLR', nerve: 6, safe: { sweep2: 0.4, comeback7: 0.4 } })
    .gusts({ n: 4, half: 7, slope: 10, push: 5 })
    .sweep(150, 44, 57, { slope: 10 }, (t) => t.pad(110, 9, -2, 2, 20, 26).wind(70, 30, 3).hammer(30, 0, 0.9, 3.4, 1.8))
    .bridge(100, 5.5, 10, (t) => t.wind(80, 30, 5).swing(36, 5.5, 1.7), { waves: 2 })
    .plunge(44, 24, (t) => t.pad(14, 9, -3, 3, 26, 32))
    .funnel(40, 17, 1.5, { slope: 9, slope1: 11 }, (t) => t.pad(240, 9, -3, 3, 22, 27).slider(180, 0, 1, 3.4, 1.8).bounce(120, 4, -3, 3, 6).pad(50, 9, -3, 3, 22, 27))
    .hops(3, { half: 7.5, up: 9.5, across: 10, down: 3.5, slope: 10 })
    .comeback(23, 10.5, (t) => t.pad(140, 9, -2, 2, 20, 26).hammer(90, 0, 0.9, 3, 1.9).pad(40, 9, -2, 2, 20, 26))
    .forest(70, 8, 4, { slope: 12.5, r: 0.65, seed: 9 })
    .sweep(150, 44, 57, { slope: 10 }, (t) => t.pad(110, 9, -2, 2, 22, 27).slider(60, 0, 0.9, 2.8, 1.8))
    .jump(30, 11, { half: 11, run: 44 }, (t) => t.wind(36, 24, 7).bumper(12, -5, 1.4).bumper(12, 5, 1.4))
    .tower(24, 2, { slope: 10, style: 'wood' }, (road, floor) => { road.pad(240, 9, -2, 2, 20, 26).spinner(180, 0, 2.6, 1.8).pad(120, 9, -2, 2, 20, 26).hammer(60, 0, 0.9, 3.2, 1.9); floor.slider(30, 0, 1.4, 7, 1.7); })
    .trough(100, 34, (t) => t.pad(90, 8, -2, 2, 24, 29).peg(60, 2.4, 0.7).peg(40, -2.4, 0.7).pad(22, 8, -3, 3, 24, 29), { waves: 2, slope: 12 })
    .pinball({ pairs: 2, half: 8, slope: 12 })
    .loop(6.5)
    .finish([{ ribbon: 'tower12', side: 1, s0: 26, s1: 42 }, { ribbon: 'tower12', side: 1, s0: 166, s1: 194 }, { ribbon: 'funnel5', side: -1, s0: 170, s1: 182 }, { ribbon: 'funnel5', side: 1, s0: 158, s1: 166 }]);
}
