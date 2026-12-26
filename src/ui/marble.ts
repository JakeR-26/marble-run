import type { HatId, MarbleLook, ModelMesh, SizeId, Skin } from '../types.ts';
import { MARBLE_R } from '../types.ts';
import { makeSkin } from '../render/skins.ts';
import { hatModels } from '../render/hats.ts';

/** Small marble portraits on 2D canvases: ray-free per-pixel sphere, plus the hat as a painter-sorted flat projection. */
interface Ball { px: number; r: number; cy: number; n: Float32Array; cover: Float32Array; shade: Float32Array; spec: Float32Array; img: ImageData; out: Uint32Array; cv: HTMLCanvasElement; cx: CanvasRenderingContext2D }
const balls = new Map<number, Ball>();
const HAT_TILT = 0.24; // camera looks down on the marble a little

/** The canvas is square; the marble takes 60% of it, sitting low so there is headroom for the hat. */
function ball(px: number): Ball {
  let b = balls.get(px); if (b) return b;
  const r = px * 0.3, cy = px * 0.67, n = new Float32Array(px * px * 3), cover = new Float32Array(px * px), shade = new Float32Array(px * px), spec = new Float32Array(px * px);
  const cv = document.createElement('canvas'); cv.width = cv.height = px; const cx = cv.getContext('2d')!, img = cx.createImageData(px, px);
  const lx = -0.45, ly = 0.72, lz = 0.53;
  for (let j = 0, o = 0; j < px; j++) for (let i = 0; i < px; i++, o++) {
    let x = (i + 0.5 - px / 2) / r, y = (cy - j - 0.5) / r; const d = Math.hypot(x, y);
    cover[o] = Math.max(0, Math.min(1, (1 - d) * r + 0.5)); if (!cover[o]) continue;
    if (d > 0.999) { x *= 0.999 / d; y *= 0.999 / d; }
    const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)); n[o * 3] = x; n[o * 3 + 1] = y; n[o * 3 + 2] = z;
    const l = x * lx + y * ly + z * lz; shade[o] = 0.6 + 0.48 * Math.max(0, l * 0.75 + 0.25) - 0.16 * Math.max(0, 0.45 - z);
    // window-shaped highlight, like on a printed toy box
    const hx = (x + 0.36) * 0.8 + (y - 0.5) * 0.6, hy = (y - 0.5) * 0.8 - (x + 0.36) * 0.6, e = Math.hypot(hx / 0.2, hy / 0.11); spec[o] = Math.max(0, Math.min(1, (1 - e) * r * 0.12));
  }
  b = { px, r, cy, n, cover, shade, spec, img, out: new Uint32Array(img.data.buffer), cv, cx }; balls.set(px, b); return b;
}

function paintBall(b: Ball, skin: Skin, yaw: number, pitch: number) {
  const { n, cover, shade, spec, out, px } = b, S = skin.size, W = S * 2, P = skin.pixels, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const gl = skin.gloss, metal = skin.metal, glass = skin.glass, kU = W / (2 * Math.PI), kV = S / Math.PI;
  for (let o = 0, k = 0; o < px * px; o++, k += 3) {
    const c = cover[o]; if (!c) { out[o] = 0; continue; }
    const x = n[k], y0 = n[k + 1], z0 = n[k + 2], y = y0 * cp + z0 * sp, z1 = z0 * cp - y0 * sp, X = x * cy - z1 * sy, Z = x * sy + z1 * cy;
    let u = Math.atan2(X, Z) * kU + S - 0.5, v = Math.acos(y > 1 ? 1 : y < -1 ? -1 : y) * kV - 0.5; if (u < 0) u += W; if (v < 0) v = 0; else if (v > S - 1.001) v = S - 1.001;
    const i0 = u | 0, j0 = v | 0, fu = u - i0, fv = v - j0, i1 = i0 + 1 >= W ? 0 : i0 + 1, a = (j0 * W + i0) * 4, b2 = (j0 * W + i1) * 4, c2 = a + W * 4, d2 = b2 + W * 4, wa = (1 - fu) * (1 - fv), wb = fu * (1 - fv), wc = (1 - fu) * fv, wd = fu * fv; // bilinear, or big marbles look like knitwear
    let l = shade[o], add = spec[o] * gl * 235;
    if (metal) { const m = y0 * 0.75 + z0 * 0.25; l *= m > 0.02 ? 0.92 + 0.42 * m : 0.68 - 0.3 * m; }
    if (glass) add += 70 * glass * Math.max(0, (-y0 - 0.1) * (1 - z0)); // light pooled at the bottom of clear glass
    const r = (P[a] * wa + P[b2] * wb + P[c2] * wc + P[d2] * wd) * l + add, g = (P[a + 1] * wa + P[b2 + 1] * wb + P[c2 + 1] * wc + P[d2 + 1] * wd) * l + add, bl = (P[a + 2] * wa + P[b2 + 2] * wb + P[c2 + 2] * wc + P[d2 + 2] * wd) * l + add;
    out[o] = ((c * 255) << 24) | ((bl > 255 ? 255 : bl) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);
  }
  b.cx.putImageData(b.img, 0, 0);
}

let hats: ReturnType<typeof hatModels> | null = null;
function hatMesh(id: HatId): ModelMesh | null { if (id === 'none') return null; hats ??= hatModels(); return hats.models[hats.index(id)] ?? null; }

function paintHat(ctx: CanvasRenderingContext2D, b: Ball, m: ModelMesh, yaw: number, front: boolean, k: number) {
  const n = m.idx.length / 3, cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(HAT_TILT), st = Math.sin(HAT_TILT), s = (b.r / MARBLE_R) * k, ox = (b.px / 2) * k, oy = b.cy * k;
  const V = new Float32Array((m.pos.length / 3) * 3);
  for (let i = 0; i < V.length; i += 3) { const x = m.pos[i] * cy + m.pos[i + 2] * sy, z = -m.pos[i] * sy + m.pos[i + 2] * cy, y = m.pos[i + 1]; V[i] = x; V[i + 1] = y * ct - z * st; V[i + 2] = y * st + z * ct; }
  const tri: [number, number][] = [], X = (a: number, c: number, e: number) => (V[c] - V[a]) * (V[e + 1] - V[a + 1]) - (V[c + 1] - V[a + 1]) * (V[e] - V[a]);
  for (let t = 0; t < n; t++) {
    const p = m.idx[t * 3] * 3, q = m.idx[t * 3 + 1] * 3, r = m.idx[t * 3 + 2] * 3; if (X(p, q, r) < 0) continue; // faces away
    const x = (V[p] + V[q] + V[r]) / 3, y = (V[p + 1] + V[q + 1] + V[r + 1]) / 3, z = (V[p + 2] + V[q + 2] + V[r + 2]) / 3;
    const d = MARBLE_R * MARBLE_R - x * x - y * y, vis = d > 0 ? z > Math.sqrt(d) - 0.07 : z > 0; if (vis === front) tri.push([z, t]);
  }
  tri.sort((a, c) => a[0] - c[0]); ctx.lineWidth = 0.8 * k; ctx.lineJoin = 'round';
  for (const [, t] of tri) {
    const i = m.idx[t * 3], j = m.idx[t * 3 + 1], l = m.idx[t * 3 + 2], c = m.col, a3 = (ch: number) => Math.round((c[i * 4 + ch] + c[j * 4 + ch] + c[l * 4 + ch]) / 3);
    ctx.fillStyle = ctx.strokeStyle = `rgb(${a3(0)},${a3(1)},${a3(2)})`; ctx.globalAlpha = a3(3) / 255;
    ctx.beginPath(); ctx.moveTo(ox + V[i * 3] * s, oy - V[i * 3 + 1] * s); ctx.lineTo(ox + V[j * 3] * s, oy - V[j * 3 + 1] * s); ctx.lineTo(ox + V[l * 3] * s, oy - V[l * 3 + 1] * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** How large each size is drawn, next to a medium one. */
const SHOWN: Record<SizeId, number> = { small: 0.86, medium: 1, large: 1.15 };
export function drawMarble(cv: HTMLCanvasElement, skin: Skin, hat: HatId, size: SizeId, yaw: number, pitch: number, hatYaw: number, ballPx = cv.width) {
  const ctx = cv.getContext('2d')!, b = ball(ballPx), m = hatMesh(hat), k = cv.width / ballPx; ctx.clearRect(0, 0, cv.width, cv.height);
  // tall and wide hats: draw everything a little smaller, so that they fit
  let wide = 0.5, top = 0.5; if (m) for (let i = 0; i < m.pos.length; i += 3) { wide = Math.max(wide, Math.hypot(m.pos[i], m.pos[i + 2])); top = Math.max(top, m.pos[i + 1]); }
  const f = Math.min(SHOWN[size], 1.12 / (top + 0.08), 0.82 / wide); ctx.save(); ctx.translate((cv.width / 2) * (1 - f), cv.height * 0.94 * (1 - f)); ctx.scale(f, f);
  if (m) paintHat(ctx, b, m, hatYaw, false, k);
  paintBall(b, skin, yaw, pitch); ctx.drawImage(b.cv, 0, 0, cv.width, cv.height);
  if (m) paintHat(ctx, b, m, hatYaw, true, k);
  ctx.restore();
}

let lastKey = '', lastSkin: Skin | null = null; // a row of hats shares one skin
function smallSkin(l: MarbleLook) { const k = l.a + l.b + l.c + l.pattern + l.finish; if (k !== lastKey || !lastSkin) { lastKey = k; lastSkin = makeSkin(l, 72); } return lastSkin; }
const key = (l: MarbleLook) => l.a + l.b + l.c + l.pattern + l.finish + l.hat + l.size;
const drawn = new WeakMap<HTMLCanvasElement, string>();
/** Still portrait. Skips the work when this canvas already shows the same look. */
export function thumb(cv: HTMLCanvasElement, look: MarbleLook) {
  const k = key(look); if (drawn.get(cv) === k) return; drawn.set(cv, k);
  drawMarble(cv, smallSkin(look), look.hat, look.size, -0.35, 0.18, -0.45);
}
export function thumbCanvas(px: number) { const c = document.createElement('canvas'); c.width = c.height = px; c.className = 'mb'; c.setAttribute('aria-hidden', 'true'); return c; }

/** Live preview that turns by itself and can be spun by dragging. Runs only between start() and stop(). */
export class Spinner {
  readonly el: HTMLCanvasElement; private skin: Skin | null = null; private look: MarbleLook | null = null; private yaw = -0.4; private pitch = 0.15; private vy = 0.6; private vp = 0; private drag = false; private raf = 0; private last = 0; private px: number; private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  constructor(cssPx: number) {
    this.px = 320; const c = (this.el = thumbCanvas(640)); c.style.setProperty('--s', String(cssPx)); c.classList.add('spin'); let x = 0, y = 0, t = 0;
    c.addEventListener('pointerdown', (e) => { this.drag = true; x = e.clientX; y = e.clientY; t = e.timeStamp; this.vy = this.vp = 0; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (!this.drag) return; const k = 3.33 / c.clientWidth, dx = (e.clientX - x) * k, dy = (e.clientY - y) * k, dt = Math.max(8, e.timeStamp - t) / 1000; this.yaw += dx; this.pitch += dy; this.vy = Math.max(-9, Math.min(9, dx / dt)); this.vp = Math.max(-9, Math.min(9, dy / dt)); x = e.clientX; y = e.clientY; t = e.timeStamp; this.still = false; });
    const up = () => { this.drag = false; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  set(look: MarbleLook) { this.look = look; this.skin = null; if (!this.raf) this.paint(); }
  private paint() { if (!this.look) return; this.skin ??= makeSkin(this.look, 160); drawMarble(this.el, this.skin, this.look.hat, this.look.size, this.yaw, this.pitch, this.yaw * 0.5, this.px); }
  start() { if (this.raf) return; this.last = 0; this.paint(); const f = (now: number) => { this.raf = requestAnimationFrame(f); const dt = (now - this.last) / 1000; if (dt < 0.03) return; this.last = now; if (!this.drag) this.step(Math.min(dt, 0.1)); if (this.still && this.skin) return; this.paint(); }; this.raf = requestAnimationFrame(f); }
  private step(dt: number) { const e = Math.exp(-dt * 1.6); this.vy = 0.6 + (this.vy - 0.6) * e; this.vp *= e; this.yaw += this.vy * dt; this.pitch += this.vp * dt; this.pitch += (0.15 - this.pitch) * (1 - Math.exp(-dt * 0.5)); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
}
