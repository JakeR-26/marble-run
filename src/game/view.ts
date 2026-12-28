import type { Frame, MarbleDraw, MarbleLook, MeshChunk, ModelDraw, ModelMesh, Renderer, Skin, Track, Vec3 } from '../types.ts';
import { MARBLE_R } from '../types.ts';
import { SIZES } from '../sim/world.ts';
import { createGlRenderer } from '../render/gl.ts';
import { createSoftRenderer } from '../render/soft.ts';
import { buildTrackMesh, obstacleModels } from '../render/trackmesh.ts';
import { buildScenery } from '../render/scenery.ts';
import { THEMES } from '../render/themes.ts';
import { hatModels } from '../render/hats.ts';
import { makeSkin } from '../render/skins.ts';
import type { ChaseCam } from '../render/camera.ts';
import type { Fx } from '../render/fx.ts';
import type { Quality } from '../ui/index.ts';

const MAX_MARBLES = 12, q = new URLSearchParams(location.search);

type Gadgets = { models: ModelMesh[]; draw(track: Track, timeSec: number, out: ModelDraw[], startCount: number, eye: Vec3, modelBase?: number, raceTime?: number): number };
/** Everything drawn for one track, made in parts so that it can be spread over many frames. */
interface Built { mesh: MeshChunk[] | null; scenery: MeshChunk[] | null; obst: Gadgets | null }

/** Owns the canvas: picks a renderer, keeps the frame rate up by scaling resolution, and turns game state into a Frame. */
export class View {
  canvas: HTMLCanvasElement; r!: Renderer; software = false;
  private scale = 1; private cap = 1; private floor = 0.4; private quality: Quality = 'auto';
  private hats = hatModels(); private obst: Gadgets | null = null; private models: ModelMesh[] = [];
  private track: Track | null = null; private chunks: MeshChunk[] = []; private built = new Map<string, Built>();
  private skins: Skin[] = []; private skinKeys: string[] = []; private want: string[] = []; private looks: MarbleLook[] = []; private cache = new Map<string, Skin>(); private skinSize = 128;
  private ms = 16; private frames = 0; private since = 0; private bad = 0; private calm = 0; private raisedAt = -1e9; private raiseWait = 6000;
  private probe = 0; private t0 = 0; private costs = new Float32Array(9); private pixel = new Uint8Array(4);
  readonly frame: Frame;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.frame = {
      eye: [0, 0, 0], view: new Float32Array(16), proj: new Float32Array(16), viewProj: new Float32Array(16), time: 0,
      marbles: Array.from({ length: MAX_MARBLES }, (): MarbleDraw => ({ x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, r: MARBLE_R, skin: 0, alpha: 1 })), marbleCount: 0,
      models: Array.from({ length: 200 }, (): ModelDraw => ({ model: 0, m: new Float32Array(16), tint: 1 })), modelCount: 0,
      particles: new Float32Array(8), particleCount: 0, shadows: new Float32Array(MAX_MARBLES * 8), shadowCount: 0,
    };
    this.pick(); this.applyQuality(); addEventListener('resize', () => { if (innerWidth && innerHeight) this.applyQuality(true); });
  }
  private pick() {
    let gl: ReturnType<typeof createGlRenderer> = null;
    if (q.get('r') !== 'soft') try { gl = createGlRenderer(this.canvas); } catch (e) { console.warn('WebGL failed, drawing on the CPU', e); }
    if (gl) { this.watch(this.canvas); this.r = gl; this.software = gl.software; this.skinSize = gl.software ? 96 : 256; } else this.useSoft();
  }
  /** A lost context normally comes back within a moment and the renderer rebuilds itself. If it does not, carry on without. */
  private watch(c: HTMLCanvasElement) {
    let timer = 0; const wait = () => { timer = window.setTimeout(() => { if (this.canvas !== c) return; if (document.hidden) wait(); else { this.useSoft(); this.applyQuality(); } }, 3000); };
    c.addEventListener('webglcontextlost', () => { clearTimeout(timer); if (this.canvas === c) wait(); }); c.addEventListener('webglcontextrestored', () => clearTimeout(timer));
  }
  /** WebGL is missing or hopeless: draw on the CPU. A canvas that ever had a WebGL context can't get a 2D one, so swap it. */
  private useSoft() {
    this.r?.dispose(); const c = this.canvas.cloneNode(false) as HTMLCanvasElement; this.canvas.replaceWith(c); this.canvas = c;
    this.r = createSoftRenderer(c); this.software = true; this.skinSize = 96; this.cache.clear(); this.skinKeys = [];
    if (this.track) { this.r.setScene(THEMES[this.track.theme], this.chunks); this.r.setModels(this.models); }
    this.r.setSkins(this.skins); // until they are repainted at the new size
  }
  get info() { return `${this.r.kind}${this.software && this.r.kind === 'webgl' ? ' (cpu)' : ''} x${this.scale.toFixed(2)}`; }
  setQuality(k: Quality) { if (k === this.quality) return; this.quality = k; this.applyQuality(); }
  /** keep: the window changed, not the machine, so stay as far below the cap as we had to go. */
  private applyQuality(keep = false) {
    const part = keep ? this.scale / this.cap : 1;
    const dpr = Math.min(devicePixelRatio || 1, 2), soft = this.r.kind === 'software', px = Math.max(1, innerWidth * innerHeight), fit = (target: number) => Math.min(1, Math.sqrt(target / px));
    // pixel budgets: the CPU renderers get a fixed number of pixels whatever the window size
    const budget = soft ? { low: 480 * 270, auto: 640 * 360, medium: 640 * 360, high: 900 * 506 } : this.software ? { low: 640 * 360, auto: 860 * 484, medium: 860 * 484, high: 1280 * 720 } : null;
    if (budget) { this.cap = fit(budget[this.quality]); this.floor = fit(soft ? 420 * 236 : 560 * 315); }
    else { this.cap = { low: 0.6, medium: 1, high: dpr, auto: Math.min(dpr, 1.5) }[this.quality]; this.floor = 0.5; }
    this.floor = Math.min(this.floor, this.cap); const f = +(q.get('scale') ?? 0); if (f) this.cap = this.floor = f; this.scale = Math.max(this.floor, this.cap * part); this.resize();
  }
  private resize() { this.frames = this.since = this.bad = this.calm = this.probe = 0; this.r.resize(innerWidth, innerHeight, this.scale); }
  /**
   * Feed the real time between animation frames, and when this frame's work began.
   * A long gap alone proves nothing: battery savers and some screens run at 30 Hz, and then fewer pixels only look worse.
   * So a slow spell (or the wish to go up again) starts a probe that times the drawing itself over a few frames; see judge().
   */
  pace(gap: number, t0: number) {
    this.t0 = t0; if (gap > 2000) return; // was hidden or asleep
    gap = Math.min(gap, 250); this.ms += (gap - this.ms) * 0.06; this.since += gap; if ((++this.frames < 40 && this.since < 2000) || this.probe) return;
    if (this.ms > 23) this.bad += gap; else this.bad = Math.min(this.bad, 0);
    if (this.scale < this.cap - 0.01) this.calm += gap;
    if (this.bad > 500 || this.calm > this.raiseWait) this.probe = this.costs.length;
  }
  /** cost: typical ms spent drawing one frame. */
  private judge(cost: number) {
    const slow = this.ms > 23, now = performance.now(), goal = this.software && this.r.kind === 'webgl' ? 11 : 14.5; this.bad = this.calm = 0;
    if (slow && cost > goal) {
      if (this.scale > this.floor + 0.01) { this.scale = Math.max(this.floor, this.scale * Math.min(0.9, Math.max(0.6, Math.sqrt(12 / cost)))); if (now - this.raisedAt < 6000) this.raiseWait = Math.min(120000, this.raiseWait * 2); this.resize(); }
      else if (this.software && this.r.kind === 'webgl' && cost > 26 && !q.get('r')) { this.useSoft(); this.applyQuality(); }
      else this.bad = -5000;
    } else if (this.scale < this.cap - 0.01 && cost * 1.4 < goal) { this.raisedAt = now; this.scale = Math.min(this.cap, this.scale * 1.12); this.resize(); }
    else { this.bad = -8000; this.raiseWait = Math.min(120000, this.raiseWait * 1.5); } // not our doing, or no room to go up: look again later
  }
  get fps() { return 1000 / this.ms; }

  /** Build one part (0 track, 1 scenery, 2 gadgets) of a track's looks ahead of time. Only this track and the one being shown are kept. */
  warm(t: Track, part: number): Built {
    let c = this.built.get(t.id); if (!c) { for (const k of this.built.keys()) if (k !== this.track?.id) this.built.delete(k); this.built.set(t.id, (c = { mesh: null, scenery: null, obst: null })); }
    if (part === 0) c.mesh ??= buildTrackMesh(t, t.theme); else if (part === 1) c.scenery ??= buildScenery(t, t.theme); else c.obst ??= obstacleModels(t.theme); return c;
  }
  /** Meshes that were built elsewhere. */
  adopt(t: Track, mesh: MeshChunk[], scenery: MeshChunk[]) { const c = this.warm(t, 2); c.mesh ??= mesh; c.scenery ??= scenery; }
  setTrack(t: Track) {
    if (t === this.track) return; this.warm(t, 0); this.warm(t, 1); const c = this.warm(t, 2); this.track = t; for (const k of this.built.keys()) if (k !== t.id) this.built.delete(k);
    this.chunks = [...c.mesh!, ...c.scenery!]; this.obst = c.obst!; this.models = [...this.hats.models, ...this.obst.models];
    this.r.setScene(THEMES[t.theme], this.chunks); this.r.setModels(this.models);
  }
  setLooks(l: MarbleLook[]) { this.looks = l; this.refreshSkins(); }
  look(i: number) { return this.looks[i]; }
  private refreshSkins() { this.want = this.looks.map((l) => [l.a, l.b, l.c, l.pattern, l.finish].join()); }
  /** Paint at most one missing skin per call (tens of ms each), then hand over the set. The lobby calls it too, so that the race starts smoothly. */
  stepSkins() {
    if (this.want.length === this.skinKeys.length && this.want.every((k, i) => k === this.skinKeys[i])) return;
    for (let i = 0; i < this.want.length; i++) if (!this.cache.has(this.want[i])) { this.cache.set(this.want[i], makeSkin(this.looks[i], this.skinSize)); return; }
    this.skinKeys = this.want.slice(); this.skins = this.want.map((k) => this.cache.get(k)!); this.r.setSkins(this.skins);
    if (this.cache.size > 40) for (const k of this.cache.keys()) if (!this.want.includes(k)) this.cache.delete(k);
  }

  /** ---- one frame: begin(), marble() for each, end() ---- */
  begin(cam: ChaseCam, time: number) { const f = this.frame; f.eye = cam.eye; f.view = cam.view; f.proj = cam.proj; f.viewProj = cam.viewProj; f.haze = cam.haze; f.time = time; f.marbleCount = f.modelCount = f.shadowCount = 0; }
  /** p: x,y,z,quat. surface normal n and height above it for the shadow; height < 0 = no shadow */
  marble(i: number, p: Float32Array, alpha: number, ground: Float32Array | null, hat = true) {
    const f = this.frame, m = f.marbles[f.marbleCount++], l = this.looks[i];
    const r = (m.r = SIZES[l?.size ?? 'medium'].r), k = r / MARBLE_R;
    m.x = p[0]; m.y = p[1]; m.z = p[2]; m.qx = p[3]; m.qy = p[4]; m.qz = p[5]; m.qw = p[6]; m.skin = Math.min(i, Math.max(0, this.skins.length - 1)); m.alpha = alpha;
    const h = l && hat ? this.hats.index(l.hat) : -1;
    if (h >= 0) { const d = f.models[f.modelCount++], a = d.m, yaw = Math.hypot(p[7], p[9]) > 0.6 ? (this.yaws[i] = Math.atan2(p[7], p[9])) : this.yaws[i], c = Math.cos(yaw), s = Math.sin(yaw); d.model = h; d.tint = 1; a.fill(0); a[0] = c * k; a[2] = -s * k; a[5] = k; a[8] = s * k; a[10] = c * k; a[12] = p[0]; a[13] = p[1]; a[14] = p[2]; a[15] = 1; }
    if (ground) { const o = f.shadowCount++ * 8, s = f.shadows; for (let q = 0; q < 6; q++) s[o + q] = ground[q]; s[o + 6] = r * (1.05 + ground[6] * 0.12); s[o + 7] = 0.5 / (1 + ground[6] * 0.5) * alpha; }
  }
  private parts = new Float32Array(1000 * 8);
  /** Extra lights for this frame, in the particle format (the run down the course before a race). */
  readonly lights = new Float32Array(400 * 8); lit = 0;
  private yaws = new Float32Array(MAX_MARBLES);
  end(track: Track, simTime: number, raceTime: number, fx: Fx) {
    this.stepSkins(); const f = this.frame; if (!this.skins.length) f.marbleCount = 0;
    f.modelCount += this.obst!.draw(track, simTime, f.models, f.modelCount, f.eye, this.hats.models.length, raceTime);
    // thin out particles right in front of the lens: they hide the road and cost the CPU renderers a lot of fill
    const a = fx.particles, b = this.parts, e = f.eye; let n = 0;
    for (let i = 0, o = 0; i < fx.count; i++, o += 8) { const d = Math.hypot(a[o] - e[0], a[o + 1] - e[1], a[o + 2] - e[2]), k = (d - 2.5) / 5; if (k <= 0.05) continue; for (let j = 0; j < 8; j++) b[n + j] = a[o + j]; if (k < 1) b[n + 7] *= k; n += 8; }
    if (this.lit) { b.set(this.lights.subarray(0, this.lit * 8), n); n += this.lit * 8; this.lit = 0; }
    f.particles = b; f.particleCount = n >> 3; if (!this.probe) { this.r.render(f); return; }
    const gl = this.r.kind === 'webgl' ? this.canvas.getContext('webgl2') : null, t = gl ? performance.now() : this.t0; this.r.render(f);
    if (gl) { if (gl.isContextLost()) { this.probe = 0; return; } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.pixel); } // GL works in another process: only reading back waits for it
    this.costs[--this.probe] = performance.now() - t; if (!this.probe) this.judge(this.costs.sort()[this.costs.length >> 1]);
  }
}
