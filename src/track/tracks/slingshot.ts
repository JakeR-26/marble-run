import { TrackBuilder } from '../builder.ts';
import { fork, section } from './parts.ts';
import { between, flat, funnel, join, mortar, pipe, planet, sling } from './lib/t6.ts';
import { withShortcuts } from './shortcuts.ts';

/** Six planets. Swing round each one on the inside of a big banked bowl, get thrown across nothing at the next. */
export function slingshot() {
  const b = new TrackBuilder({ id: 'slingshot', name: 'Slingshot', blurb: 'Gravity assist, if you are generous about the word assist.', theme: 'space', parTime: 101 });
  let t = b.start(flat(6, 14), 330);
  t = sling(t, 'moonfall', { gap: 15, down: 6 });
  // the moon: craters that bounce
  t = funnel(section(t, 'moon', 'alt'), -1, 27, 27, 0.78, { slope: 8, R: 9, wall: 11, inner: 5, bank: 14, lead: true, planet: [13, 6] }).bounce(95, 5, -1, 5, 8).bounce(70, 5, -4, 2, 8).bounce(45, 5, -1, 5, 9);
  t = sling(t, 'marsfall', { gap: 17, down: 7, style: 'main' });
  // mars: dust and wind, and the outer edge is low
  t = funnel(section(t, 'mars'), 1, 32, 30, 0.6, { slope: 9, R: 8, wall: 7.4, inner: 5, bank: 17, lead: true, planet: [15, 6] }).wind(90, 40, -5).mud(45, 26, 0, 6, 9, 10);
  t = sling(t, 'jupiterfall', { gap: 20, down: 9, half: 11, boost: 29, style: 'metal' });
  // jupiter: the big one, once and a quarter round
  t = funnel(section(t, 'jupiter', 'metal'), -1, 46, 44, 1.27, { slope: 7, R: 13, wall: 15, inner: 7, bank: 12, lead: true, planet: [27, 10], dip: [2, 7] });
  for (const [back, x] of [[330, 5], [250, 8], [165, 4], [80, 8]] as const) t.pad(back, 9, x - 3, x + 3, 24, 32);
  t.slider(210, 1, 1, 4, 1.6).slider(120, 1, 1, 4, 1.6, 2);
  t = sling(t, 'saturnfall', { gap: 24, down: 12, half: 12, boost: 30, kick: 10, style: 'main', run: 44, len: 36 }).swing(17, 12, 1.7);
  // saturn: two rings. The inner one is shorter and full of rocks
  t.straight(16, flat(7, 7)); const [a, c] = fork(t, ['a-ring', 'b-ring'], 7, ['glass', 'alt']), ring = pipe(6, 5.5, 8, 0.4);
  planet(c, 1, 32, 16, 6);
  a.turn(-24, 40, { ...ring, bank: -6 }).turn(24, 40, { bank: 6 }).turn(240, 41, { bank: 20, left: 6.5, slope: 7.5 }).pad(150, 9, -3, 2, 24, 28).pad(90, 9, -3, 2, 24, 28).bounce(40, 5, -4, 2, 7);
  c.progScale = 1.27; c.straight(30, { ...ring, slope: 6 }).turn(240, 30, { ...ring, bank: 18, left: 6.5, slope: 9 }).peg(100, -3.2, 0.4).peg(84, 3, 0.4).peg(68, -3.2, 0.4).mud(56, 20, -1, 5, 9, 9).bounce(26, 5, -3, 3, 7);
  t = join([a, c], between(a, c, c.yaw, 46, 6, 8), 'titan', 7, 'main').straight(26, flat(7, 10)).bumper(12, -4.4, 1.2).bumper(12, 4.4, 1.2).turntable(6, 3.5, 0, 6);
  // a neutron star: tighter, faster, tighter
  t = funnel(section(t, 'pulsar', 'alt').straight(16, pipe(7, 7, 8)), -1, 34, 11, 2.4, { slope: 8, slope1: 13, R: 6, wall: 9, inner: 4, bank: 20, lead: true });
  for (const back of [350, 300, 210, 130]) t.hammer(back, 0, 1.1, 3.6, 2.2); for (const back of [255, 170, 60]) t.pad(back, 8, -2, 3, 24, 27); t.bounce(90, 4, -1, 3, 6);
  t = mortar(section(t, 'tangent').straight(20, flat(6, 6)), 'comet', { fwd: 28, up: 15, down: 16, before: 5 }).turntable(24, 5, -3.5, 5).bumper(14, 4.5, 1.2);
  t = section(t, 'end').straight(60, flat(9, 10)).bumper(50, -4, 1.4).bumper(36, 4, 1.4).bumper(22, -3.4, 1.4).straight(56, flat(7, -1));
  return withShortcuts(b.finish(t, 46), [{ ribbon: 'jupiter', side: 1, s0: 90, s1: 120 }]);
}
