import { TrackBuilder } from '../builder.ts';
import type { Turtle } from '../builder.ts';
import { GUTTER, fork, merge, section, sweep } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';
import { openBend, runout, spiral, wide } from './lib/shore.ts';

/** One rock pool: narrow lip, broad middle, narrow lip, a hop down from the last one. */
function pool(t: Turtle, name: string, len: number, half: number, o: { fwd?: number; down?: number; turn?: number; kick?: number; rail?: number; rim?: number; rim2?: number; style?: string; lip?: number; flat?: number; mid?: number } = {}): Turtle {
  const lip = o.lip ?? 5.5, rail = o.rail ?? 0, sh = { R: half * (o.flat ?? 1.2), left: lip, right: lip, railL: o.rim ?? rail, railR: rail, bank: 0 };
  const deg = o.turn || 0.01, rad = len / ((Math.abs(deg) * Math.PI) / 180);
  return t.gap(o.fwd ?? 2.5, o.down ?? 2.6, name, { slope: 17, style: o.style, shape: { ...sh, left: lip + 1.5, right: lip + 1.5 } })
    .turn(deg / 2, rad, { left: half, right: half, slope: o.mid ?? 8 }, { ease: len * 0.4, blend: 0.001 }).turn(deg / 2, rad, { left: lip, right: lip, railL: o.rim2 ?? o.rim ?? rail, slope: -(o.kick ?? -2) }, { ease: len * 0.45, blend: 0.001 });
}

export function rockpool() {
  const b = new TrackBuilder({ id: 'rockpool', name: 'Mind The Crabs', blurb: 'Hop from pool to pool. The crabs were here first and would like that noted.', theme: 'beach', parTime: 96 });
  let t = b.start({ slope: 13, left: 6, right: 6 }, 300, 'wood').straight(20, { slope: 11 }).straight(14, { slope: 0 });

  // paddling
  t = pool(t, 'paddle1', 28, 9, { rail: 0.8 }).slider(12, 0, 1, 4, 1.7);
  t = pool(t, 'paddle2', 30, 10, { turn: 16, rail: 0.8, style: 'alt' }).slider(17, 0, 1, 5, -1.8).slider(9, 0, 1, 4, 1.9, 1.5);
  t = pool(t, 'paddle3', 28, 9, { turn: 16, rail: 0.8 }).turntable(14, 5, 0, 5);
  t = sweep(section(t, 'weed', 'metal').straight(24, { ...wide(6), slope: 9 }).mud(18, 12, -6, 0.5, 10), 'gully', 115, 40, 60, { slope: 9 }).pad(76, 7, -3.8, -1.2, 20, 24).hammer(34, 0, 0.8, 4, 1.9);

  // crab parade
  t = section(t, 'parade', 'wood').straight(14, { ...wide(8.5, 1.7), slope: 9 }).straight(70, { slope: 14 });
  for (let i = 0; i < 5; i++) t.slider(61 - i * 13, -3.6, 1, 3.3, 1.7 + i * 0.12, i * 2.1).slider(61 - i * 13, 3.6, 1, 3.3, 1.7 + i * 0.12, i * 2.1);
  // the tide race: the current pays on one side and then on the other
  t = section(t, 'race', 'metal').straight(14, { ...wide(6.5), R: 14, slope: 6 }).straight(60, { slope: 6 });
  for (let i = 0; i < 3; i++) t.belt(56 - i * 19, 15, i % 2 ? 0 : -6.5, i % 2 ? 6.5 : 0, 30, 16);

  // whirlpool: round, round and down the hole
  t = spiral(section(t, 'whirl', 'glass'), 585, 17, 9.5, { ...openBend(1, 74, { wide: 7, inner: 4.5, rail: 1, innerRail: 1.4 }), slope: 9 });
  t.pad(112, 7, -5.5, -2, 22, 26).hammer(70, -0.5, 0.8, 4, 2.2).mud(40, 7, 0, 4, 12);
  t = section(t, 'hole', 'glass').straight(26, { ...GUTTER, slope: 34 }, 12).straight(14, { slope: 0, R: 8, left: 5, right: 5 });

  // the cascade: seven pools, each bigger than the last, curling right round until they pass under themselves
  t = pool(t, 'plunge', 40, 11, { down: 3.2, rail: 1.2, style: 'alt', lip: 6.5, kick: -3 }).peg(16, -4, 0.8, 1.6).peg(16, 4, 0.8, 1.6);
  const N = 9, K = 47;
  for (let i = 0; i < N; i++) {
    const half = 9 + i * 0.4, len = 31 + i * 1.4;
    t = pool(t, 'pool' + (i + 1), len, half, { turn: K, down: 3.2, fwd: 2.2, rim: i && i < 8 ? 0.8 : 0, rim2: i < 8 ? 0.8 : 0, style: i % 2 ? 'alt' : 'main', lip: 6 });
    if (i % 4 === 0) t.slider(len * 0.55, 0, 1.1, 5, 1.8).slider(len * 0.3, 0, 1.1, 4, -1.6, 1);
    if (i % 4 === 1) t.bounce(len * 0.6, 7, -3.4, 3.4, 9);
    if (i % 4 === 2) t.turntable(len * 0.5, 6, 0, i % 8 === 2 ? -6 : 6);
    if (i % 4 === 3) t.slider(len * 0.6, -4, 1.1, 3, 2).slider(len * 0.6, 4, 1.1, 3, 2).slider(len * 0.3, 0, 1.1, 5, 1.5);
  }

  // low tide: the ridge or the drain
  t = section(t, 'sandbar', 'wood').straight(34, { ...wide(5), slope: 9 }).piston(12, -2.2, 1, 1.1, 2.4).piston(12, 2.2, 1, 1.1, 2.4, 3);
  const [l, r] = fork(t, ['ridge', 'drain'], 5, ['wood', 'glass']);
  l.turn(-32, 32, { R: 7.5, left: 3.6, right: 3.6, railL: 0, railR: 0, slope: 10 }).straight(16).pad(12, 7, -2.4, 0, 22, 23).turn(64, 32).straight(16).turn(-32, 32).pad(18, 7, -1.5, 1.5, 22, 24).straight(8);
  r.turn(46, 24, { R: 2.4, left: 5, right: 5, railL: 0, railR: 0, slope: 10 }).straight(16).turn(-92, 24).straight(16).pad(10, 8, -3, 3, 22, 24).turn(46, 24);
  t = merge(l, r, -1, 'strand').straight(20, { slope: 9 }).swing(6, 5, 1.5, 0);

  // the last pool has the biggest crabs
  t = pool(t.straight(20, { slope: 14 }), 'bigpool', 50, 13, { rail: 1.4, lip: 7, kick: -7, mid: 12, flat: 2.4 });
  for (let i = 0; i < 3; i++) t.slider(31 - i * 10, 0, 1.4, 7.5, 1.2 + i * 0.2, i * 2);
  t = runout(t, 'beach', 6, 6);
  return withShortcuts(b.finish(t, 50), [{ ribbon: 'pool1', side: -1, s0: 5, s1: 19 }]);
}
