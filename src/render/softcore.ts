/**
 * Pixel core of the software renderer: draws a Frame into plain typed arrays. No DOM, so it also runs in node.
 *
 * Fog matches the GL renderer: f = clamp((dist - fogNear) / (fogFar - fogNear), 0, 1), dist = eye to vertex, per vertex.
 * Depth buffer holds 1/w (bigger = nearer, 0 = nothing drawn: sky). Colours are packed ABGR, i.e. ImageData order.
 */
import type { Frame, MarbleDraw, MeshChunk, ModelDraw, ModelMesh, SceneTheme, Skin } from '../types.ts';
import { frustumPlanes, mul } from './math.ts';

const ST = 8; // floats per transformed vertex: x, y, 1/w, r, g, b, a, unused. Behind the near plane x,y,1/w hold X,Y,w undivided
const NEAR = 16; // outcode bit
const BACK = 0.8; // brightness of a face seen from behind
const OPAQUE = 250; // alpha from which a triangle is drawn solid
const SKY_N = 1024, REFL_N = 256, SPEC_N = 1024;
const OCT = 256; // side of the largest octahedral skin map
const ALPHA = 0xff000000 | 0;

interface SkinMap { levels: Int32Array[]; sizes: number[]; gloss: number; metal: number; glass: number }

export class SoftCore {
  w = 0; h = 0;
  color: Int32Array = new Int32Array(0); z = new Float32Array(0);
  /** Smooth the outlines of the track and props. Costs about 2 ms at 640x360. */
  aa = true;
  stats = { chunks: 0, tris: 0 };
  private edge = new Uint8Array(0); private runsH = new Int32Array(0); private runsV = new Int32Array(0);

  private theme: SceneTheme = { skyTop: [0.3, 0.6, 0.95], skyHorizon: [0.8, 0.92, 1], skyBottom: [0.6, 0.8, 0.9], fog: [0.8, 0.92, 1], fogNear: 60, fogFar: 260, sun: [0.4, 0.8, 0.45], ambient: 0.5 };
  private chunks: MeshChunk[] = [];
  private order = new Int32Array(0); private dist = new Float64Array(0);
  private models: ModelMesh[] = []; private modelSee: boolean[] = [];
  private skins: SkinMap[] = [];
  private sky = new Int32Array(SKY_N + 1); private refl = new Float32Array((REFL_N + 1) * 3);
  private spec = Float32Array.from({ length: SPEC_N + 1 }, (_, i) => 1.5 * smoothstep(0.955, 0.985, i / SPEC_N) + 0.22 * Math.pow(i / SPEC_N, 8)); // sun glint and its glow

  private V = new Float32Array(ST * 8); private code = new Uint8Array(8); private spare = 0; // spare: first of 4 clip vertices
  private planes = new Float32Array(24); private mvp = new Float32Array(16); private mm = new Float32Array(16);
  private near = 0.1; private m = new Float64Array(12); // rows X, Y, W of the world -> pixel matrix
  private mOrder = new Int32Array(64); private mDist = new Float64Array(64);
  private frame!: Frame;

  get sceneTheme() { return this.theme; }

  setScene(theme: SceneTheme, chunks: MeshChunk[]) {
    this.theme = theme; this.chunks = chunks;
    this.order = Int32Array.from(chunks, (_, i) => i); this.dist = new Float64Array(chunks.length);
    this.reserve();
    // sky colour for direction height y (-1..1), channel k; same curve as gl.ts
    const at = (y: number, k: number) => y >= 0 ? lerp(theme.skyHorizon[k], theme.skyTop[k], Math.pow(y, 0.65)) : lerp(theme.skyHorizon[k], theme.skyBottom[k], Math.sqrt(-y));
    for (let i = 0; i <= SKY_N; i++) { const y = (i / SKY_N) * 2 - 1; this.sky[i] = ALPHA | (byte(at(y, 2)) << 16) | (byte(at(y, 1)) << 8) | byte(at(y, 0)); }
    for (let i = 0; i <= REFL_N; i++) for (let k = 0; k < 3; k++) { // what a surface reflecting toward height y sees: sky or floor, linear light
      const y = (i / REFL_N) * 2 - 1, up = lerp(theme.skyHorizon[k], theme.skyTop[k], clamp01(y * 1.25)), down = theme.skyBottom[k] * (0.42 + 0.3 * clamp01(1 + y));
      const e = lerp(down, up, smoothstep(-0.1, 0.06, y)); this.refl[i * 3 + k] = e * e;
    }
  }

  setModels(models: ModelMesh[]) {
    this.models = models;
    this.modelSee = models.map((m) => { for (let i = 3; i < m.col.length; i += 4) if (m.col[i] < OPAQUE) return true; return false; });
    this.reserve();
  }

  setSkins(skins: Skin[]) { this.skins = skins.map(skinMap); }

  resize(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h; const n = w * h;
    this.color = new Int32Array(n); this.z = new Float32Array(n);
    this.edge = new Uint8Array(n); this.runsH = new Int32Array(n); this.runsV = new Int32Array(n);
  }
  /** Draw into someone else's pixels (an ImageData). Must hold w*h entries. */
  target(px: Int32Array) { this.color = px; }

  private reserve() {
    let n = 8;
    for (const c of this.chunks) n = Math.max(n, c.pos.length / 3);
    for (const c of this.models) n = Math.max(n, c.pos.length / 3);
    if (n > this.spare || !this.spare) { this.spare = n; this.V = new Float32Array((n + 4) * ST); this.code = new Uint8Array(n + 4); }
  }

  render(f: Frame) {
    const own = this.theme, hz = f.haze ?? 1; if (hz !== 1) this.theme = { ...own, fogNear: own.fogNear * hz, fogFar: own.fogFar * hz };
    this.draw(f); this.theme = own;
  }
  private draw(f: Frame) {
    this.frame = f;
    this.z.fill(0);
    this.stats.chunks = this.stats.tris = 0;
    const p = f.proj;
    this.near = Math.max(0.02, p[14] / (p[10] - 1));
    frustumPlanes(this.planes, f.viewProj);
    this.sortChunks(f);
    const order = this.order, n = order.length, chunks = this.chunks;
    let seen = 0; while (seen < n && this.dist[order[seen]] < 1e9) seen++;
    for (let i = 0; i < seen; i++) { const c = chunks[order[i]]; if (!c.translucent) this.drawChunk(c, false); }
    for (let i = 0; i < f.shadowCount; i++) this.shadow(f, i * 8);
    for (let i = 0; i < f.modelCount; i++) if (!this.modelSee[f.models[i].model]) this.drawModel(f.models[i], false);
    this.fillSky(f);
    if (this.aa) this.smoothEdges();
    this.sortMarbles(f);
    for (let i = 0; i < f.marbleCount; i++) { const d = f.marbles[this.mOrder[i]]; if (d.alpha >= 0.995) this.marble(f, d); }
    for (let i = seen - 1; i >= 0; i--) { const c = chunks[order[i]]; if (c.translucent) this.drawChunk(c, true); }
    for (let i = 0; i < f.modelCount; i++) if (this.modelSee[f.models[i].model]) this.drawModel(f.models[i], true);
    for (let i = 0; i < f.marbleCount; i++) { const d = f.marbles[this.mOrder[i]]; if (d.alpha < 0.995) this.marble(f, d); }
    this.particles(f);
  }

  // ---------------------------------------------------------------- visibility

  /** Fills dist (sort key of each visible chunk, 1e18 = culled) and keeps `order` sorted near to far. */
  private sortChunks(f: Frame) {
    const { chunks, order, dist, planes } = this, n = chunks.length, ex = f.eye[0], ey = f.eye[1], ez = f.eye[2], fogFar = this.theme.fogFar;
    for (let i = 0; i < n; i++) {
      const c = chunks[i], dx = c.cx - ex, dy = c.cy - ey, dz = c.cz - ez, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      let see = d - c.rad <= fogFar && d <= c.far;
      for (let k = 0; see && k < 20; k += 4) if (planes[k] * c.cx + planes[k + 1] * c.cy + planes[k + 2] * c.cz + planes[k + 3] < -c.rad) see = false;
      dist[i] = see ? d + c.rad * 0.5 : 1e18; // huge chunks (walls, ground) go late: most of them is hidden
    }
    for (let i = 1; i < n; i++) { // insertion sort: last frame's order is almost right
      const v = order[i], d = dist[v]; let j = i - 1;
      while (j >= 0 && dist[order[j]] > d) { order[j + 1] = order[j]; j--; }
      order[j + 1] = v;
    }
  }

  private sortMarbles(f: Frame) {
    const n = f.marbleCount, v = f.view;
    if (n > this.mOrder.length) { this.mOrder = new Int32Array(n * 2); this.mDist = new Float64Array(n * 2); }
    const o = this.mOrder, z = this.mDist;
    for (let i = 0; i < n; i++) {
      const m = f.marbles[i], d = -(v[2] * m.x + v[6] * m.y + v[10] * m.z + v[14]); let j = i - 1;
      while (j >= 0 && z[j] < d) { z[j + 1] = z[j]; o[j + 1] = o[j]; j--; }
      z[j + 1] = d; o[j + 1] = i;
    }
  }

  // ---------------------------------------------------------------- triangles

  private setMatrix(vp: Float32Array) { // clip space rows, with the viewport folded in
    const m = this.m, hw = this.w / 2, hh = this.h / 2;
    for (let c = 0; c < 4; c++) { const w = vp[c * 4 + 3]; m[c] = hw * (vp[c * 4] + w); m[4 + c] = hh * (w - vp[c * 4 + 1]); m[8 + c] = w; }
  }

  private drawChunk(c: MeshChunk, blend: boolean) {
    const f = this.frame; this.stats.chunks++; this.setMatrix(f.viewProj);
    const { V, code, theme, near } = this, m = this.m, pos = c.pos, col = c.col, n = pos.length, W = this.w, H = this.h;
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7], m8 = m[8], m9 = m[9], m10 = m[10], m11 = m[11];
    const ex = f.eye[0], ey = f.eye[1], ez = f.eye[2], fn = theme.fogNear, fn2 = fn * fn, fs = 1 / (theme.fogFar - fn);
    const fr = theme.fog[0] * 255, fg = theme.fog[1] * 255, fb = theme.fog[2] * 255;
    for (let i = 0, o = 0, q = 0, j = 0; i < n; i += 3, o += ST, q += 4, j++) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      const X = m0 * x + m1 * y + m2 * z + m3, Y = m4 * x + m5 * y + m6 * z + m7, w = m8 * x + m9 * y + m10 * z + m11;
      if (w < near) { V[o] = X; V[o + 1] = Y; V[o + 2] = w; code[j] = NEAR; }
      else {
        const iw = 1 / w, sx = X * iw, sy = Y * iw;
        V[o] = sx; V[o + 1] = sy; V[o + 2] = iw;
        code[j] = (sx < 0 ? 1 : 0) | (sx > W ? 2 : 0) | (sy < 0 ? 4 : 0) | (sy > H ? 8 : 0);
      }
      const dx = x - ex, dy = y - ey, dz = z - ez, d2 = dx * dx + dy * dy + dz * dz;
      let r = col[q], g = col[q + 1], b = col[q + 2], al = col[q + 3];
      if (d2 > fn2) { let t = (Math.sqrt(d2) - fn) * fs; if (t > 1) t = 1; r += (fr - r) * t; g += (fg - g) * t; b += (fb - b) * t; al *= 1 - t * t; }
      V[o + 3] = r; V[o + 4] = g; V[o + 5] = b; V[o + 6] = al;
    }
    this.drawIndexed(c.idx, blend);
  }

  private drawModel(d: ModelDraw, blend: boolean) {
    const mesh = this.models[d.model]; if (!mesh || d.tint <= 0) return;
    const f = this.frame, t = d.m, pl = this.planes;
    const rad = mesh.rad * Math.sqrt(Math.max(t[0] * t[0] + t[1] * t[1] + t[2] * t[2], t[4] * t[4] + t[5] * t[5] + t[6] * t[6], t[8] * t[8] + t[9] * t[9] + t[10] * t[10]));
    const cx = t[12], cy = t[13], cz = t[14];
    for (let k = 0; k < 20; k += 4) if (pl[k] * cx + pl[k + 1] * cy + pl[k + 2] * cz + pl[k + 3] < -rad) return;
    const theme = this.theme, dx = cx - f.eye[0], dy = cy - f.eye[1], dz = cz - f.eye[2], dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist - rad > theme.fogFar) return;
    const fog = clamp01((dist - theme.fogNear) / (theme.fogFar - theme.fogNear)), k = d.tint * (1 - fog);
    const fr = theme.fog[0] * 255 * fog, fg = theme.fog[1] * 255 * fog, fb = theme.fog[2] * 255 * fog;
    this.setMatrix(mul(this.mvp, f.viewProj, t));
    const { V, code, near } = this, m = this.m, pos = mesh.pos, col = mesh.col, n = pos.length, W = this.w, H = this.h;
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7], m8 = m[8], m9 = m[9], m10 = m[10], m11 = m[11];
    for (let i = 0, o = 0, q = 0, j = 0; i < n; i += 3, o += ST, q += 4, j++) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      const X = m0 * x + m1 * y + m2 * z + m3, Y = m4 * x + m5 * y + m6 * z + m7, w = m8 * x + m9 * y + m10 * z + m11;
      if (w < near) { V[o] = X; V[o + 1] = Y; V[o + 2] = w; code[j] = NEAR; }
      else {
        const iw = 1 / w, sx = X * iw, sy = Y * iw;
        V[o] = sx; V[o + 1] = sy; V[o + 2] = iw;
        code[j] = (sx < 0 ? 1 : 0) | (sx > W ? 2 : 0) | (sy < 0 ? 4 : 0) | (sy > H ? 8 : 0);
      }
      const r = col[q] * k + fr, g = col[q + 1] * k + fg, b = col[q + 2] * k + fb;
      V[o + 3] = r > 255 ? 255 : r; V[o + 4] = g > 255 ? 255 : g; V[o + 5] = b > 255 ? 255 : b; V[o + 6] = col[q + 3];
    }
    this.drawIndexed(mesh.idx, blend);
  }

  private drawIndexed(idx: Uint32Array, blend: boolean) {
    const code = this.code, n = idx.length;
    for (let i = 0; i < n; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2], ca = code[a], cb = code[b], cc = code[c];
      if (ca & cb & cc) continue;
      if ((ca | cb | cc) & NEAR) this.clip(a, b, c, blend); else this.tri(a * ST, b * ST, c * ST, blend);
    }
  }

  /** Cut a triangle at the near plane and draw what is left (1 or 2 triangles). */
  private clip(a: number, b: number, c: number, blend: boolean) {
    const { V, code, near } = this, first = this.spare * ST; let o = first;
    for (let e = 0; e < 3; e++) {
      const p = e === 0 ? a : e === 1 ? b : c, q = e === 0 ? b : e === 1 ? c : a, P = p * ST, Q = q * ST;
      const inP = code[p] < NEAR, inQ = code[q] < NEAR;
      if (inP) { for (let k = 0; k < 7; k++) V[o + k] = V[P + k]; o += ST; }
      if (inP === inQ) continue;
      const pw = inP ? 1 / V[P + 2] : V[P + 2], qw = inQ ? 1 / V[Q + 2] : V[Q + 2], t = (near - pw) / (qw - pw);
      const px = inP ? V[P] * pw : V[P], py = inP ? V[P + 1] * pw : V[P + 1], qx = inQ ? V[Q] * qw : V[Q], qy = inQ ? V[Q + 1] * qw : V[Q + 1];
      V[o] = (px + (qx - px) * t) / near; V[o + 1] = (py + (qy - py) * t) / near; V[o + 2] = 1 / near;
      for (let k = 3; k < 7; k++) V[o + k] = V[P + k] + (V[Q + k] - V[P + k]) * t;
      o += ST;
    }
    if (o - first >= 3 * ST) this.tri(first, first + ST, first + 2 * ST, blend);
    if (o - first >= 4 * ST) this.tri(first, first + 2 * ST, first + 3 * ST, blend);
  }

  /** Rasterise one screen triangle given vertex offsets into V. Pixel centres at .5; shared edges leave no gaps or overlaps. */
  private tri(a: number, b: number, c: number, blend: boolean) {
    const V = this.V, W = this.w, H = this.h;
    let ay = V[a + 1], by = V[b + 1], cy = V[c + 1], t = 0, u = 0, flip = false;
    if (ay > by) { t = a; a = b; b = t; u = ay; ay = by; by = u; flip = !flip; }
    if (by > cy) { t = b; b = c; c = t; u = by; by = cy; cy = u; flip = !flip; if (ay > by) { t = a; a = b; b = t; u = ay; ay = by; by = u; flip = !flip; } }
    // the "| 0" everywhere matters: Math.ceil gives a double, and pixel loops counted in doubles are several times slower
    const y0 = ay <= 0.5 ? 0 : ay >= H ? H : Math.ceil(ay - 0.5) | 0, y2 = cy >= H ? H : cy <= 0.5 ? 0 : Math.ceil(cy - 0.5) | 0;
    if (y0 >= y2) return;
    const ax = V[a], bx = V[b], cx = V[c];
    const lo = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx, hi = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
    if (hi <= 0.5 || lo > W - 0.5 || Math.ceil(lo - 0.5) >= Math.ceil(hi - 0.5)) return;
    const abx = bx - ax, aby = by - ay, acx = cx - ax, acy = cy - ay, det = abx * acy - acx * aby;
    if (det === 0) return;
    const inv = 1 / det, longLeft = det > 0, shade = longLeft !== flip ? BACK : 1; // y points down: front faces have det < 0 before sorting
    const az = V[a + 2], bz = V[b + 2] - az, cz = V[c + 2] - az, zx = (bz * acy - cz * aby) * inv, zy = (cz * abx - bz * acx) * inv;
    let al = 255;
    if (blend) { al = (V[a + 6] + V[b + 6] + V[c + 6]) / 3; if (al < 1) return; if (al >= OPAQUE) blend = false; }
    const ar = V[a + 3], ag = V[a + 4], ab = V[a + 5], br = V[b + 3] - ar, bg = V[b + 4] - ag, bb = V[b + 5] - ab, cr = V[c + 3] - ar, cg = V[c + 4] - ag, cb = V[c + 5] - ab;
    const y1 = by >= H ? H : by <= 0.5 ? 0 : Math.ceil(by - 0.5) | 0;
    const longK = acx / acy, k1 = aby > 0 ? abx / aby : 0, k2 = cy > by ? (cx - bx) / (cy - by) : 0;
    this.stats.tris++;
    const flat = (det < 24 && det > -24) || (br < 2 && br > -2 && bg < 2 && bg > -2 && bb < 2 && bb > -2 && cr < 2 && cr > -2 && cg < 2 && cg > -2 && cb < 2 && cb > -2);
    const Z = this.z, C = this.color;
    if (flat && !blend) {
      const k = shade / 3, col = ALPHA | (((3 * ab + bb + cb) * k) << 16) | (((3 * ag + bg + cg) * k) << 8) | ((3 * ar + br + cr) * k);
      for (let y = y0; y < y2; y++) {
        const yc = y + 0.5, dy = yc - ay, xl = ax + dy * longK, xs = y < y1 ? ax + dy * k1 : bx + (yc - by) * k2;
        const fl = longLeft ? xl : xs, fr = longLeft ? xs : xl;
        const x0 = fl <= 0.5 ? 0 : fl >= W ? W : Math.ceil(fl - 0.5) | 0, x1 = fr >= W ? W : fr <= 0.5 ? 0 : Math.ceil(fr - 0.5) | 0;
        if (x0 >= x1) continue;
        let iz = az + zy * dy + zx * (x0 + 0.5 - ax);
        for (let p = y * W + x0, e = y * W + x1; p < e; p++, iz += zx) if (iz > Z[p]) { Z[p] = iz; C[p] = col; }
      }
      return;
    }
    // Fixed point 16.16 colour. Half a step of slack at both ends keeps rounding from leaving 0..255.
    const s = shade * 65536 * inv * 0.996, s0 = shade * 65536 * 0.996;
    const rx = (br * acy - cr * aby) * s, ry = (cr * abx - br * acx) * s, gx = (bg * acy - cg * aby) * s, gy = (cg * abx - bg * acx) * s, bcx = (bb * acy - cb * aby) * s, bcy = (cb * abx - bb * acx) * s;
    const r0 = ar * s0 + 32768, g0 = ag * s0 + 32768, b0 = ab * s0 + 32768, irx = rx | 0, igx = gx | 0, ibx = bcx | 0;
    const gentle = irx < 8192 && irx > -8192 && igx < 8192 && igx > -8192 && ibx < 8192 && ibx > -8192;
    const A = Math.round((al * 256) / 255) | 0, I = 256 - A;
    for (let y = y0; y < y2; y++) {
      const yc = y + 0.5, dy = yc - ay, xl = ax + dy * longK, xs = y < y1 ? ax + dy * k1 : bx + (yc - by) * k2;
      const fl = longLeft ? xl : xs, fr = longLeft ? xs : xl;
      const x0 = fl <= 0.5 ? 0 : fl >= W ? W : Math.ceil(fl - 0.5) | 0, x1 = fr >= W ? W : fr <= 0.5 ? 0 : Math.ceil(fr - 0.5) | 0;
      if (x0 >= x1) continue;
      const dx = x0 + 0.5 - ax;
      let iz = az + zy * dy + zx * dx, r = (r0 + ry * dy + rx * dx) | 0, g = (g0 + gy * dy + gx * dx) | 0, bl = (b0 + bcy * dy + bcx * dx) | 0;
      const row = y * W;
      if (blend) {
        for (let p = row + x0, e = row + x1; p < e; p++, iz += zx, r += irx, g += igx, bl += ibx) if (iz > Z[p]) {
          const d = C[p], rb = ((((bl & 0xff0000) | (r >> 16)) * A + (d & 0xff00ff) * I) >>> 8) & 0xff00ff, gg = (((g >> 8) & 0xff00) * A + (d & 0xff00) * I) >>> 8;
          C[p] = ALPHA | rb | (gg & 0xff00);
        }
      } else if (gentle) { // colour drifts by less than one level over 8 pixels: one colour per step
        for (let p = row + x0, end = row + x1; p < end; r += irx * 8, g += igx * 8, bl += ibx * 8) {
          const col = ALPHA | (bl & 0xff0000) | ((g >> 8) & 0xff00) | (r >> 16), e = p + 8 < end ? p + 8 : end;
          for (; p < e; p++, iz += zx) if (iz > Z[p]) { Z[p] = iz; C[p] = col; }
        }
      } else {
        for (let p = row + x0, e = row + x1; p < e; p++, iz += zx, r += irx, g += igx, bl += ibx) if (iz > Z[p]) {
          Z[p] = iz; C[p] = ALPHA | (bl & 0xff0000) | ((g >> 8) & 0xff00) | (r >> 16);
        }
      }
    }
  }

  // ---------------------------------------------------------------- sky

  private fillSky(f: Frame) {
    const { w: W, h: H, z: Z, color: C, sky } = this, v = f.view, p = f.proj, sx = 2 / W / p[0], sy = 2 / H / p[5], STEP = 16;
    const half = (SKY_N / 2) * 65536;
    for (let y = 0; y < H; y++) {
      // height of the view ray through a pixel, exact every 16 pixels and straight lines between
      const ry = ((1 + p[9]) / p[5] - (y + 0.5) * sy), base = v[5] * ry - v[6], l2 = ry * ry + 1, row = y * W;
      let x = 0, vx = (p[8] - 1) / p[0] + 0.5 * sx, h = (base + v[4] * vx) / Math.sqrt(l2 + vx * vx);
      while (x < W) {
        const nx = vx + STEP * sx, nh = (base + v[4] * nx) / Math.sqrt(l2 + nx * nx), e = x + STEP < W ? x + STEP : W;
        let i = ((h + 1) * half) | 0; const di = (((nh - h) * half) / STEP) | 0;
        for (let q = row + x, qe = row + e; q < qe; q++, i += di) if (Z[q] === 0) C[q] = sky[i >> 16];
        x = e; vx = nx; h = nh;
      }
    }
    this.sun(f);
  }
  /** Sun disc and glow, blended over sky pixels only. */
  private sun(f: Frame) {
    const { theme, w: W, z: Z, color: C } = this, s = theme.sun, v = f.view, p = f.proj;
    const lx = v[0] * s[0] + v[4] * s[1] + v[8] * s[2], ly = v[1] * s[0] + v[5] * s[1] + v[9] * s[2], ld = -(v[2] * s[0] + v[6] * s[1] + v[10] * s[2]);
    if (ld < 0.2 || !this.bounds(f, lx * 5, ly * 5, ld * 5, 1.1)) return;
    const { bx0, bx1, by0, by1 } = this, kx = 2 / W / p[0], ky = 2 / this.h / p[5], ox = (p[8] - 1) / p[0] + 0.5 * kx, oy = (p[9] + 1) / p[5] - 0.5 * ky, h = theme.skyHorizon;
    const col = ALPHA | (byte(0.45 + 0.42 * h[2]) << 16) | (byte(0.55 + 0.42 * h[1]) << 8) | byte(0.6 + 0.4 * h[0]), K = (5 / 1.1) ** 2;
    for (let y = by0; y < by1; y++) {
      const ry = oy - y * ky;
      for (let x = bx0, q = y * W + bx0; x < bx1; x++, q++) if (Z[q] === 0) {
        const rx = ox + x * kx, c = rx * lx + ry * ly + ld, r = ((rx * rx + ry * ry + 1) / (c * c) - 1) * K; if (r >= 1) continue; // tan^2 of the angle to the sun
        const g = 1 - Math.sqrt(r > 0 ? r : 0), core = 1 - smoothstep(0.03, 0.046, r), a = g * g * 0.5;
        C[q] = mix(C[q], col, ((core > a ? core : a) * 256) | 0);
      }
    }
  }

  // ---------------------------------------------------------------- outline smoothing

  /** Morphological antialiasing: find runs of pixel stairs by colour and blend across them as if the edge were a straight line. */
  private smoothEdges() {
    const { w: W, h: H, color: C, edge: E, runsH, runsV } = this; let nh = 0, nv = 0;
    const T = 56; // sum of channel differences that counts as an edge
    for (let y = 0; y < H - 1; y++) {
      const row = y * W; let prev = 0, here = C[row]; // prev: flags of the pixel to the left
      for (let x = 0; x < W - 1; x++) {
        const p = row + x, right = C[p + 1], below = C[p + W]; let e = 0;
        if (((here ^ right) & 0xf0f0f0) !== 0 && differ(here, right) > T) { e = 1; if (y === 0 || !(E[p - W] & 1)) runsV[nv++] = p; }
        if (((here ^ below) & 0xf0f0f0) !== 0 && differ(here, below) > T) { e |= 2; if (!(prev & 2)) runsH[nh++] = p; }
        E[p] = prev = e; here = right;
      }
      E[row + W - 1] = 0;
    }
    E.fill(0, (H - 1) * W);
    for (let i = 0; i < nh; i++) {
      const p = runsH[i], row = ((p / W) | 0) * W, end = row + W; let q = p + 1;
      while (q < end && E[q] & 2) q++;
      const l = p > row ? (E[p - 1] & 1) - (E[p - 1 + W] & 1) : 0, r = (E[q - 1] & 1) - (E[q - 1 + W] & 1);
      if (l | r) this.blendRun(p, 1, q - p, l, r, W);
    }
    for (let i = 0; i < nv; i++) {
      const p = runsV[i], n = H * W; let q = p + W;
      while (q < n && E[q] & 1) q += W;
      const l = p >= W ? ((E[p - W] & 2) - (E[p - W + 1] & 2)) >> 1 : 0, r = ((E[q - W] & 2) - (E[q - W + 1] & 2)) >> 1;
      if (l | r) this.blendRun(p, W, ((q - p) / W) | 0, l, r, 1);
    }
  }
  /** Edge between pixels p + k*step and the same + side. l, r: which way the stair turns at each end (1 = into the first row, -1 = second). */
  private blendRun(p: number, step: number, n: number, l: number, r: number, side: number) {
    const C = this.color, inv = 256 / n, half = n / 2;
    for (let k = 0; k < n; k++, p += step) {
      const t = k + 0.5, s = t < half ? l : t > half ? r : l + r; if (s === 0) continue;
      const a = ((t < half ? half - t : t > half ? t - half : 0.25) * inv) | 0; // 0..128
      if (s > 0) C[p] = mix(C[p], C[p + side], a); else C[p + side] = mix(C[p + side], C[p], a);
    }
  }

  // ---------------------------------------------------------------- shadows

  /** Darkens whatever surface lies inside a flattened ball around the blob centre, so it follows curved track. */
  private shadow(f: Frame, o: number) {
    const s = f.shadows, v = f.view, R = s[o + 6], alpha = s[o + 7], x = s[o], y = s[o + 1], z = s[o + 2]; if (alpha <= 0.004 || R <= 0) return;
    const cx = v[0] * x + v[4] * y + v[8] * z + v[12], cy = v[1] * x + v[5] * y + v[9] * z + v[13], d = -(v[2] * x + v[6] * y + v[10] * z + v[14]);
    if (!this.bounds(f, cx, cy, d, R) || d > this.theme.fogFar) return;
    const nx = s[o + 3], ny = s[o + 4], nz = s[o + 5], ax = v[0] * nx + v[4] * ny + v[8] * nz, ay = v[1] * nx + v[5] * ny + v[9] * nz, az = v[2] * nx + v[6] * ny + v[10] * nz;
    const { w: W, z: Z, color: C, bx0, bx1, by0, by1 } = this, p = f.proj, kx = 2 / W / p[0], ky = 2 / this.h / p[5], ox = (p[8] - 1) / p[0] + 0.5 * kx, oy = (p[9] + 1) / p[5] - 0.5 * ky;
    const ir = 1 / (R * R), flat = 5, lim = 1; // offsets along the normal count more than those across it
    const fade = alpha * 256 * (1 - clamp01((d - this.theme.fogNear) / (this.theme.fogFar - this.theme.fogNear)));
    for (let py = by0; py < by1; py++) {
      const ry = oy - py * ky;
      for (let px = bx0, q = py * W + bx0; px < bx1; px++, q++) {
        const iz = Z[q]; if (iz === 0) continue;
        const w = 1 / iz, dx = (ox + px * kx) * w - cx, dy = ry * w - cy, dz = d - w, h = dx * ax + dy * ay + dz * az, e = (dx * dx + dy * dy + dz * dz + h * h * flat) * ir;
        if (e >= lim) continue;
        const k = 1 - e; C[q] = mix(C[q], 0x1a0a0d, (fade * k * k * (2 - k)) | 0);
      }
    }
  }

  private bx0 = 0; private bx1 = 0; private by0 = 0; private by1 = 0;
  /** Pixel rectangle of a ball given in view space (d = distance along the view axis). False if off screen. */
  private bounds(f: Frame, x: number, y: number, d: number, r: number): boolean {
    const W = this.w, H = this.h, p = f.proj; this.bx0 = 0; this.by0 = 0; this.bx1 = W; this.by1 = H;
    if (d < -r) return false;
    if (d <= r * 1.05) return d + r > this.near;
    const q = 1 / (d * d - r * r), sx = r * Math.sqrt(x * x + d * d - r * r), sy = r * Math.sqrt(y * y + d * d - r * r);
    const x0 = (((x * d - sx) * q * p[0] - p[8] + 1) * W) / 2, x1 = (((x * d + sx) * q * p[0] - p[8] + 1) * W) / 2;
    const y0 = ((1 - (y * d + sy) * q * p[5] + p[9]) * H) / 2, y1 = ((1 - (y * d - sy) * q * p[5] + p[9]) * H) / 2;
    if (x1 < 0 || x0 > W || y1 < 0 || y0 > H) return false;
    this.bx0 = Math.max(0, Math.floor(x0 - 1)); this.bx1 = Math.min(W, Math.ceil(x1 + 1)); this.by0 = Math.max(0, Math.floor(y0 - 1)); this.by1 = Math.min(H, Math.ceil(y1 + 1));
    return true;
  }

  // ---------------------------------------------------------------- marbles

  /** Ray traced ball: exact perspective outline, skin looked up through an octahedral map, blended one pixel wide at the rim. */
  private marble(f: Frame, m: MarbleDraw) {
    const v = f.view, p = f.proj, r = m.r;
    const cx = v[0] * m.x + v[4] * m.y + v[8] * m.z + v[12], cy = v[1] * m.x + v[5] * m.y + v[9] * m.z + v[13], d = -(v[2] * m.x + v[6] * m.y + v[10] * m.z + v[14]);
    const skin = this.skins[m.skin]; if (!skin || d > this.theme.fogFar || !this.bounds(f, cx, cy, d, r)) return;
    const { w: W, h: H, z: Z, color: C, bx0, bx1, by0, by1, theme, refl } = this, near = this.near;
    const kx = 2 / W / p[0], ky = 2 / H / p[5], ox = (p[8] - 1) / p[0] + 0.5 * kx, oy = (p[9] + 1) / p[5] - 0.5 * ky;
    const pxPer = 1 / (ky * Math.max(d, near)), radPx = r * pxPer; // pixels per metre at the ball
    let lv = 0; while (lv < skin.levels.length - 1 && skin.sizes[lv] > radPx * 3.2) lv++;
    const tex = skin.levels[lv], size = skin.sizes[lv], big = radPx > 14;
    // view -> ball space (view rows are the camera axes in the world; the conjugate quaternion undoes the roll)
    const a = this.mm; viewToBall(a, v, m);
    const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8];
    const s = theme.sun, lx = v[0] * s[0] + v[4] * s[1] + v[8] * s[2], ly = v[1] * s[0] + v[5] * s[1] + v[9] * s[2], lz = v[2] * s[0] + v[6] * s[1] + v[10] * s[2];
    const ux = v[4], uy = v[5], uz = v[6]; // world up in view space
    const dist2 = cx * cx + cy * cy + d * d, cc = dist2 - r * r, rr = r * r, ir = 1 / r, amb = theme.ambient, { gloss, metal, glass } = skin, { spec } = this;
    const fog = clamp01((Math.sqrt(dist2) - theme.fogNear) / (theme.fogFar - theme.fogNear)), nf = 1 - fog, fr = theme.fog[0] * 255 * fog, fg = theme.fog[1] * 255 * fog, fb = theme.fog[2] * 255 * fog;
    const top = theme.skyTop, sunK = 1.12 - 0.45 * amb, ambK = 0.16 + 0.72 * amb, t0 = top[0] * 0.35 + 0.22, t1 = top[1] * 0.35 + 0.28, t2 = top[2] * 0.35 + 0.32;
    const ghost = m.alpha < 0.995, alpha = m.alpha * 256, dull = 1 - gloss, notMetal = 1 - metal * 0.7, C2 = 1 / 65025;
    for (let y = by0; y < by1; y++) {
      const ry = oy - y * ky, ryy = ry * ry + 1, bt = ry * cy + d;
      for (let x = bx0, q = y * W + bx0; x < bx1; x++, q++) {
        const rx = ox + x * kx, A = 1 / (rx * rx + ryy), b = rx * cx + bt; let disc = b * b * A - cc, cover = 1; // disc = r^2 - (closest approach)^2
        if (disc < rr * 0.25) { cover = (r - Math.sqrt(rr - disc)) * pxPer + 0.5; if (cover <= 0) continue; if (cover > 1) cover = 1; if (disc < 0) disc = 0; }
        const il = Math.sqrt(A), hr = Math.sqrt(disc), w = b * A - hr * il; // w = depth along the view axis
        if (w < near || w * Z[q] >= 1) continue;
        const nx = (rx * w - cx) * ir, ny = (ry * w - cy) * ir, nz = (d - w) * ir;
        const dx = rx * il, dy = ry * il, h = hr * ir, rim = 1 - h, f2 = rim * rim, fres = f2 * f2 * rim;
        const up = nx * ux + ny * uy + nz * uz, nl = nx * lx + ny * ly + nz * lz;
        let rs = dx * lx + dy * ly - il * lz + 2 * h * nl; const rv = dx * ux + dy * uy - il * uz + 2 * h * up;
        // skin colour, squared = linear light
        let t = lookup(tex, size, big, a0 * nx + a1 * ny + a2 * nz, a3 * nx + a4 * ny + a5 * nz, a6 * nx + a7 * ny + a8 * nz);
        let r8 = t & 255, g8 = (t >> 8) & 255, b8 = (t >> 16) & 255;
        const br = r8 * r8 * C2, bg = g8 * g8 * C2, bb = b8 * b8 * C2;
        let wrap = nl * 0.72 + 0.28; if (wrap < 0) wrap = 0;
        const hemi = 0.5 + 0.5 * up, wk = wrap * sunK;
        let cr = br * (1.18 * wk + (0.4 + t0 * hemi) * ambK), cg = bg * (1.12 * wk + (0.34 + t1 * hemi) * ambK), cb = bb * (wk + (0.3 + t2 * hemi) * ambK);
        let F = (0.045 + 0.955 * fres) * gloss, a = cover * alpha;
        if (glass > 0.01) { // refracted view of the skin on the far side; light gathers opposite the sun
          const rk = 0.69 * h - Math.sqrt(1 - 0.476 * (1 - h * h)), qx = dx * 0.69 + nx * rk, qy = dy * 0.69 + ny * rk, qz = nz * rk - il * 0.69, nq = 2 * (nx * qx + ny * qy + nz * qz);
          const gx = nx - nq * qx, gy = ny - nq * qy, gz = nz - nq * qz;
          t = lookup(tex, size, big, a0 * gx + a1 * gy + a2 * gz, a3 * gx + a4 * gy + a5 * gz, a6 * gx + a7 * gy + a8 * gz); r8 = t & 255; g8 = (t >> 8) & 255; b8 = (t >> 16) & 255;
          const k = 0.3 + 0.4 * f2, j = (1 - k) * C2; let g = 0.42 - 0.58 * nl; if (g < 0) g = 0;
          const e = 0.5 + 0.3 * hemi + g * g * 1.7, s1 = wrap * 0.16;
          cr += ((r8 * r8 * j + br * k) * e + br * s1 - cr) * glass; cg += ((g8 * g8 * j + bg * k) * e + bg * s1 - cg) * glass; cb += ((b8 * b8 * j + bb * k) * e + bb * s1 - cb) * glass;
          a *= 1 - glass * 0.22 * h * h; F += (0.07 + 0.93 * fres - F) * glass;
        }
        const ri = rv <= -1 ? 0 : rv >= 1 ? REFL_N * 3 : (((rv + 1) * (REFL_N / 2)) | 0) * 3, er = refl[ri], eg = refl[ri + 1], eb = refl[ri + 2];
        if (metal > 0.01) {
          const mk = 1.5 * 1.35 * (0.35 + 0.65 * smoothstep(-1, 0.3, rv)), sk = (rs > -0.2 ? rs * 0.5 + 0.1 : 0) * 0.525 + wrap * 0.28, ek = fres * 0.5;
          cr += (br * (er * mk + sk) + er * ek - cr) * metal; cg += (bg * (eg * mk + sk) + eg * ek - cg) * metal; cb += (bb * (eb * mk + sk) + eb * ek - cb) * metal;
        }
        F *= notMetal; if (rs < 0) rs = 0; else if (rs > 1) rs = 1;
        const hi = spec[(rs * SPEC_N) | 0] * gloss, soft = dull * f2 * 0.1;
        cr += (er - cr) * F + hi + soft; cg += (eg - cg) * F + hi * 0.97 + soft; cb += (eb - cb) * F + hi * 0.9 + soft;
        cr = (cr < 1 ? Math.sqrt(cr) : 1) * 255 * nf + fr; cg = (cg < 1 ? Math.sqrt(cg) : 1) * 255 * nf + fg; cb = (cb < 1 ? Math.sqrt(cb) : 1) * 255 * nf + fb;
        const px = ALPHA | (cb << 16) | (cg << 8) | cr;
        if (a >= 255.9) { C[q] = px; Z[q] = 1 / w; }
        else { C[q] = mix(C[q], px, a | 0); if (cover > 0.5 && !ghost) Z[q] = 1 / w; }
      }
    }
  }

  // ---------------------------------------------------------------- particles

  private particles(f: Frame) {
    const P = f.particles, n = f.particleCount * 8, { w: W, h: H, z: Z, color: C, near, theme } = this; this.setMatrix(f.viewProj);
    const m = this.m, focal = (f.proj[5] * H) / 2, fs = 1 / (theme.fogFar - theme.fogNear);
    for (let o = 0; o < n; o += 8) {
      const x = P[o], y = P[o + 1], z = P[o + 2], w = m[8] * x + m[9] * y + m[10] * z + m[11]; if (w < near * 2 || w > theme.fogFar) continue;
      const iw = 1 / w, sx = (m[0] * x + m[1] * y + m[2] * z + m[3]) * iw, sy = (m[4] * x + m[5] * y + m[6] * z + m[7]) * iw;
      let r = P[o + 3] * focal * iw, a = P[o + 7] * 256 * clamp01((w - P[o + 3]) * 1.5); // melts away in front of the lens
      if (r > 80) r = 80;
      if (r < 0.6) { a *= (r * r) / 0.36; r = 0.6; } // smaller than a pixel: fade instead of flicker
      if (a > 256) a = 256;
      const R = r + 0.5, x0 = Math.max(0, Math.ceil(sx - R - 0.5)), x1 = Math.min(W, Math.ceil(sx + R - 0.5)), y0 = Math.max(0, Math.ceil(sy - R - 0.5)), y1 = Math.min(H, Math.ceil(sy + R - 0.5));
      if (x0 >= x1 || y0 >= y1 || a < 2) continue;
      const fog = clamp01((w - theme.fogNear) * fs), c = ALPHA | (byte(P[o + 6] + (theme.fog[2] - P[o + 6]) * fog) << 16) | (byte(P[o + 5] + (theme.fog[1] - P[o + 5]) * fog) << 8) | byte(P[o + 4] + (theme.fog[0] - P[o + 4]) * fog);
      const R2 = R * R, soft = a / (R2 - Math.max(0, r - 1) ** 2); // full strength inside, fading over the outer pixel or so
      for (let py = y0; py < y1; py++) {
        const dy = py + 0.5 - sy, rem = R2 - dy * dy;
        for (let px = x0, q = py * W + x0; px < x1; px++, q++) {
          if (iw <= Z[q]) continue;
          const dx = px + 0.5 - sx, e = (rem - dx * dx) * soft; if (e <= 1) continue;
          C[q] = mix(C[q], c, (e < a ? e : a) | 0);
        }
      }
    }
  }
}

// ---------------------------------------------------------------- helpers

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
function smoothstep(a: number, b: number, x: number) { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); }
function clamp01(x: number) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function byte(x: number) { return x <= 0 ? 0 : x >= 1 ? 255 : (x * 255 + 0.5) | 0; }
/** a + (b - a) * k / 256 on packed colours, k = 0..256. */
function mix(a: number, b: number, k: number): number {
  const i = 256 - k;
  return ALPHA | ((((b & 0xff00ff) * k + (a & 0xff00ff) * i) >>> 8) & 0xff00ff) | ((((b & 0xff00) * k + (a & 0xff00) * i) >>> 8) & 0xff00);
}
function differ(a: number, b: number): number {
  const r = (a & 255) - (b & 255), g = ((a >> 8) & 255) - ((b >> 8) & 255), l = ((a >> 16) & 255) - ((b >> 16) & 255);
  return (r < 0 ? -r : r) + (g < 0 ? -g : g) + (l < 0 ? -l : l);
}

/** Skin colour in direction (x, y, z) of an octahedral map; smooth = bilinear. */
function lookup(tex: Int32Array, size: number, smooth: boolean, x: number, y: number, z: number): number {
  const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y, l = 1 / (ax + ay + (z < 0 ? -z : z)); let u = x * l, v = y * l;
  if (z < 0) { u = x < 0 ? ay * l - 1 : 1 - ay * l; v = y < 0 ? ax * l - 1 : 1 - ax * l; }
  if (!smooth) return tex[(((v + 1) * size * 0.49999) | 0) * size + (((u + 1) * size * 0.49999) | 0)];
  const m = (size - 1.001) * 256; let U = ((u + 1) * size * 128 - 128) | 0, V = ((v + 1) * size * 128 - 128) | 0; // 24.8 fixed point
  if (U < 0) U = 0; else if (U > m) U = m | 0; if (V < 0) V = 0; else if (V > m) V = m | 0;
  const p = (V >> 8) * size + (U >> 8), k = U & 255; return mix(mix(tex[p], tex[p + 1], k), mix(tex[p + size], tex[p + size + 1], k), V & 255) & 0xffffff; // 24 bits: small enough never to be boxed
}

/** Row-major 3x3 taking view-space directions to the ball's own frame: conj(q) * transpose(view). */
function viewToBall(o: Float32Array, v: Float32Array, m: MarbleDraw) {
  const x = m.qx, y = m.qy, z = m.qz, w = m.qw;
  // rows of R(q) transposed
  const r0 = 1 - 2 * (y * y + z * z), r1 = 2 * (x * y + z * w), r2 = 2 * (x * z - y * w);
  const r3 = 2 * (x * y - z * w), r4 = 1 - 2 * (x * x + z * z), r5 = 2 * (y * z + x * w);
  const r6 = 2 * (x * z + y * w), r7 = 2 * (y * z - x * w), r8 = 1 - 2 * (x * x + y * y);
  for (let k = 0; k < 3; k++) { // column k of transpose(view) is the k-th camera axis in the world
    const a = v[k], b = v[4 + k], c = v[8 + k];
    o[k] = r0 * a + r1 * b + r2 * c; o[3 + k] = r3 * a + r4 * b + r5 * c; o[6 + k] = r6 * a + r7 * b + r8 * c;
  }
}

/** Resample an equirect skin into an octahedral map (no trigonometry per pixel later) plus half-size copies for distance. */
function skinMap(s: Skin): SkinMap {
  const sw = s.size * 2, sh = s.size, px = s.pixels; let size = OCT, cur = new Int32Array(size * size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    let x = ((i + 0.5) / size) * 2 - 1, y = ((j + 0.5) / size) * 2 - 1; const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); }
    const l = 1 / Math.hypot(x, y, z), u = (Math.atan2(z * l, x * l) / (2 * Math.PI)) * sw - 0.5, v = (Math.acos(Math.max(-1, Math.min(1, y * l))) / Math.PI) * sh - 0.5;
    const u0 = Math.floor(u), v0 = Math.floor(v), fu = u - u0, fv = v - v0; let c = 0;
    for (let k = 0; k < 3; k++) {
      const at = (a: number, b: number) => px[(Math.max(0, Math.min(sh - 1, b)) * sw + ((a % sw) + sw) % sw) * 4 + k];
      const top = at(u0, v0) * (1 - fu) + at(u0 + 1, v0) * fu, bot = at(u0, v0 + 1) * (1 - fu) + at(u0 + 1, v0 + 1) * fu;
      c |= Math.round(top * (1 - fv) + bot * fv) << (8 * k);
    }
    cur[j * size + i] = c;
  }
  const levels = [cur], sizes = [size];
  while (size > 8) {
    const n = size / 2, next = new Int32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const p = 2 * j * size + 2 * i; let c = 0;
      for (let k = 0; k < 24; k += 8) c |= ((((cur[p] >> k) & 255) + ((cur[p + 1] >> k) & 255) + ((cur[p + size] >> k) & 255) + ((cur[p + size + 1] >> k) & 255) + 2) >> 2) << k;
      next[j * n + i] = c;
    }
    levels.push(next); sizes.push(n); cur = next; size = n;
  }
  return { levels, sizes, gloss: s.gloss, metal: s.metal, glass: s.glass };
}
