import { TrackBuilder } from '../builder.ts';
import { lap, section } from './parts.ts';
import { flat, funnel, mortar, pipe, stairs } from './lib/t6.ts';
import { withShortcuts } from './shortcuts.ts';

/** One enormous funnel: three turns from 80 m wide to nothing, down the hole, through a worm of a tube and out on the other side. */
export function blackhole() {
  const b = new TrackBuilder({ id: 'blackhole', name: 'Event Horizon', blurb: 'Goes round, and round, and then stops going round.', theme: 'space', parTime: 132 });
  let t = b.start(flat(7, 12), 480);
  // debris
  t = section(t, 'debris').straight(76, flat(9, 11));
  t.bumper(62, -4, 1.4).slider(50, 3, 1.1, 3.5, 1.5).bumper(38, 5, 1.4).slider(26, -3, 1.1, 3.5, 1.5, 2).bumper(12, -3, 1.4);
  // two loops, one after the other
  t = section(t, 'warp', 'metal').straight(40, pipe(3.6, 5.5, 20)).pad(12, 10, -3, 3, 30, 31).straight(14, { slope: 0 }).loop(5.5, 7).straight(16, { slope: 2 }).pad(12, 9, -3, 3, 30, 30).loop(5.5, 7).straight(14, { slope: 9 });
  t = section(t, 'lens').turn(85, 36, { ...flat(7, 9, 1.4), bank: 14 }).bumper(36, 3, 1.1).bounce(20, 6, -6, 0, 8);
  // time runs at two speeds, and it keeps changing its mind about which side
  t = section(t, 'dilation').straight(100, flat(8, 7));
  for (let i = 0; i < 4; i++) { const k = i % 2 ? 1 : -1; t.belt(94 - i * 24, 20, k > 0 ? 0.3 : -8, k > 0 ? 8 : -0.3, 30, 14).belt(94 - i * 24, 20, k > 0 ? -8 : 0.3, k > 0 ? -0.3 : 8, 8, 9); }
  // a small well first
  t = lap(t, 'well', -1, 25, 63, { slope: 9, exit: 10, out: 40, lead: 12, style: 'alt' }).bumper(22, 4, 1.3).bumper(12, -4, 1.3);
  b.turtles.at(-2)!.bounce(112, 5, -3, 3, 7).hammer(70, 0, 1.2, 3.6, 1.8).pad(30, 8, -3, 3, 22, 26); b.turtles.at(-3)!.turntable(8, 3, 0, -5);  t = stairs(t, 'rock', 5, 12, 2.2, flat(6.5, 8, 1.4), { gap: 3.2, each: (s, i) => { s.peg(4, i % 2 ? 3 : -3, 0.7, 1.6); } });
  t = section(t, 'approach').straight(16, flat(9, 10)).swing(6, 9, 1.6);
  // ---- the hole
  const pull = { R: 9, wall: 11, inner: 7, bank: 14 };
  // the rim: wide and busy, wind towards the middle, a fast line up the wall
  t = funnel(section(t, 'accretion').straight(20, pipe(12, 9, 8)), 1, 82, 58, 1.05, { slope: 6.5, slope1: 8.5, ...pull, lead: 'in' });
  let L = t.length; const at = (s: number) => L - s;
  t.bumper(at(36), 4.5, 1.3).slider(at(70), -2, 1.3, 4, 1.4).slider(at(100), 3, 1.3, 4, 1.4, 2).wind(at(125), 45, 4).pad(at(180), 10, -8, -4, 26, 32).bumper(at(205), 2, 1.4).bumper(at(225), -5, 1.4).bumper(at(245), 3, 1.4);
  t.swing(at(290), 9, 1.7).bounce(at(330), 6, -2, 4, 8).mud(at(365), 26, 0, 7, 11, 9).pad(at(365), 10, -9, -4, 26, 32).hammer(at(430), -1, 1.4, 5, 1.6).hammer(at(455), -1, 1.4, 5, 1.6, 1.6).turntable(at(505), 4.5, -2, -5);
  t = funnel(section(t, 'photon-ring', 'alt'), 1, 58, 34, 1, { slope: 8.5, slope1: 10.5, ...pull }); L = t.length;
  t.pad(at(20), 10, -7, 0, 24, 30).spinner(at(75), -1, 3.6, 1.7).bounce(at(120), 5, -5, 2, 7).pad(at(150), 10, -7, 0, 24, 31).slider(at(195), -2, 1, 3, 2.2).hammer(at(245), -1, 1.2, 4, 2);
  t = funnel(section(t, 'last-orbit', 'metal'), 1, 34, 12, 1.1, { slope: 10.5, slope1: 15, ...pull }); L = t.length;
  t.pad(at(8), 9, -7, 0, 24, 32).slider(at(55), -3, 0.8, 2.6, 2.4).pad(at(100), 9, -8, 0, 24, 33);
  // over the edge
  t = section(t, 'horizon', 'metal').straight(30, { R: 6, left: 10, right: 10, bank: 0, slope: 27, railL: 0, railR: 0 }, 30).straight(24, { R: 3.4, left: 10.7, right: 10.7, slope: 36 }, 24).straight(40, { slope: 54 }, 40).straight(34, { slope: 12 }, 30);
  t = section(t, 'wormhole', 'glass').straight(8).pad(6, 6, -2, 2, 20, 30).turn(-200, 22, { slope: 12 }).piston(40, 0, 0.9, 1.4, 2.2).turn(200, 22).straight(10, { slope: 0 }).loop(6, 9).straight(16, { slope: 8 });
  // ---- the other side
  t = funnel(section(t, 'white-hole', 'alt').straight(16, pipe(6, 7, 8)), -1, 20, 46, 1.6, { slope: 7, R: 7, wall: 7, inner: 5, bank: 15 }); L = t.length;
  t.pad(at(12), 8, -3, 3, 20, 20).bounce(at(75), 4, -3, 2, 5).hammer(at(125), 0, 1.1, 3.6, 1.9).pad(at(170), 8, -2, 3, 22, 25).slider(at(215), 0, 0.8, 2.6, 1.9).pad(at(290), 8, -2, 3, 22, 24);
  t = mortar(section(t, 'spit').straight(20, flat(6, 6)), 'outside', { fwd: 26, up: 14, down: 14, before: 8 }).bounce(16, 5, 1, 9, 8).turntable(10, 4, -4, 5);
  t = section(t, 'end').straight(56, flat(8, 12)).flipper(36, -7.4, 5, 25, 5).flipper(24, 7.4, 5, 155, -5).bumper(7, 4.5, 1.2).straight(56, flat(7, -1));
  return withShortcuts(b.finish(t, 46), [{ ribbon: 'well', side: 1, s0: 5, s1: 41 }, { ribbon: 'white-hole', side: 1, s0: 20, s1: 50 }]);
}
