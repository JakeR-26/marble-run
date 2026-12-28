import type { SimEvent, ThemeId } from '../types.ts';
import type { Sample } from './synth.ts';
import { paint, RATE, SAMPLES } from './synth.ts';
import { Music } from './music.ts';

export type Gadget = 'piston' | 'gate' | 'windmill' | 'hammer' | 'flipper' | 'trapOpen' | 'trapShut';
export type UiSound = 'tap' | 'back' | 'pick' | 'start' | 'error';
type Surface = 'rollWood' | 'rollPlastic' | 'rollGlass' | 'rollMetal';
const SURFACE: Record<string, Surface> = { wood: 'rollWood', glass: 'rollGlass', metal: 'rollMetal' }; // everything else is plastic
const MAX_VOICES = 14, FAR = 55;
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

/**
 * Every sound in the game. Silent until unlock() is called from a click or key press; without WebAudio all methods do nothing.
 * Per frame: roll() for the player's own marble, then update(). Samples are painted once, a few per frame, after unlock().
 */
export class Sound {
  private ctx: BaseAudioContext | null = null; private master!: GainNode; private sfx!: GainNode; private tunes!: GainNode;
  private buf = new Map<Sample, AudioBuffer>(); private todo: Sample[] = [];
  private vol = 0.8; private mute = false; private musicVol = 0.6; private voices = 0; private lastAt = new Map<Sample, number>();
  private roller: { src: AudioBufferSourceNode; gain: GainNode; kind: Surface } | null = null; private tone!: BiquadFilterNode; private rollGain!: GainNode;
  private wind: { src: AudioBufferSourceNode; gain: GainNode } | null = null; private speed = 0; private touch = false; private surface: Surface = 'rollPlastic'; private rollAge = 1; private since = 1;
  private fall: { src: AudioBufferSourceNode; gain: GainNode } | null = null; private goAt = -9;
  private theme: ThemeId | null = null; private tuneOn = false; private score: Music;
  private hum: { src: AudioBufferSourceNode; gain: GainNode } | null = null; private tow: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** The tune runs on its own clock, so that it can be sped up without knowing about it. */ private tempo = 1; private wantTempo = 1; private beat = 0; private beatAt = 0;

  constructor() { this.score = new Music((s, when, rate, g) => this.play(s, when, rate, g)); }

  /** Call from a user gesture; safe to call on every one. */
  unlock() {
    if (!this.ctx) {
      const A = (globalThis as any).AudioContext ?? (globalThis as any).webkitAudioContext; if (!A) return;
      try { this.attach(new A({ latencyHint: 'interactive' })); } catch { this.ctx = null; return; }
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) { this.speed = 0; this.since = 1; this.rumble(); this.belt(0); this.draft(0); } });
    }
    const c = this.ctx as AudioContext; if (c.state === 'suspended' && c.resume) c.resume().catch(() => {});
  }
  /** Build the graph in a given context (tests use an OfflineAudioContext). */
  attach(ctx: BaseAudioContext) {
    this.ctx = ctx; this.buf.clear(); this.todo = SAMPLES.slice(); this.voices = 0; this.roller = this.wind = this.fall = this.hum = this.tow = null;
    const g = (v: number, to: AudioNode) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); return n; };
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12; lim.connect(ctx.destination);
    this.master = g(this.level(), lim); this.sfx = g(0.6, this.master); this.tunes = g(0, this.master);
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 500; this.tone.Q.value = 0.4; this.rollGain = g(0, this.sfx); this.tone.connect(this.rollGain);
  }
  /** 0..1 */
  setVolume(v: number) { this.vol = clamp(+v || 0, 0, 1); this.applyLevel(); }
  setMuted(b: boolean) { this.mute = b; this.applyLevel(); }
  /** 0..1, relative to the effects */
  setMusicVolume(v: number) { this.musicVol = clamp(+v || 0, 0, 1); if (this.ctx && this.tuneOn) this.tunes.gain.setTargetAtTime(this.musicVol * 0.55, this.ctx.currentTime, 0.1); }
  private level() { return this.mute ? 0 : this.vol * this.vol * 1.25; }
  private applyLevel() { if (this.ctx) this.master.gain.setTargetAtTime(this.level(), this.ctx.currentTime, 0.03); }

  private get(s: Sample): AudioBuffer {
    let b = this.buf.get(s); if (b) return b;
    const d = paint(s); b = this.ctx!.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); this.buf.set(s, b); return b;
  }
  private start(s: Sample, when: number, rate: number, gain: number, to: AudioNode, loop = false) {
    const c = this.ctx!, src = c.createBufferSource(), g = c.createGain(); src.buffer = this.get(s); src.loop = loop; src.playbackRate.value = rate; g.gain.value = gain; src.connect(g); g.connect(to);
    src.start(when); return { src, gain: g };
  }
  private note(s: Sample, when: number, rate: number, gain: number) { if (this.ctx && !this.mute && this.vol > 0) { const v = this.start(s, when, rate, gain, this.tunes); v.src.onended = () => v.gain.disconnect(); } }
  /** From the tune: its time to real time. In the final stretch everything goes up a tone and the bass gets a partner. */
  private play(s: Sample, when: number, rate: number, gain: number) {
    const at = this.beatAt + (when - this.beat) / this.tempo, up = this.wantTempo > 1 && s !== 'kick' && s !== 'shaker' && s !== 'clap' ? 1.1225 : 1;
    this.note(s, at, rate * up, gain); if (up > 1 && s === 'bass') { this.note('pluck', at, rate * up, gain * 0.6); this.note('shaker', at, 1.1, 0.2); }
  }
  /** One-shot with a voice cap: when it is busy only the louder sounds get through, and the same sample never piles up on itself. */
  private hit(s: Sample, gain: number, rate = 1, spread = 0.06, gap = 0.035) {
    const c = this.ctx; if (!c || this.mute || this.vol <= 0 || gain < 0.02) return null;
    const now = c.currentTime; if (now - (this.lastAt.get(s) ?? -9) < gap || this.voices >= MAX_VOICES || (this.voices > MAX_VOICES * 0.6 && gain < 0.18)) return null;
    this.lastAt.set(s, now); this.voices++;
    const v = this.start(s, now, rate * (1 + (Math.random() * 2 - 1) * spread), Math.min(1, gain), this.sfx); v.src.onended = () => { this.voices--; v.gain.disconnect(); }; return v;
  }

  /** distance: metres from the listener's marble (or camera) to the event. isMe: the player's own marble is involved. */
  event(e: SimEvent, isMe: boolean, distance: number) {
    if (!this.ctx || (!isMe && distance > FAR)) return;
    const near = isMe ? 1 : 0.7 / (1 + (Math.max(0, distance) / 8) ** 2), k = clamp(e.strength / 14, 0, 1), punch = near * (0.12 + 0.88 * k ** 0.8);
    switch (e.type) {
      case 'hit': if (k > 0.4) { this.hit('clackHard', punch, 1.12 - 0.22 * k, 0.09); if (isMe) this.hit('thud', punch * (k - 0.2), 1.5 - 0.7 * k, 0.05, 0.1); } else this.hit('clack', punch * 1.15, 1.08, 0.12); break;
      case 'wall': this.hit('knock', punch * 0.9, (this.surface === 'rollGlass' ? 1.7 : this.surface === 'rollWood' ? 0.9 : 1.15) - 0.2 * k, 0.08, 0.06); break;
      case 'peg': this.hit('tock', punch, 1.05 - 0.2 * k, 0.1); break;
      case 'bumper': if (e.j === -2) { this.hit('boom', isMe ? 0.95 : near * 0.6, 1, 0.08, 0.06); if (isMe) this.hit('whoosh', 0.5, 0.75); } else this.hit('boing', near * 0.8, 1, 0.08, 0.08); break;
      case 'hop': this.hit('boing', isMe ? 0.32 : near * 0.2, 1.7, 0.08, 0.06); if (e.j === -2) this.hit('whoosh', isMe ? 0.45 : near * 0.25, 1.8, 0.05, 0.06); break;
      case 'dash': this.hit('whoosh', isMe ? 0.6 : near * 0.45, 1.45, 0.06, 0.08); break;
      case 'land': if (isMe) this.hush(); this.hit('thud', punch, 1.15 - 0.3 * k, 0.05, 0.07); if (isMe && k > 0.3) this.hit('knock', punch * 0.4, 0.8); break;
      case 'pad': this.hit('whoosh', near * 0.55, 1, 0.05, isMe ? 0.2 : 0.3); break;
      case 'fall': if (isMe) { this.hush(); this.fall = this.hit('whistle', 0.4, 1, 0.02); } else this.hit('whistle', near * 0.25, 1.15, 0.1, 0.4); break;
      case 'respawn': if (isMe) this.hush(); this.hit('pop', near * 0.65, 1, 0.05, 0.08); break;
      case 'shortcut': this.hit('jingle', isMe ? 0.6 : near * 0.25, 1, 0, 0.3); break;
      case 'finish': if (isMe) this.hit('fanfare', 0.7, 1, 0, 1); else this.hit('ding', 0.22 + near * 0.2, 1, 0.02, 0.1); break;
      case 'go': this.countdown(0); break;
    }
  }
  private hush() { const f = this.fall; if (f && this.ctx) { const t = this.ctx.currentTime; f.gain.gain.setTargetAtTime(0, t, 0.02); f.src.stop(t + 0.12); } this.fall = null; }

  /** The player's own marble. surfaceStyle: Ribbon.style under it. */
  roll(speed: number, grounded: boolean, surfaceStyle: string) { this.speed = Number.isFinite(speed) ? speed : 0; this.touch = grounded; this.surface = SURFACE[surfaceStyle] ?? 'rollPlastic'; this.rollAge = 0; }

  /** 3, 2, 1 = beeps, 0 = the gate drops. The sim's 'go' event does the same; whichever comes first is heard. */
  countdown(n: number) {
    const c = this.ctx; if (!c) return;
    if (n > 0) this.hit('bmx', 0.42, 1, 0, 0.2); else if (c.currentTime - this.goAt > 1.5) { this.goAt = c.currentTime; this.hit('bmxGo', 0.34, 1, 0, 0.5); this.hit('clank', 0.95, 1, 0.02, 0.5); this.hit('thud', 0.7, 0.8); this.cheer(0.45); }
  }
  /** level 0..1; a win deserves the most */
  cheer(level: number) { this.hit('cheer', level, 0.94 + 0.12 * level, 0.05, 0.6); if (level > 0.8) this.hit('cheer', level * 0.6, 1.24, 0.03, 0); }
  /** A machine near the player's marble slams, flicks or swishes past. Quiet: when it is busy these are the first to go. */
  gadget(kind: Gadget, distance: number) {
    const g = 1 / (1 + (distance / 7) ** 2);
    if (kind === 'piston') this.hit('thud', g * 0.5, 1.5, 0.08, 0.05); else if (kind === 'gate') { this.hit('clank', g * 0.34, 0.85, 0.05, 0.12); this.hit('thud', g * 0.5, 0.95, 0.05, 0.07); }
    else if (kind === 'windmill') this.hit('whoosh', g * 0.32, 0.62, 0.06, 0.2); else if (kind === 'hammer') this.hit('whoosh', g * 0.34, 0.5, 0.06, 0.2); else if (kind === 'flipper') this.hit('tock', g * 0.4, 0.8, 0.05, 0.06);
    else this.hit('knock', g * 0.6, kind === 'trapOpen' ? 0.72 : 0.95, 0.05, 0.08);
  }
  /** Sitting in a loaded cannon; k 0..1 = how soon it goes off. */
  /** Conveyor belt under or near the marble, 0..1 */
  belt(level: number) { this.hum = this.loop(this.hum, 'hum', level * 0.4, 1, 0.12); }
  /** Slipstream, 0..1: a whistle of wind that climbs the longer one holds on */
  draft(level: number) { this.tow = this.loop(this.tow, 'wind', level * level * 0.55, 1.15 + 1.1 * level, 0.08); }
  private loop(l: { src: AudioBufferSourceNode; gain: GainNode } | null, s: Sample, gain: number, rate: number, tau: number) {
    const c = this.ctx; if (!c || (!l && (gain < 0.01 || this.mute))) return l; l ??= this.start(s, c.currentTime, rate, 0, this.sfx, true);
    l.gain.gain.setTargetAtTime(gain, c.currentTime, tau); l.src.playbackRate.setTargetAtTime(rate, c.currentTime, tau); return l;
  }
  /** The final stretch: the tune runs a good bit faster and higher until told otherwise. */
  tense(on: boolean) { this.wantTempo = on ? 1.2 : 1; }
  ui(kind: UiSound) { this.hit(kind, kind === 'start' ? 0.55 : 0.4, 1, kind === 'tap' ? 0.05 : 0.01, 0.03); }

  /** Starts, changes or stops (null) the background tune. Remembered if called before unlock(). */
  music(theme: ThemeId | null) {
    if (theme !== this.theme) { this.theme = theme; this.tuneOn = false; }
  }

  update(dt: number) {
    const c = this.ctx; if (!c) return;
    if (this.todo.length) this.get(this.todo.pop()!); // paint one sample per frame
    this.rollAge += dt; if (this.rollAge > 0.25) this.speed = 0;
    this.since += dt; if (this.since >= 0.03) { this.since = 0; this.rumble(); }
    const t = c.currentTime; this.beat += Math.max(0, t - this.beatAt) * this.tempo; this.beatAt = t; this.tempo += (this.wantTempo - this.tempo) * Math.min(1, dt * 2);
    if (this.theme && !this.tuneOn) { this.tuneOn = true; this.score.start(this.theme, this.beat + 0.3, 1 + Math.floor(Math.random() * 1000)); this.tunes.gain.cancelScheduledValues(t); this.tunes.gain.setTargetAtTime(0, t, 0.08); this.tunes.gain.setTargetAtTime(this.musicVol * 0.55, t + 0.35, 0.3); }
    if (!this.theme && !this.tuneOn) { this.tuneOn = true; this.score.stop(); this.tunes.gain.cancelScheduledValues(t); this.tunes.gain.setTargetAtTime(0, t, 0.25); }
    if (this.theme) this.score.tick(this.beat);
  }

  private rumble() {
    const c = this.ctx!, t = c.currentTime, v = clamp(this.speed / 30, 0, 1.3), on = this.touch && this.speed > 0.4;
    if (on && (!this.roller || this.roller.kind !== this.surface) && !this.mute) {
      const old = this.roller; if (old) { old.gain.gain.setTargetAtTime(0, t, 0.05); old.src.stop(t + 0.4); old.src.onended = () => old.gain.disconnect(); }
      const n = this.start(this.surface, t, 1, 0, this.tone, true); n.gain.gain.setTargetAtTime(1, t, 0.05); this.roller = { ...n, kind: this.surface };
    }
    if (this.speed > 8 && !this.wind && !this.mute) this.wind = this.start('wind', t, 1, 0, this.sfx, true);
    if (this.roller) {
      this.roller.src.playbackRate.setTargetAtTime(0.55 + 0.85 * v, t, 0.06);
      this.tone.frequency.setTargetAtTime(320 + 3900 * v ** 1.4, t, 0.06); this.rollGain.gain.setTargetAtTime(on ? 0.55 * v ** 0.9 : 0, t, on ? 0.05 : 0.025);
    }
    if (this.wind) { const w = clamp((this.speed - 9) / 24, 0, 1); this.wind.gain.gain.setTargetAtTime(w * w * (this.touch ? 0.25 : 0.6), t, 0.12); this.wind.src.playbackRate.setTargetAtTime(0.7 + 0.7 * w, t, 0.12); }
  }
}
