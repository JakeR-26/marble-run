import { Run } from './lib/run.ts';

/** A jigsaw nobody finished: floors with pieces out of them, and other floors underneath. */
export function jigsaw() {
  return new Run({ id: 'jigsaw', name: 'One Piece Missing', blurb: 'It is always a bit of sky. Check the dog.', theme: 'toybox', parTime: 91, way: 'LRLRL', nerve: 3, safe: { comeback12: 0.4 } })
    .holes(4, { half: 7, slope: 8 }, (up) => up.pad(58, 8, -3, 3, 20, 25).pad(8, 7, -3, 3, 20, 26))
    .bend(110, 34, { half: 6 }, (t) => t.pad(34, 8, -2, 2, 20, 26).piston(16, 0, 0.9, 1.4, 2))
    .crossing({ n: 3, half: 7, slope: 11 })
    .stairs(5, { half: 6.5, tread: 11, down: 2.2 }, (t) => t.bumper(6, 0, 1.2).pad(4, 4, -2, 2, 18, 22))
    .lap(25, 57, { slope: 10, out: 54 }, (t, under) => { t.trap(40, 9, -9, -1, 2.8).trap(26, 9, 1, 9, 2.8, 0.5); under.pad(100, 9, -2, 2, 22, 27).hammer(50, 0, 0.9, 3, 1.8); })
    .terraces(3, { half: 7, len: 48 }, (t, i) => { t.trap(36, 9, i % 2 ? 0.5 : -7, i % 2 ? 7 : -0.5, 2.8, i * 0.3).pad(16, 8, -3, 3, 20, 25); if (i === 1) t.slider(24, 0, 0.9, 4, 1.7); })
    .flags(4, 7.5, 2.8, { slope: 9.5 })
    .tube(100, 36, (t) => t.pad(90, 10, -3, 3, 22, 28).pad(40, 10, -3, 3, 22, 28), { waves: 2, slope: 12 })
    .holes(5, { half: 7.5, share: 0.6, slope: 8.5, style: 'wood', low: 'metal' }, (up, low) => { up.pad(70, 8, -3, 3, 22, 27).pad(8, 7, -4, 4, 22, 27); low.slider(70, 0, 1, 5, 1.7).slider(40, 0, 1, 5, -1.7); })
    .comeback(22, 10.5, (t) => t.pad(130, 9, -2, 2, 20, 26).slider(80, 0, 0.9, 2.8, 1.9).pad(36, 9, -2, 2, 20, 26))
    .stones(5)
    .finish([{ ribbon: 'lap5', side: -1, s0: 10, s1: 41 }, { ribbon: 'lap5', side: -1, s0: -1, s1: 41 }]);
}
