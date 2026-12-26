import { TrackBuilder } from '../builder.ts';
import { fork, lap, merge, section, sweep } from './parts.ts';
import { withShortcuts } from './shortcuts.ts';
import { scatter, stairs, wide } from './lib/shore.ts';
import { portcullis, resetWalls, volley } from './lib/keep.ts';

/** March on the castle, down the planks, along the battlements, and then the whole pack is fired over the walls three times. */
export function siege() {
  resetWalls();
  const b = new TrackBuilder({ id: 'siege', name: 'Siege Mentality', blurb: 'The drawbridge was up, so somebody suggested the catapult. Nobody suggested landing.', theme: 'castle', parTime: 135 });
  let t = b.start({ slope: 12, left: 6, right: 6 }, 420, 'wood');

  // the road there: ruts on one side, planks on the other, then a fence of stakes
  t.straight(40, { ...wide(6.5), slope: 9 }).mud(30, 12, -6.5, -1, 11).pad(30, 8, 1.5, 5).mud(12, 10, 1, 6.5, 11);
  t = section(t, 'stakes', 'wood').straight(56, { ...wide(7.5, 1.7), slope: 11 });
  scatter(46, 5, 7, 4, (s, x) => t.peg(s, x, 0.45, 2));
  t = sweep(t, 'ditch', 110, 44, 52, { slope: 8, wide: 5 }).pad(64, 7, 1.5, 4.4, 20, 25);

  // the battering rams
  t = section(t, 'rams', 'wood').straight(66, { ...wide(6.5, 1.7), slope: 10 });
  for (let i = 0; i < 3; i++) t.hammer(52 - i * 18, 0, 1.1, 5, 1.7 + i * 0.2, i * 1.4);
  t = stairs(t, 'plank', 5, { tread: 9, rise: 1.5, slope: 5, shape: { left: 5.5, right: 5.5, railL: 1.6, railR: 1.6 }, styles: ['wood', 'main'] });
  t = portcullis(section(t, 'barbican').straight(30, { ...wide(5.5), slope: 9 }), 5.5, 1.4);

  // along the wall top, round the corner tower, along the next wall
  t = section(t, 'parapet', 'main').straight(60, { ...wide(5), R: 15, railL: 0, railR: 0, slope: 8 }, 8).spinner(34, 0, 2.4, 1.7).slider(12, 0, 0.8, 2, 1.8);
  t = lap(t, 'drum', 1, 24, 56, { slope: 8, exit: 11, out: 56 });
  b.turtles.at(-3)!.pad(44, 7, -2.6, 0.4, 20, 24);
  b.turtles.at(-2)!.pad(70, 8, -3.6, -1, 22, 25).hammer(44, 0, 0.9, 4, 2);
  t.piston(34, -5.5, 1.1, 0.8, 2.2).piston(34, 0, 1.1, 0.8, 2.2, 2).piston(34, 5.5, 1.1, 0.8, 2.2, 4).piston(22, -3, 1.1, 0.8, 2.2, 1).piston(22, 3, 1.1, 0.8, 2.2, 3);
  t = section(t, 'oil', 'alt').straight(56, { ...wide(6), slope: 10 }).mud(46, 14, -6, 0.5, 8).mud(24, 14, -0.5, 6, 8).pad(24, 8, -5, -2, 24, 28);
  t = sweep(t, 'bastion', 120, 42, 52, { slope: 8 }).hammer(84, 0, 0.8, 4, -1.9).pad(46, 8, -3.8, -1.2, 22, 26);

  // the battery. Volley one: over the outer wall
  t = section(t, 'camp', 'wood').straight(21, { ...wide(6), slope: 10 });
  t = volley(t, 'outer', { fwd: 26, up: 17, down: 12, half: 9, len: 44, slope: 12, walls: [24] });
  scatter(20, 2, 7, 3, (s, x) => t.peg(s, x, 0.7, 2));
  t = section(t, 'outerYard').turn(60, 34, { ...wide(6), slope: 9 }).straight(12).slider(18, 0, 0.9, 4, 1.8);
  // volley two: higher
  t = volley(t, 'inner', { fwd: 28, up: 20, down: 15, half: 9, len: 46, slope: 12, style: 'main', walls: [30] });
  t.hammer(24, 0, 1, 6, 1.8).peg(4, -3, 0.7, 2).peg(4, 3, 0.7, 2);
  t = section(t, 'innerYard').turn(70, 34, { ...wide(6), slope: 9 }).straight(10).piston(20, -3.2, 1, 1, 2.3).piston(20, 0, 1, 1, 2.3, 2).piston(20, 3.2, 1, 1, 2.3, 4);
  // volley three: over the lot
  t = volley(t, 'keep', { fwd: 34, up: 29, down: 32, half: 11, len: 62, slope: 16, walls: [28, 58], span: 40 });
  scatter(30, 3, 9, 3, (s, x, k) => (k === 3 || k === 4 ? t.bumper(s, x, 1.1, 1.4) : t.peg(s, x, 0.7, 2)));

  // down the back stairs of the keep, and through the wheel
  t = sweep(t, 'postern', 130, 38, 68, { slope: 8 }).mud(94, 9, 0.6, 3, 13).hammer(44, 0, 0.8, 4, 2.1);
  t = section(t, 'chute', 'metal').straight(30, { R: 2.8, left: 4.2, right: 4.2, railL: 0, railR: 0, bank: 0, slope: 24 }, 12).straight(12, { slope: 0 }).pad(11, 10, -3, 3, 30, 29);
  t = section(t, 'wheel', 'metal').loop(5.5, 5);

  // the drawbridge has seen better days
  t = section(t, 'drawbridge', 'wood').straight(18, { ...wide(3), R: 4, slope: 4 }).straight(16, { ...wide(6), slope: 7 }).straight(56, { slope: 9 });
  for (let i = 0; i < 4; i++) t.trap(50 - i * 13, 7, i % 2 ? 0.3 : -6, i % 2 ? 6 : -0.3, 2.8, i * 0.27);
  t.straight(14, wide(5));
  const [l, r] = fork(t, ['guard', 'sewer'], 5, ['main', 'glass']);
  l.turn(-40, 28, { R: 12, left: 3, right: 3, railL: 0.7, railR: 0.7, slope: 9 }).straight(18).swing(8, 3, 1.8).turn(80, 28).straight(18).swing(8, 3, 1.8, 2).turn(-40, 28);
  r.straight(8, { R: 2.6, left: 3.6, right: 3.6, railL: 1, railR: 1 }).turn(46, 26, { R: 2.4, left: 7.6, right: 7.6, railL: 0, railR: 0, slope: 9 }).straight(6).turn(-92, 26).straight(6).turn(46, 26);
  t = merge(l, r, -1, 'yard').straight(24, { slope: 8 });

  // three portcullises between you and the throne
  t = portcullis(section(t, 'gate1', 'main').straight(24, { ...wide(6), slope: 10 }), 6, 1.5, 0);
  t = portcullis(section(t, 'gate2', 'alt').straight(30, { ...wide(6), slope: 10 }), 6, 1.5, 2);
  t.windmill(18, 0, 4, 1.6);
  t = section(t, 'throne').straight(34, { ...wide(5.5), slope: 7 }).straight(38, { slope: 1 }).straight(16, { slope: -4 });
  return withShortcuts(b.finish(t, 46), [{ ribbon: 'drum', side: -1, s0: 26, s1: 41 }]);
}
