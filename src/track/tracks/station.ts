import type { Turtle } from '../builder.ts';
import { TrackBuilder } from '../builder.ts';
import { esses, fork, merge, section, sweep } from './parts.ts';
import { flat, funnel, mortar, pipe, stairs } from './lib/t6.ts';
import { withShortcuts } from './shortcuts.ts';

/** Two gates with a chamber between them, never open together for long: the pack leaves in one lump. */
function airlock(t: Turtle, name: string, phase = 0) {
  t = section(t, name, 'metal').straight(46, { ...flat(6, 11, 2.4), R: 30 });
  return t.swing(32, 6.4, 1.5, phase).bounce(22, 5, -6, 0, 6).swing(8, 6.4, 1.5, phase + 2.4);
}

/** A tour of a space station from the docking mast to the escape pods. The big thing is the hub: a 60 m wheel full of turning machinery. */
export function station() {
  const b = new TrackBuilder({ id: 'station', name: 'Airlock', blurb: 'Mind the doors. The doors will not mind you.', theme: 'space', parTime: 172 });
  let t = b.start(flat(6.5, 14), 640);
  t = section(t, 'mast').straight(40, pipe(3.6, 5.5, 17)).pad(12, 10, -3, 3, 28, 30).straight(12, { slope: 0 }).loop(6, 8).straight(16, { slope: 8 });
  t = airlock(t, 'door-one');
  // solar panels: open-sided boards, each tilted the other way
  for (let i = 0; i < 6; i++) { const k = i % 2 ? 1 : -1; t = t.gap(3, 2.4, 'panel' + (i + 1), { slope: 9, style: 'glass', right: k * 2, shape: { R: 90, left: 7.5, right: 7.5, bank: k * 5, railL: k < 0 ? 1.2 : 0.2, railR: k > 0 ? 1.2 : 0.2 } }).straight(27); if (i % 3 === 1) t.bumper(12, -k * 2, 1.2); if (i % 3 === 2) t.spinner(12, k * 2.5, 3, 1.6); }
  t = sweep(t, 'elbow', 90, 32, 57, { slope: 8, style: 'main' });
  // outside or inside: a skinny girder in the solar wind, or a longer tube
  t = section(t, 'hatch').straight(44, flat(5, 9)).wind(40, 24, -5.2, 1, 5).bumper(12, 2.6, 1);
  const [l, r] = fork(t, ['girder', 'crawlway'], 5, ['alt', 'glass']);
  esses(l, -34, 40, 44, 10, 18); l.wind(90, 40, 3);
  r.straight(16, { R: 3.2, left: 6.4, right: 6.4, railL: 0.5, railR: 0.5 }).turn(44, 28).straight(20).turn(-88, 26).pad(30, 8, -2, 2, 22, 27).straight(20).turn(44, 28);
  t = merge(l, r, -1, 'truss').straight(14);
  t = airlock(t, 'door-two', 1);
  // cargo bay: pinball, with everybody let in at once  t = section(t, 'cargo').straight(90, flat(11, 12, 2.2));
  t.bumper(76, -4, 1.6).bumper(76, 4.5, 1.6).slider(62, 0, 1.2, 6, 1.3).bumper(48, 3.4, 1.5).bumper(44, -7, 1.6).bumper(44, 8, 1.4).flipper(26, -10.6, 7, 25, 4.6).flipper(26, 10.6, 7, 155, -4.6).turntable(10, 4.5, 3, -6);  // reactor: control rods in a tight spiral
  t = funnel(section(t, 'reactor', 'alt').straight(14, pipe(7, 7, 9)), -1, 26, 15, 1.6, { slope: 10, R: 6.5, wall: 9, inner: 4.5, bank: 18, lead: true });
  for (let i = 0; i < 6; i++) t.piston(190 - i * 26, i % 2 ? 1.5 : -2, 0.9, 1.5, 2, i * 1.3);
  t = mortar(section(t, 'pod-one').straight(18, flat(6, 6)), 'catch-one', { fwd: 28, up: 16, down: 14, before: 8, half: 10 }).bounce(14, 5, 1, 9, 7).turntable(12, 4, -4, 5);
  // ---- the hub
  t = funnel(section(t, 'hub', 'metal').straight(20, pipe(14, 10, 7)), 1, 62, 60, 1.27, { slope: 6.5, R: 14, wall: 15, inner: 9, bank: 11, lead: true, planet: [34, 8], dip: [2, 7.5] });
  const L = t.length, at = (s: number) => L - s;
  t.windmill(at(60), -1, 6, 0.9).spinner(at(110), -5, 3.6, 1.5).windmill(at(200), -1, 6, -1.1).pad(at(235), 10, -9, -4, 24, 32).spinner(at(275), -6.5, 3.2, 1.7).windmill(at(320), -1, 6, 1.2).bumper(at(355), -8.5, 1.4).belt(at(168), 16, 0, 9, 31, 14).pad(at(390), 10, -9, -4, 24, 32).spinner(at(430), -6, 3.6, 1.8).windmill(at(480), -1, 6, -1.2).pad(at(540), 10, -8, -2, 24, 30).bounce(at(585), 5, -4, 3, 6);
  t = section(t, 'spoke').straight(40, flat(8, 10)).windmill(18, 0, 6.5, 1.3);
  // array two: panels that fold away
  t = section(t, 'array', 'glass').straight(110, flat(10, 9, 1.6));
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) { const x = -6.6 + k * 6.6 + (i % 4 < 2 ? 2 : -2); if ((i + k) % 2 === 0 && i < 5) t.trap(100 - i * 16, 9, x - 1.9, x + 1.9, 3.2, (i * 0.31 + k * 0.4 + 0.45) % 1); else if (k === 1) t.belt(100 - i * 16, 9, x - 3, x + 3, 26, 14); }
  t = sweep(t, 'gangway', -100, 34, 63, { slope: 8, style: 'main' }).pad(84, 8, -3, 3, 20, 22).hammer(42, -0.5, 1, 2.6, 1.8).turntable(12, 3.5, 0, 5);
  t = airlock(t, 'door-three', 2);
  // the dish: outwards, ring over ring
  t = funnel(section(t, 'dish', 'alt').straight(18, pipe(7, 7.5, 8)), -1, 24, 50, 1.6, { slope: 7, R: 7.5, wall: 7.4, inner: 5, bank: 15 });
  t.pad(374, 8, -4, 4, 20, 22).bounce(338, 5, -4, 1, 5).hammer(300, 0, 1.2, 4, 1.8).pad(240, 9, -2, 4, 22, 25).bounce(190, 5, -3, 3, 7).hammer(130, 0, 1.2, 4, 2).pad(70, 9, -2, 4, 22, 25);
  // coolant pipe
  t = section(t, 'coolant', 'glass').straight(20, { R: 3.4, left: 10.7, right: 10.7, bank: 0, slope: 24, railL: 0, railR: 0 }, 20).turn(480, 24, { slope: 11 }).piston(70, 0, 1, 1.5, 2.2).straight(24, { slope: 10 });
  t = stairs(t, 'module', 6, 13, 2.2, flat(7, 7, 1.6), { gap: 3, each: (s, i) => { if (i % 2) s.slider(5, 0, 0.9, 4, 1.7, i); } });
  // ---- escape pods: two volleys and a long fall home
  t = mortar(section(t, 'pod-two').straight(20, flat(6, 6)), 'catch-two', { fwd: 26, up: 17, down: 10, before: 4, half: 10, len: 30 }).bounce(18, 5, -8, -1, 6).turntable(14, 5, 5, 4);
  t = mortar(t, 'reentry', { fwd: 30, up: 14, down: 26, before: 8, half: 10, slope: 24, len: 50 });
  t = section(t, 'burn').straight(60, pipe(6, 6, 20)).pad(40, 10, -4, 4, 26, 38).straight(30, { slope: 8 });
  t = section(t, 'end').straight(70, flat(9, 8)).bumper(52, -4, 1.5).bumper(38, 4, 1.5).flipper(18, -8.4, 5.4, 25, 5).flipper(8, 8.4, 5.4, 155, -5).straight(60, flat(7, -1));
  return withShortcuts(b.finish(t, 46), [{ ribbon: 'hub', side: -1, s0: 146, s1: 178 }]);
}
