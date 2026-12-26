import { TrackBuilder } from '../builder.ts';
import { BOARD, GUTTER, cannonShot, fork, lap, merge, section, sweep } from './parts.ts';
import { belts, forest, slalom } from './lib/t4.ts';
import { withShortcuts } from './shortcuts.ts';

/** Off Piste: messing about on the nursery slopes, then a cannon sets off the avalanche: half a kilometre of open mountain, any line you like. */
export function avalanche() {
  const b = new TrackBuilder({ id: 'avalanche', name: 'Off Piste', blurb: 'Half a kilometre of open mountain and no advice. The trees were here first.', theme: 'snow', parTime: 123 });
  let t = b.start({ slope: 11 }, 420);
  // nursery slope: magic carpets, one of them running the wrong way
  t.straight(16, { ...BOARD, left: 6, right: 6, slope: 8 }).straight(34, { slope: 7 }); belts(t, 32, 24, 6, 24, 3, false);
  t = sweep(t, 'cornice', 95, 46, 52, { slope: 8 }).hammer(72, 0, 0.9, 3, 1.9);
  t = section(t, 'slalom').straight(18, { ...BOARD, slope: 10 }).straight(66); slalom(t, 62, 5, 13, 2);
  t = section(t, 'moguls', 'alt').bumps(64, 13, 4, { slope: 9, left: 7, right: 7 }); t.bounce(34, 4, -6, -1, 8).bounce(18, 4, 1, 6, 8).straight(14);
  const [l, r] = fork(t, ['gully', 'cattrack'], 7, ['metal', 'main']);
  l.turn(-40, 34, { R: 3.4, left: 5, right: 5, railL: 0, railR: 0, slope: 11 }).straight(40).hammer(16, 0, 0.8, 2.4, 2.2).turn(80, 34).straight(40).pad(30, 7, -2, 2, 20, 27).turn(-40, 34);
  r.turn(50, 34, { slope: 9, bank: 6 }).straight(22, { bank: 0 }).pad(18, 10, -2, 2).turn(-96, 34, { bank: -8 }).straight(8, { bank: 0 }).turn(40, 34, { bank: 6 }).straight(12, { bank: 0 });
  t = merge(l, r, -1, 'ledge', 7).straight(16).straight(48, { left: 5, right: 5, slope: 7 }).wind(48, 20, 5).wind(24, 20, -5); t.piston(24, -2.5, 1.1, 1.3, 2.2).piston(24, 2.5, 1.1, 1.3, 2.2, 3);
  t = lap(t, 'switchback', -1, 26, 50, { slope: 8, exit: 10, out: 46, lead: 10 });
  b.turtles.at(-3)!.mud(61, 7, 0, 4, 14); b.turtles.at(-2)!.pad(112, 6, -2, 3, 18, 22).hammer(66, 1.5, 0.8, 2.2, 2.2);
  t.pad(20, 10, 0, 6);
  // a natural bowl with snowballs rolling up and down it, back under everything so far
  t = section(t, 'horseshoe', 'alt').straight(16, { R: 13, left: 10, right: 10, railL: 0.8, railR: 0.8, slope: 9 }).turn(-190, 42, { slope: 8 }).pad(158, 8, -5, 0, 20, 28).slider(104, 0, 1.4, 7, 1.7).slider(66, 0, 1.8, 7, 1.7, 2).slider(34, 0, 1.6, 7, 1.4, 4);
  t = section(t, 'pass', 'main').straight(26, { ...BOARD, slope: 6 }).swing(8, 5, 1.6).straight(8);
  // the hook
  t = cannonShot(t, 'face', { fwd: 25, up: 14, down: 20, slope: 13, len: 30, half: 9 }).pad(8, 6, -6, 6, 20, 24);
  t.straight(110, { R: 200, left: 18, right: 18, railL: 1.4, railR: 1.4, slope: 12 }, 40); forest(t, 90, 66, 16.5, 16, 5, 3);
  t = t.gap(3, 5, 'cornice2', { slope: 13, style: 'alt', shape: { left: 21, right: 21 } }).straight(150, { slope: 11 });
  t.slider(124, -9, 2.4, 10, 1.1).slider(106, 9, 2.8, 10, 1, 2).slider(84, 0, 3.2, 15, 0.8, 1).slider(62, -8, 2.6, 11, 1.1, 4);
  t.mud(110, 26, -20, -7, 12).pad(112, 14, 8, 13).pad(70, 14, -14, -9).mud(66, 24, 4, 20, 12); forest(t, 48, 28, 19, 14, 4, 11);
  t = t.gap(3, 6, 'cornice3', { slope: 13, shape: { left: 19, right: 19 } }).straight(90, { slope: 12 }); forest(t, 72, 40, 17, 13, 4, 29);
  t.bounce(24, 6, -14, -7, 9).bounce(24, 6, -3, 3, 11).bounce(24, 6, 7, 14, 9);
  t.straight(50, { R: 16, left: 9, right: 9, slope: 14 }, 50).peg(30, -3.5, 0.6, 1.8).peg(26, 3.5, 0.6, 1.8);
  // swept into the crevasse
  t = section(t, 'crevasse', 'glass').straight(20, { R: 3, left: 9, right: 9, railL: 0, railR: 0, slope: 14 }).turn(200, 30, { slope: 11 }).straight(20).pad(136, 8, -4, 4, 22, 30).piston(76, 2, 0.7, 1.4, 2).pad(34, 8, -4, 4, 22, 32);
  t = section(t, 'snowpark', 'main').straight(20, { ...BOARD, left: 7, right: 7, slope: 8 }).straight(40, { slope: 6 }); t.windmill(40, 0, 3, 1.5).pad(18, 12, -4, 4, 26, 30);
  t = t.gap(9, 5, 'landing', { slope: 12 }).straight(48, { slope: 8 }).spinner(22, 1.2, 2.2, 1.6);
  t = sweep(t, 'last', -110, 44, 55, { slope: 8, style: 'alt' }).hammer(74, 0, 1, 3.5, 1.8).mud(40, 8, -3, 0.5, 14);
  t = section(t, 'end', 'main').straight(24, { ...BOARD, left: 6, right: 6, slope: 7 }).swing(5, 6, 1.1, 1).straight(40, { slope: 4 }).hammer(26, 0, 1, 4, 2).pad(16, 6, -5, -2, 24, 30).mud(16, 6, 1, 5, 10).straight(20, { slope: 0 }).straight(18, { slope: -4 });
  return withShortcuts(b.finish(t, 44), [{ ribbon: 'switchback', side: 1, s0: 20, s1: 40 }]);
}
