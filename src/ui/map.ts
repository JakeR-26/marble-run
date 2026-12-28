import type { ThemeId } from '../types.ts';
import { LIVERIES } from '../render/liveries.ts';
import type { TrackCard } from '../track/tracks/catalog.ts';

/** Flat colours for the little track maps: ground, track edge, track. */
export const MAP: Record<ThemeId, { bg: string; edge: string; road: string; alt: string }> = {
  toybox: { bg: '#2f9e4f', edge: '#1c6b33', road: '#ffc61a', alt: '#ffffff' },
  candy: { bg: '#f57bab', edge: '#c23f78', road: '#ffffff', alt: '#ffe14d' },
  volcano: { bg: '#4a2331', edge: '#25101a', road: '#ff7a1f', alt: '#ffc61a' },
  neon: { bg: '#131a3a', edge: '#070b1f', road: '#22d3c5', alt: '#ff4f8b' },
  sky: { bg: '#5bb8f0', edge: '#2a82bd', road: '#ffffff', alt: '#ffc61a' },
  snow: { bg: '#a9d8f5', edge: '#5f9cc8', road: '#ffffff', alt: '#ff6a3d' },
  beach: { bg: '#f2cf7d', edge: '#c79a45', road: '#ffffff', alt: '#1f9fd8' },
  castle: { bg: '#6d7f94', edge: '#434f60', road: '#ffd34a', alt: '#e2483d' },
  space: { bg: '#241b4d', edge: '#110b2b', road: '#ffb52e', alt: '#6fe3ff' },
  jungle: { bg: '#1f7a4a', edge: '#0f4a2c', road: '#ffcf3f', alt: '#ffffff' },
};
const drawn = new WeakMap<HTMLCanvasElement, string>();
/** Top-down map from the catalogue's polylines, turned a quarter if that fills the canvas better. Does nothing if the canvas shows this track already. */
export function drawMap(cv: HTMLCanvasElement, t: TrackCard | null) {
  const id = t?.id ?? ''; if (drawn.get(cv) === id) return; drawn.set(cv, id);
  const g = cv.getContext('2d')!, W = cv.width, H = cv.height; g.fillStyle = t ? MAP[t.theme].bg : '#c3cee3'; g.fillRect(0, 0, W, H); if (!t || !t.map.lines.length) return;
  const l = LIVERIES[t.id], hue = (x: string, i: number) => '#' + x.split(' ')[i], c = l ? { road: hue(l.road, l.trip ? 1 : 0), edge: hue(l.rail, 0) } : MAP[t.theme], { w: mw, h: mh, lines } = t.map, turn = mw > mh !== W > H, w = turn ? mh : mw, d = turn ? mw : mh, pad = Math.min(W, H) * 0.15, k = Math.min((W - pad * 2) / Math.max(1, w), (H - pad * 2) / Math.max(1, d));
  const X = (x: number, y: number) => W / 2 + (turn ? mh / 2 - y : x - mw / 2) * k, Y = (x: number, y: number) => H / 2 + (turn ? x - mw / 2 : y - mh / 2) * k;
  const lw = Math.max(H * 0.028, Math.min(H * 0.05, 26 * k)); g.lineJoin = 'round';
  // from the finish back to the start: the run goes downhill, so earlier parts cross over later ones
  for (let l = lines.length - 1; l >= 0; l--) {
    const p = lines[l], n = p.length >> 1, x = (i: number) => X(p[i * 2], p[i * 2 + 1]), y = (i: number) => Y(p[i * 2], p[i * 2 + 1]), hx = (i: number) => (x(i) + x(i + 1)) / 2, hy = (i: number) => (y(i) + y(i + 1)) / 2;
    for (let b = n - 1; b > 0; b -= 3) { const a = Math.max(0, b - 3), end = b === n - 1; g.beginPath();
      if (a) g.moveTo(hx(a), hy(a)); else g.moveTo(x(0), y(0));
      for (let i = a + 1; i <= b; i++) if (i === n - 1) g.lineTo(x(i), y(i)); else g.quadraticCurveTo(x(i), y(i), hx(i), hy(i));
      g.lineCap = 'butt'; g.strokeStyle = c.edge; g.lineWidth = lw * 1.8; g.stroke(); g.lineCap = end || !a ? 'butt' : 'round'; g.strokeStyle = c.road; g.lineWidth = lw; g.stroke(); }
  }
  const s = lines[0], sx = X(s[0], s[1]), sy = Y(s[0], s[1]), dot = (a: string, r: number) => { g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fillStyle = a; g.fill(); }; dot('#fff', lw * 1.3); dot('#0f8a45', lw * 0.88);
  // the last ribbon carries the finish line, with some 45 m of run-out behind it
  const e = lines[lines.length - 1], j = Math.max(0, (e.length >> 1) - 4) * 2, ex = X(e[j], e[j + 1]), ey = Y(e[j], e[j + 1]), q = lw * 0.66; g.fillStyle = '#fff'; g.fillRect(ex - q * 2.4, ey - q * 2.4, q * 4.8, q * 4.8);
  for (let i = 0; i < 4; i++) for (let m = 0; m < 4; m++) if ((i + m) % 2) { g.fillStyle = '#16204a'; g.fillRect(ex - q * 2 + i * q, ey - q * 2 + m * q, q, q); }
}
