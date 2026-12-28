import type { Frame, MeshChunk, ModelMesh, Renderer, SceneTheme, Skin } from '../types.ts';
import { frustumPlanes } from './math.ts';

/**
 * WebGL2 renderer. Built to stay cheap on CPU implementations of WebGL (SwiftShader, WARP):
 * nearly every pixel is a plain interpolated vertex colour, fog is per vertex, and nothing is read back.
 * Order: opaque front to back, models, sky (far depth, so only uncovered pixels), shadows, marbles back to front,
 * translucent chunks back to front, particles.
 *
 * Skins are equirectangular as painted by skins.ts: row 0 is +y, u = atan2(x, z) / 2pi + 0.5 (the middle column faces +z).
 */
export interface GlRenderer extends Renderer {
  readonly kind: 'webgl';
  /** True when WebGL runs on the CPU (SwiftShader, llvmpipe, WARP). Callers should pick a smaller scale. */
  readonly software: boolean;
  /** What the last frame drew. */
  readonly stats: { triangles: number; draws: number };
}

const SOFTWARE = /swiftshader|llvmpipe|softpipe|lavapipe|swrast|basic render|\bwarp\b|software/i;
/** Is this WebGL running on the CPU? Must be known before the real context exists, because antialias is fixed at creation. */
function probe(): { ok: boolean; software: boolean } {
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const gl = c.getContext('webgl2'); if (!gl) return { ok: false, software: false };
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return { ok: true, software: SOFTWARE.test(name) };
}

// ---------------------------------------------------------------- shaders
const FS_COLOR = `#version 300 es
precision mediump float; in vec3 v_c; out vec4 o; void main(){ o = vec4(v_c, 1.); }`;
const FS_COLOR_A = `#version 300 es
precision mediump float; in vec4 v_c; out vec4 o; void main(){ o = v_c; }`;

const vsChunk = (alpha: boolean) => `#version 300 es
layout(location=0) in vec3 a_p; layout(location=1) in vec4 a_c;
uniform mat4 u_vp; uniform vec3 u_eye; uniform vec4 u_fog; uniform vec2 u_fogR; out ${alpha ? 'vec4' : 'vec3'} v_c;
void main(){
  gl_Position = u_vp * vec4(a_p, 1.);
  float f = clamp((distance(a_p, u_eye) - u_fogR.x) * u_fogR.y, 0., 1.);
  ${alpha ? 'v_c = vec4(mix(a_c.rgb, u_fog.rgb, f), a_c.a * (1. - f * f));' : 'v_c = mix(a_c.rgb, u_fog.rgb, f);'}
}`;
const VS_MODEL = `#version 300 es
layout(location=0) in vec3 a_p; layout(location=1) in vec4 a_c;
layout(location=2) in vec4 i_a; layout(location=3) in vec4 i_b; layout(location=4) in vec4 i_c; layout(location=5) in vec4 i_d;
uniform mat4 u_vp; uniform vec4 u_fog; out vec3 v_c;
void main(){
  vec3 w = i_a.xyz * a_p.x + i_b.xyz * a_p.y + i_c.xyz * a_p.z + i_d.xyz;
  gl_Position = u_vp * vec4(w, 1.);
  v_c = mix(min(a_c.rgb * i_a.w, 1.), u_fog.rgb, i_b.w);
}`;
// The sky is a small dome of vertex colours around the eye, pushed to the far plane.
const VS_SKY = `#version 300 es
layout(location=0) in vec3 a_p; layout(location=1) in vec4 a_c;
uniform mat4 u_vp; uniform vec3 u_eye; out vec3 v_c;
void main(){ vec4 p = u_vp * vec4(a_p + u_eye, 1.); gl_Position = p.xyww; v_c = a_c.rgb; }`;
const VS_SUN = `#version 300 es
layout(location=0) in vec2 a_q; uniform mat4 u_vp; uniform vec3 u_eye, u_sun, u_x, u_y; out vec2 v_q;
void main(){ vec4 p = u_vp * vec4(u_eye + u_sun * 5. + (u_x * a_q.x + u_y * a_q.y) * 1.1, 1.); gl_Position = p.xyww; v_q = a_q; }`;
const FS_SUN = `#version 300 es
precision mediump float; in vec2 v_q; uniform vec3 u_col; out vec4 o;
void main(){ float r = dot(v_q, v_q), g = max(1. - sqrt(r), 0.); o = vec4(u_col, max(1. - smoothstep(.030, .046, r), g * g * .5)); }`;

// Blobs are lifted by sliding them along the line to the eye: depth gets nearer, the place on screen does not change.
const VS_SHADOW = `#version 300 es
layout(location=0) in vec2 a_q; layout(location=2) in vec4 i_p; layout(location=3) in vec4 i_n;
uniform mat4 u_vp; uniform vec3 u_eye; out vec3 v_q;
void main(){
  vec3 n = vec3(i_p.w, i_n.xy), t = normalize(abs(n.y) > .9 ? cross(n, vec3(1., 0., 0.)) : cross(n, vec3(0., 1., 0.)));
  vec3 w = i_p.xyz + (t * a_q.x + cross(n, t) * a_q.y) * i_n.z, e = u_eye - w; float d = length(e);
  w += e * min((.05 + i_n.z * .14) / d, .5);
  gl_Position = u_vp * vec4(w, 1.); v_q = vec3(a_q, i_n.w);
}`;
const FS_SHADOW = `#version 300 es
precision mediump float; in vec3 v_q; out vec4 o;
void main(){ float a = max(1. - dot(v_q.xy, v_q.xy), 0.); o = vec4(.05, .04, .10, a * (2. - a) * a * v_q.z); }`;

const VS_PART = `#version 300 es
layout(location=0) in vec2 a_q; layout(location=2) in vec4 i_p; layout(location=3) in vec4 i_c;
uniform mat4 u_vp; uniform vec3 u_x, u_y; out vec2 v_q; out vec4 v_c;
void main(){
  gl_Position = u_vp * vec4(i_p.xyz + (u_x * a_q.x + u_y * a_q.y) * i_p.w, 1.);
  v_q = a_q; v_c = i_c; v_c.a *= clamp((gl_Position.w - i_p.w) * 1.5, 0., 1.); // melt away in front of the lens
}`;
const FS_PART = `#version 300 es
precision mediump float; in vec2 v_q; in vec4 v_c; out vec4 o;
void main(){ float a = max(1. - dot(v_q, v_q), 0.); o = vec4(v_c.rgb + a * a * a * .25, v_c.a * min(a * 1.6, 1.)); }`;

/**
 * Marbles. The geometry is a low dome of points ON the sphere facing the eye, so the depth buffer gets the true
 * front of the sphere (hats, pegs and neighbours cut it correctly) without gl_FragDepth; it lies inside the sphere, so
 * nothing the marble merely touches can poke through. The fragment shader then finds the exact normal
 * analytically. It all happens in the marble's own space (radius 1), so the skin lookup needs no rotation.
 */
const VS_MARBLE = `#version 300 es
layout(location=0) in vec4 a_d; // cos, sin around the axis; 0..1 from pole to silhouette; 1 on the outer skirt
layout(location=2) in vec4 i_p; layout(location=3) in vec4 i_q; layout(location=4) in vec4 i_m; layout(location=5) in vec4 i_f;
uniform mat4 u_vp; uniform vec3 u_eye, u_sun; uniform float u_seg;
out vec3 v_p, v_e, v_sun, v_up; out vec4 v_m, v_f;
vec3 unrot(vec3 v){ vec3 c = cross(v, i_q.xyz) + i_q.w * v; return v + 2. * cross(c, i_q.xyz); }
void main(){
  vec3 e = (u_eye - i_p.xyz) / i_p.w; float d = max(length(e), 1.02); vec3 z = e / d;
  vec3 x = normalize(abs(z.y) < .95 ? cross(vec3(0., 1., 0.), z) : cross(vec3(1., 0., 0.), z)), y = cross(z, x);
  float ct = 1. / d, th = acos(ct) * a_d.z, s = sin(th) * (1. + a_d.w * (u_seg + 1.5 * i_m.w));
  vec3 p = z * cos(th) + (x * a_d.x + y * a_d.y) * s;
  gl_Position = u_vp * vec4(i_p.xyz + p * i_p.w, 1.);
  v_p = unrot(p); v_e = unrot(e); v_sun = unrot(u_sun); v_up = unrot(vec3(0., 1., 0.)); v_m = i_m; v_f = i_f;
}`;
const fsMarble = (software: boolean) => `#version 300 es
precision highp float; precision mediump sampler2DArray;
in vec3 v_p, v_e, v_sun, v_up; in vec4 v_m, v_f; // v_m: layer, alpha, fog, pixel size; v_f: gloss, metal, glass, lod
uniform sampler2DArray u_skin; uniform vec3 u_top, u_hor, u_bot, u_fog; uniform float u_amb; out vec4 o;
vec3 skin(vec3 n, float lod){
  float ax = abs(n.x), az = abs(n.z), k = min(ax, az) / (max(ax, az) + 1e-6), k2 = k * k;
  float a = ((-.0464964749 * k2 + .15931422) * k2 - .327622764) * k2 * k + k;
  if (ax > az) a = 1.57079633 - a; // a = atan(x, z)
  if (n.z < 0.) a = 3.14159265 - a;
  if (n.x < 0.) a = -a;
  float y = abs(n.y), c = sqrt(max(1. - y, 0.)) * (1.5707288 + y * (-.2121144 + y * (.0742610 - y * .0187293)));
  if (n.y < 0.) c = 3.14159265 - c;
  vec3 t = textureLod(u_skin, vec3(a * .159154943 + .5, c * .318309886, floor(v_m.x + .5)), lod).rgb;
  return t * t;
}
void main(){
  vec3 d = normalize(v_p - v_e), q = v_p - d * dot(v_p, d);
  float r2 = dot(q, q), rl = sqrt(r2), cover = clamp((1. - rl) / v_m.w + .5, 0., 1.);
  if (cover <= 0.) discard;
  float h = sqrt(max(1. - r2, 0.)); vec3 n = (q - d * h) / max(rl, 1.);
  float gloss = v_f.x, metal = v_f.y, glass = v_f.z, rim = 1. - h;
  float ny = dot(n, v_up), nl = dot(n, v_sun);
  vec3 base = skin(n, v_f.w + rim * rim * 2.);
  // sky and floor seen in the surface
  vec3 r = d + 2. * h * n; float ry = dot(r, v_up), rs = dot(r, v_sun);
  vec3 sky = mix(u_hor, u_top, clamp(ry * 1.25, 0., 1.)), floorC = u_bot * (.42 + .3 * clamp(1. + ry, 0., 1.));
  vec3 env = mix(floorC, sky, smoothstep(-.10, .06, ry));
  float f2 = rim * rim, fres = f2 * f2 * rim, F = mix(.045, 1., fres) * gloss;
  // light on the skin: wrapped sun plus sky above and warm bounce below
  float wrap = max(nl * .72 + .28, 0.), hemi = .5 + .5 * ny;
  vec3 light = vec3(1.18, 1.12, 1.) * wrap * (1.12 - .45 * u_amb) + mix(u_bot * .32 + .24, u_top * .35 + .62, hemi) * (.16 + .72 * u_amb);
  vec3 col = base * light;
  float a = v_m.y * cover;
  if (glass > .01) {
    // look through the front, refracted, at the skin on the far side; light gathers opposite the sun
    vec3 b = d * .69 + n * (.69 * h - sqrt(1. - .476 * r2)), e = n - 2. * dot(n, b) * b;
    vec3 back = skin(normalize(e), v_f.w + 1.), body = mix(back, base, .3 + .4 * f2);
    float g = max(.42 - .58 * nl, 0.);
    vec3 gc = body * (.50 + .30 * hemi + g * g * 1.7) + base * wrap * .16;
    col = mix(col, gc, glass);
    a *= 1. - glass * .22 * h * h;
    F = mix(F, .07 + .93 * fres, glass);
  }
  if (metal > .01) {
    vec3 m = mix(env * env, vec3(dot(env * env, vec3(.3, .59, .11))), .45) * (.35 + .65 * smoothstep(-1., .3, ry)) * 1.35 + max(rs * .5 + .1, 0.) * .35;
    col = mix(col, base * m * 1.5 + base * wrap * .28 + fres * env * .5, metal);
  }
  col = mix(col, env * env, F * (1. - metal * .7));
  // sun glint, its glow, and a big soft window high on the shoulder
  float glint = smoothstep(.955, .985, rs), glow = max(rs, 0.); glow *= glow; glow *= glow; glow *= glow;
  col += (glint * 1.5 * gloss + glow * .22) * gloss * vec3(1., .97, .9)${software ? '' : ` + smoothstep(.60, .95, ry) * smoothstep(.0, .5, rs) * .10 * gloss`};
  col += (1. - gloss) * (f2 * .10 * u_hor + .05 * glow);
  col = sqrt(min(col, 1.));
  o = vec4(mix(col, u_fog, v_m.z), min(a + (glint * .3 + fres * .2) * glass * a, 1.));
}`;

// ---------------------------------------------------------------- small helpers
type GL = WebGL2RenderingContext;
interface Prog { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
/** Dome of marble geometry: rows of (cos, sin, k, skirt). */
function dome(seg: number, rows: number[]): { v: Float32Array; i: Uint16Array } {
  const v: number[] = [1, 0, 0, 0], ix: number[] = [], n = rows.length + 1;
  for (let r = 0; r < n; r++) for (let s = 0; s < seg; s++) { const a = s / seg * Math.PI * 2; v.push(Math.cos(a), Math.sin(a), r < rows.length ? rows[r] : 1, r < rows.length ? 0 : 1); }
  for (let s = 0; s < seg; s++) {
    const t = (s + 1) % seg; ix.push(0, 1 + s, 1 + t);
    for (let r = 0; r < n - 1; r++) { const a = 1 + r * seg, b = a + seg; ix.push(a + s, b + s, b + t, a + s, b + t, a + t); }
  }
  return { v: new Float32Array(v), i: new Uint16Array(ix) };
}
/** Chunks merged into one vertex and one index buffer; first/count address the index buffer. */
interface Batch { chunks: MeshChunk[]; first: Int32Array; count: Int32Array; order: Int32Array; key: Float32Array; vao: WebGLVertexArrayObject; vbo: WebGLBuffer; ibo: WebGLBuffer; off: Int32Array; cnt: Int32Array }
interface GpuModel { vao: WebGLVertexArrayObject; vbo: WebGLBuffer; ibo: WebGLBuffer; count: number; rad: number; n: number; start: number }
interface GeoBuf { vao: WebGLVertexArrayObject; count: number }

const MARBLE_FLOATS = 16, MODEL_FLOATS = 16, MAX_MARBLES = 64;
/** A marble whose radius covers fewer pixels than this gets the coarse dome. */
const FINE_RADIUS_PX = 28;

export function createGlRenderer(canvas: HTMLCanvasElement): GlRenderer | null {
  const pr = probe(); if (!pr.ok) return null;
  const software = pr.software;
  const ctx = canvas.getContext('webgl2', { alpha: false, antialias: !software, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!ctx) return null;
  const gl: GL = ctx;

  // retained so that everything can be rebuilt after a lost context
  let theme: SceneTheme | null = null, chunks: MeshChunk[] = [], models: ModelMesh[] = [], skins: Skin[] = [];
  let skinSize = 1, lost = false, disposed = false, W = 1, H = 1;

  let pChunk: Prog, pGlass: Prog, pModel: Prog, pSky: Prog, pSun: Prog, pShadow: Prog, pPart: Prog, pMarble: Prog;
  let quad: WebGLBuffer, sun: GeoBuf, shadow: GeoBuf, part: GeoBuf, fine: GeoBuf, coarse: GeoBuf;
  let shadowBuf: WebGLBuffer, partBuf: WebGLBuffer, marbleBuf: WebGLBuffer, modelBuf: WebGLBuffer;
  let shadowCap = 0, partCap = 0, modelCap = 0;
  let sky: { vao: WebGLVertexArrayObject; vbo: WebGLBuffer; ibo: WebGLBuffer; count: number } | null = null;
  let opaque: Batch | null = null, clear: Batch | null = null, gpuModels: GpuModel[] = [], skinTex: WebGLTexture | null = null;
  let multi: WEBGL_multi_draw | null = null;

  const planes = new Float32Array(24), marbleData = new Float32Array(MAX_MARBLES * MARBLE_FLOATS), marbleKey = new Float32Array(MAX_MARBLES), marbleOrder = new Int32Array(MAX_MARBLES);
  let modelData = new Float32Array(64 * MODEL_FLOATS), modelVis = new Uint8Array(64);
  const stats = { triangles: 0, draws: 0 };

  function program(vs: string, fs: string): Prog {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      const logs = (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n');
      throw new Error('shader: ' + gl.getProgramInfoLog(p) + '\n' + logs);
    }
    const u: Prog['u'] = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0;
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i)!.name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }
  function buffer(target: number, data: ArrayBufferView | number, usage: number): WebGLBuffer {
    const b = gl.createBuffer()!; gl.bindBuffer(target, b);
    if (typeof data === 'number') gl.bufferData(target, data, usage); else gl.bufferData(target, data, usage);
    return b;
  }
  function attr(loc: number, size: number, type: number, norm: boolean, stride: number, off: number, div = 0) {
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, stride, off); if (div) gl.vertexAttribDivisor(loc, div);
  }
  function vao(): WebGLVertexArrayObject { const v = gl.createVertexArray()!; gl.bindVertexArray(v); return v; }
  function freeBuf(b: { vao: WebGLVertexArrayObject; vbo: WebGLBuffer; ibo: WebGLBuffer } | null) { if (b) { gl.deleteVertexArray(b.vao); gl.deleteBuffer(b.vbo); gl.deleteBuffer(b.ibo); } }

  /** position + colour, 16 bytes a vertex */
  function interleave(out: ArrayBuffer, at: number, pos: Float32Array, col: Uint8Array) {
    const f = new Float32Array(out), c = new Uint32Array(out), n = pos.length / 3;
    const src = col.byteOffset % 4 === 0 ? new Uint32Array(col.buffer, col.byteOffset, n) : new Uint32Array(col.slice().buffer, 0, n);
    for (let i = 0, o = at * 4; i < n; i++, o += 4) { f[o] = pos[i * 3]; f[o + 1] = pos[i * 3 + 1]; f[o + 2] = pos[i * 3 + 2]; c[o + 3] = src[i]; }
  }
  function mesh(data: ArrayBuffer, idx: Uint16Array | Uint32Array) {
    const v = vao(), vbo = buffer(gl.ARRAY_BUFFER, new Uint8Array(data), gl.STATIC_DRAW);
    attr(0, 3, gl.FLOAT, false, 16, 0); attr(1, 4, gl.UNSIGNED_BYTE, true, 16, 12);
    return { vao: v, vbo, ibo: buffer(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW) };
  }
  function batch(list: MeshChunk[]): Batch | null {
    if (!list.length) return null;
    let nv = 0, ni = 0; for (const c of list) { nv += c.pos.length / 3; ni += c.idx.length; }
    const data = new ArrayBuffer(nv * 16), idx = new Uint32Array(ni), k = list.length, first = new Int32Array(k), count = new Int32Array(k);
    nv = ni = 0;
    list.forEach((c, j) => {
      interleave(data, nv, c.pos, c.col); first[j] = ni; count[j] = c.idx.length;
      for (let i = 0; i < c.idx.length; i++) idx[ni + i] = c.idx[i] + nv;
      nv += c.pos.length / 3; ni += c.idx.length;
    });
    return { ...mesh(data, idx), chunks: list, first, count, order: Int32Array.from(list.keys()), key: new Float32Array(k), off: new Int32Array(k), cnt: new Int32Array(k) };
  }

  /** Dome colours follow the theme gradient; rows are packed near the horizon, where it changes fastest. */
  function buildSky(t: SceneTheme) {
    freeBuf(sky);
    const rows = [-90, -50, -25, -12, -5, 0, 4, 9, 16, 26, 40, 60, 90], seg = 16, n = rows.length * (seg + 1);
    const pos = new Float32Array(n * 3), col = new Uint8Array(n * 4), idx: number[] = [];
    rows.forEach((deg, r) => {
      const y = Math.sin(deg * Math.PI / 180), c = Math.cos(deg * Math.PI / 180), k = y >= 0 ? Math.pow(y, 0.65) : Math.pow(-y, 0.5), to = y >= 0 ? t.skyTop : t.skyBottom;
      for (let s = 0; s <= seg; s++) {
        const o = r * (seg + 1) + s, a = s / seg * Math.PI * 2;
        pos[o * 3] = Math.cos(a) * c * 5; pos[o * 3 + 1] = y * 5; pos[o * 3 + 2] = Math.sin(a) * c * 5;
        for (let j = 0; j < 3; j++) col[o * 4 + j] = Math.round(255 * Math.min(1, Math.max(0, t.skyHorizon[j] + (to[j] - t.skyHorizon[j]) * k)));
        col[o * 4 + 3] = 255;
        if (r && s) idx.push(o - 1, o, o - seg - 1, o - 1, o - seg - 1, o - seg - 2);
      }
    });
    const data = new ArrayBuffer(n * 16); interleave(data, 0, pos, col);
    sky = { ...mesh(data, new Uint16Array(idx)), count: idx.length };
  }
  function buildScene() {
    freeBuf(opaque); freeBuf(clear);
    opaque = batch(chunks.filter((c) => !c.translucent && c.idx.length)); clear = batch(chunks.filter((c) => c.translucent && c.idx.length));
    if (theme) buildSky(theme);
    gl.bindVertexArray(null);
  }
  function buildModels() {
    for (const m of gpuModels) freeBuf(m);
    gpuModels = models.map((m) => {
      const data = new ArrayBuffer(m.pos.length / 3 * 16); interleave(data, 0, m.pos, m.col);
      const g = mesh(data, m.idx);
      for (let l = 2; l < 6; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1); }
      return { ...g, count: m.idx.length, rad: m.rad, n: 0, start: 0 };
    });
    gl.bindVertexArray(null);
  }
  function buildSkins() {
    if (skinTex) gl.deleteTexture(skinTex);
    skinTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, skinTex);
    skinSize = 1; for (const s of skins) skinSize = Math.max(skinSize, s.size);
    const w = skinSize * 2, h = skinSize, layers = Math.max(1, skins.length);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(w)) + 1, gl.RGBA8, w, h, layers);
    skins.forEach((s, i) => {
      let px = s.pixels;
      if (s.size !== skinSize) { // odd one out: stretch it
        const src = new Uint32Array(px.slice().buffer), dst = new Uint32Array(w * h), k = s.size / skinSize;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dst[y * w + x] = src[Math.floor(y * k) * s.size * 2 + Math.floor(x * k)];
        px = new Uint8Array(dst.buffer);
      }
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    });
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, software ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function build() {
    multi = gl.getExtension('WEBGL_multi_draw');
    pChunk = program(vsChunk(false), FS_COLOR); pGlass = program(vsChunk(true), FS_COLOR_A); pModel = program(VS_MODEL, FS_COLOR);
    pSky = program(VS_SKY, FS_COLOR); pSun = program(VS_SUN, FS_SUN); pShadow = program(VS_SHADOW, FS_SHADOW);
    pPart = program(VS_PART, FS_PART); pMarble = program(VS_MARBLE, fsMarble(software));
    // an octagon, not a square: a fifth fewer pixels for round things
    const o = 1 / Math.cos(Math.PI / 8), ring = new Float32Array(16);
    // strip order: D3D has no triangle fans and ANGLE would have to emulate them
    [0, 1, 7, 2, 6, 3, 5, 4].forEach((k, i) => { ring[i * 2] = Math.cos((k + 0.5) * Math.PI / 4) * o; ring[i * 2 + 1] = Math.sin((k + 0.5) * Math.PI / 4) * o; });
    quad = buffer(gl.ARRAY_BUFFER, ring, gl.STATIC_DRAW);
    shadowCap = partCap = modelCap = 0;
    const disc = (inst: boolean) => { const v = vao(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr(0, 2, gl.FLOAT, false, 0, 0); return { v, b: inst ? gl.createBuffer()! : null }; };
    sun = { vao: disc(false).v, count: 8 };
    const inst8 = (b: WebGLBuffer) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); attr(2, 4, gl.FLOAT, false, 32, 0, 1); attr(3, 4, gl.FLOAT, false, 32, 16, 1); };
    const s = disc(true); shadowBuf = s.b!; inst8(shadowBuf); shadow = { vao: s.v, count: 8 };
    const p = disc(true); partBuf = p.b!; inst8(partBuf); part = { vao: p.v, count: 8 };
    modelBuf = gl.createBuffer()!;
    marbleBuf = buffer(gl.ARRAY_BUFFER, marbleData.byteLength, gl.DYNAMIC_DRAW);
    const geo = (seg: number, rows: number[]): GeoBuf => {
      const d = dome(seg, rows), v = vao(); buffer(gl.ARRAY_BUFFER, d.v, gl.STATIC_DRAW); attr(0, 4, gl.FLOAT, false, 0, 0);
      buffer(gl.ELEMENT_ARRAY_BUFFER, d.i, gl.STATIC_DRAW);
      for (let l = 2; l < 6; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1); }
      return { vao: v, count: d.i.length };
    };
    fine = geo(32, [0.18, 0.36, 0.54, 0.7, 0.86, 1]); coarse = geo(16, [0.55, 1]);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.disable(gl.DITHER);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    // forget handles from a previous context, they are dead
    sky = opaque = clear = skinTex = null; gpuModels = [];
    buildScene(); buildModels(); buildSkins();
  }

  function inFrustum(x: number, y: number, z: number, r: number): boolean {
    for (let i = 0; i < 24; i += 4) if (planes[i] * x + planes[i + 1] * y + planes[i + 2] * z + planes[i + 3] < -r) return false;
    return true;
  }
  /** Cull, sort (insertion sort on last frame's order, so nearly free) and draw. dir +1 = front to back, -1 = back to front. */
  function drawBatch(b: Batch, eye: Frame['eye'], fogFar: number, dir: number) {
    const { chunks: cs, order, key, first, count, off, cnt } = b, n = cs.length;
    for (let i = 0; i < n; i++) {
      const c = cs[i], dx = c.cx - eye[0], dy = c.cy - eye[1], dz = c.cz - eye[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      // huge chunks (the ground) go late when drawing front to back: most of them is behind something
      key[i] = d > c.far || d - c.rad > fogFar || !inFrustum(c.cx, c.cy, c.cz, c.rad) ? Infinity : dir * (d + (dir > 0 ? c.rad * 0.5 : 0));
    }
    for (let i = 1; i < n; i++) { const o = order[i], k = key[o]; let j = i - 1; while (j >= 0 && key[order[j]] > k) { order[j + 1] = order[j]; j--; } order[j + 1] = o; }
    let m = 0;
    for (let i = 0; i < n; i++) {
      const o = order[i]; if (key[o] === Infinity) break;
      stats.triangles += count[o] / 3;
      if (m && off[m - 1] + cnt[m - 1] * 4 === first[o] * 4) cnt[m - 1] += count[o]; else { off[m] = first[o] * 4; cnt[m++] = count[o]; }
    }
    if (!m) return;
    gl.bindVertexArray(b.vao);
    if (multi) { multi.multiDrawElementsWEBGL(gl.TRIANGLES, cnt, 0, gl.UNSIGNED_INT, off, 0, m); stats.draws++; }
    else for (let i = 0; i < m; i++) { gl.drawElements(gl.TRIANGLES, cnt[i], gl.UNSIGNED_INT, off[i]); stats.draws++; }
  }

  function drawModels(f: Frame, t: SceneTheme, fogK: number) {
    const n = f.modelCount, gm = gpuModels; if (!n || !gm.length) return;
    if (n > modelVis.length) { modelVis = new Uint8Array(n * 2); modelData = new Float32Array(n * 2 * MODEL_FLOATS); }
    for (let i = 0; i < gm.length; i++) gm[i].n = 0;
    for (let i = 0; i < n; i++) {
      const d = f.models[i], g = gm[d.model], m = d.m; modelVis[i] = 0; if (!g || d.tint <= 0) continue;
      const s = Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[4] * m[4] + m[5] * m[5] + m[6] * m[6], m[8] * m[8] + m[9] * m[9] + m[10] * m[10]));
      const dx = m[12] - f.eye[0], dy = m[13] - f.eye[1], dz = m[14] - f.eye[2], far = t.fogFar + g.rad * s;
      if (dx * dx + dy * dy + dz * dz > far * far || !inFrustum(m[12], m[13], m[14], g.rad * s)) continue;
      modelVis[i] = 1; g.n++;
    }
    let total = 0; for (let i = 0; i < gm.length; i++) { gm[i].start = total; total += gm[i].n; gm[i].n = 0; }
    if (!total) return;
    for (let i = 0; i < n; i++) if (modelVis[i]) {
      const d = f.models[i], g = gm[d.model], m = d.m, o = (g.start + g.n++) * MODEL_FLOATS;
      for (let k = 0; k < 16; k++) modelData[o + k] = m[k];
      modelData[o + 3] = d.tint;
      modelData[o + 7] = Math.min(1, Math.max(0, (Math.hypot(m[12] - f.eye[0], m[13] - f.eye[1], m[14] - f.eye[2]) - t.fogNear) * fogK));
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, modelBuf);
    if (total > modelCap) { modelCap = Math.max(64, total * 2); gl.bufferData(gl.ARRAY_BUFFER, modelCap * MODEL_FLOATS * 4, gl.DYNAMIC_DRAW); }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, modelData, 0, total * MODEL_FLOATS);
    gl.useProgram(pModel.p); gl.uniformMatrix4fv(pModel.u.u_vp, false, f.viewProj); gl.uniform4f(pModel.u.u_fog, t.fog[0], t.fog[1], t.fog[2], 1);
    for (let i = 0; i < gm.length; i++) {
      const g = gm[i]; if (!g.n) continue;
      gl.bindVertexArray(g.vao);
      for (let l = 0; l < 4; l++) gl.vertexAttribPointer(2 + l, 4, gl.FLOAT, false, 64, g.start * 64 + l * 16);
      gl.drawElementsInstanced(gl.TRIANGLES, g.count, gl.UNSIGNED_INT, 0, g.n);
      stats.draws++; stats.triangles += g.count / 3 * g.n;
    }
  }

  function drawMarbles(f: Frame, t: SceneTheme, fogK: number) {
    const e = f.eye; let n = 0;
    for (let i = 0; i < f.marbleCount && n < MAX_MARBLES; i++) {
      const m = f.marbles[i]; if (m.alpha <= 0.004 || !inFrustum(m.x, m.y, m.z, m.r)) continue;
      const d = Math.hypot(m.x - e[0], m.y - e[1], m.z - e[2]); if (d - m.r > t.fogFar) continue;
      marbleKey[i] = d; let j = n++ - 1; // back to front, so that smooth edges blend over what is behind
      while (j >= 0 && marbleKey[marbleOrder[j]] < d) { marbleOrder[j + 1] = marbleOrder[j]; j--; } marbleOrder[j + 1] = i;
    }
    if (!n || !skins.length) return;
    const pixK = 2 / (f.proj[5] * H); let far = 0;
    for (let k = 0, o = 0; k < n; k++, o += MARBLE_FLOATS) {
      const m = f.marbles[marbleOrder[k]], d = marbleKey[marbleOrder[k]], D = marbleData, s = m.skin >= 0 && m.skin < skins.length ? m.skin : 0, sk = skins[s];
      const pix = Math.max(d - m.r * 0.5, m.r * 0.1) * pixK / m.r; if (pix * FINE_RADIUS_PX > 1) far = k + 1;
      D[o] = m.x; D[o + 1] = m.y; D[o + 2] = m.z; D[o + 3] = m.r; D[o + 4] = m.qx; D[o + 5] = m.qy; D[o + 6] = m.qz; D[o + 7] = m.qw;
      D[o + 8] = s; D[o + 9] = m.alpha; D[o + 10] = Math.min(1, Math.max(0, (d - t.fogNear) * fogK)); D[o + 11] = pix;
      D[o + 12] = sk.gloss; D[o + 13] = sk.metal; D[o + 14] = sk.glass; D[o + 15] = Math.max(0, Math.log2(skinSize / Math.PI * pix));
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, marbleBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, marbleData, 0, n * MARBLE_FLOATS);
    const u = pMarble.u; gl.useProgram(pMarble.p); gl.uniformMatrix4fv(u.u_vp, false, f.viewProj);
    gl.uniform3f(u.u_eye, e[0], e[1], e[2]); gl.uniform3f(u.u_sun, t.sun[0], t.sun[1], t.sun[2]);
    gl.uniform3f(u.u_top, t.skyTop[0], t.skyTop[1], t.skyTop[2]); gl.uniform3f(u.u_hor, t.skyHorizon[0], t.skyHorizon[1], t.skyHorizon[2]);
    gl.uniform3f(u.u_bot, t.skyBottom[0], t.skyBottom[1], t.skyBottom[2]); gl.uniform3f(u.u_fog, t.fog[0], t.fog[1], t.fog[2]); gl.uniform1f(u.u_amb, t.ambient);
    marbleRun(coarse, 16, 0, far); marbleRun(fine, 32, far, n - far);
  }
  function marbleRun(g: GeoBuf, seg: number, start: number, n: number) {
    if (!n) return;
    gl.bindVertexArray(g.vao); gl.uniform1f(pMarble.u.u_seg, 1 / Math.cos(Math.PI / seg) - 1);
    for (let l = 0; l < 4; l++) gl.vertexAttribPointer(2 + l, 4, gl.FLOAT, false, 64, start * 64 + l * 16);
    gl.drawElementsInstanced(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0, n); stats.draws++; stats.triangles += g.count / 3 * n;
  }
  /** Upload count records of 8 floats; returns the buffer's capacity in records. */
  function upload8(buf: WebGLBuffer, cap: number, data: Float32Array, count: number): number {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    if (count > cap) { cap = Math.max(64, count * 2); gl.bufferData(gl.ARRAY_BUFFER, cap * 32, gl.DYNAMIC_DRAW); }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * 8); return cap;
  }
  function chunkUniforms(p: Prog, f: Frame, t: SceneTheme, fogK: number) {
    gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.u_vp, false, f.viewProj); gl.uniform3f(p.u.u_eye, f.eye[0], f.eye[1], f.eye[2]);
    gl.uniform4f(p.u.u_fog, t.fog[0], t.fog[1], t.fog[2], 1); gl.uniform2f(p.u.u_fogR, t.fogNear, fogK);
  }

  function render(f: Frame) {
    if (lost || disposed || !theme) return; const hz = f.haze ?? 1, t = hz === 1 ? theme : { ...theme, fogNear: theme.fogNear * hz, fogFar: theme.fogFar * hz };
    const e = f.eye, v = f.view, fogK = 1 / Math.max(1e-3, t.fogFar - t.fogNear);
    stats.triangles = stats.draws = 0; frustumPlanes(planes, f.viewProj);
    // the sky covers every pixel the scene does not, but clearing colour too lets tilers and SwiftShader skip a load
    gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (opaque) { chunkUniforms(pChunk, f, t, fogK); drawBatch(opaque, e, t.fogFar, 1); }
    drawModels(f, t, fogK);

    if (sky) {
      gl.depthMask(false);
      gl.useProgram(pSky.p); gl.uniformMatrix4fv(pSky.u.u_vp, false, f.viewProj); gl.uniform3f(pSky.u.u_eye, e[0], e[1], e[2]);
      gl.bindVertexArray(sky.vao); gl.drawElements(gl.TRIANGLES, sky.count, gl.UNSIGNED_SHORT, 0); stats.draws++;
    }
    gl.enable(gl.BLEND);
    const s = t.sun;
    if (-(v[2] * s[0] + v[6] * s[1] + v[10] * s[2]) > 0.2) { // only when the camera looks its way
      let ax = s[2], az = -s[0]; const l = Math.hypot(ax, az); if (l < 1e-3) { ax = 1; az = 0; } else { ax /= l; az /= l; }
      const u = pSun.u; gl.useProgram(pSun.p); gl.uniformMatrix4fv(u.u_vp, false, f.viewProj); gl.uniform3f(u.u_eye, e[0], e[1], e[2]); gl.uniform3f(u.u_sun, s[0], s[1], s[2]);
      gl.uniform3f(u.u_x, ax, 0, az); gl.uniform3f(u.u_y, s[1] * az, s[2] * ax - s[0] * az, -s[1] * ax);
      gl.uniform3f(u.u_col, 0.6 + 0.4 * t.skyHorizon[0], 0.55 + 0.42 * t.skyHorizon[1], 0.45 + 0.42 * t.skyHorizon[2]);
      gl.bindVertexArray(sun.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 8); stats.draws++;
    }
    if (f.shadowCount) {
      shadowCap = upload8(shadowBuf, shadowCap, f.shadows, f.shadowCount);
      gl.useProgram(pShadow.p); gl.uniformMatrix4fv(pShadow.u.u_vp, false, f.viewProj); gl.uniform3f(pShadow.u.u_eye, e[0], e[1], e[2]);
      gl.bindVertexArray(shadow.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 8, f.shadowCount); stats.draws++;
    }
    gl.depthMask(true); drawMarbles(f, t, fogK); gl.depthMask(false);
    if (clear) { chunkUniforms(pGlass, f, t, fogK); drawBatch(clear, e, t.fogFar, -1); }
    if (f.particleCount) {
      partCap = upload8(partBuf, partCap, f.particles, f.particleCount);
      gl.useProgram(pPart.p); gl.uniformMatrix4fv(pPart.u.u_vp, false, f.viewProj);
      gl.uniform3f(pPart.u.u_x, v[0], v[4], v[8]); gl.uniform3f(pPart.u.u_y, v[1], v[5], v[9]);
      gl.bindVertexArray(part.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 8, f.particleCount); stats.draws++;
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }

  const onLost = (e: Event) => { e.preventDefault(); lost = true; };
  const onRestored = () => { if (disposed) return; build(); gl.viewport(0, 0, W, H); lost = false; };
  build();
  canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onRestored);

  return {
    kind: 'webgl', software, stats, render,
    setScene(t, c) { theme = t; chunks = c; if (!lost) buildScene(); },
    setModels(m) { models = m; if (!lost) buildModels(); },
    setSkins(s) { skins = s; if (!lost) buildSkins(); },
    resize(cssW, cssH, scale) {
      W = Math.max(1, Math.round(cssW * scale)); H = Math.max(1, Math.round(cssH * scale));
      if (canvas.width !== W) canvas.width = W; if (canvas.height !== H) canvas.height = H;
      gl.viewport(0, 0, W, H);
    },
    dispose() {
      disposed = true; canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
