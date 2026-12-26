import type { ThemeId } from '../types.ts';
import type { Sample } from './synth.ts';
import { midi, NOTE } from './synth.ts';

/** Plays one note: sample, start time, playback rate, level 0..1. */
export type Play = (s: Sample, when: number, rate: number, gain: number) => void;

interface Style {
  bpm: number; beats: number; /** 16th-ish steps per beat */ div: number; swing: number; root: number; scale: readonly number[]; chords: readonly number[]; // chords: scale degree per bar
  lead: Sample; leadOct: number; leadGain: number; arp: Sample; arpOct: number; arpGain: number; /** chord tone (0..3) or -1 per step */ arpLine: readonly number[]; bass: readonly number[]; // -1 rest, 0 root, 2 fifth, 3 octave
  drums: readonly (readonly [Sample, number, string])[]; // level and one char per step
}
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIX = [0, 2, 4, 5, 7, 9, 10], MIN = [0, 2, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10];
const BASE_STYLES: Record<'toybox' | 'candy' | 'volcano' | 'neon' | 'sky', Style> = {
  toybox: { bpm: 108, beats: 4, div: 2, swing: 0.12, root: 60, scale: MAJ, chords: [0, 5, 3, 4, 0, 2, 3, 4], lead: 'glock', leadOct: 12, leadGain: 0.26, arp: 'marimba', arpOct: 0, arpGain: 0.34, arpLine: [0, 2, 1, 2, 3, 2, 1, 2], bass: [0, -1, -1, -1, 2, -1, -1, 0], drums: [['kick', 0.34, 'x...x...'], ['shaker', 0.16, '.x.x.x.x'], ['tock', 0.12, '..x...x.']] },
  candy: { bpm: 132, beats: 3, div: 2, swing: 0, root: 65, scale: MAJ, chords: [0, 3, 1, 4, 0, 5, 1, 4], lead: 'glock', leadOct: 12, leadGain: 0.24, arp: 'pluck', arpOct: 0, arpGain: 0.26, arpLine: [-1, -1, 1, 2, 3, 2], bass: [0, -1, -1, -1, -1, -1], drums: [['shaker', 0.12, '..x.x.'], ['kick', 0.22, 'x.....']] },
  volcano: { bpm: 100, beats: 4, div: 2, swing: 0.08, root: 55, scale: MIX, chords: [0, 0, 6, 3, 0, 0, 3, 4], lead: 'marimba', leadOct: 12, leadGain: 0.34, arp: 'pluck', arpOct: 0, arpGain: 0.24, arpLine: [0, -1, 1, 2, -1, 1, 3, -1], bass: [0, -1, -1, 0, -1, -1, 2, -1], drums: [['conga', 0.3, 'x..x..xx'], ['shaker', 0.16, 'xxxxxxxx'], ['kick', 0.26, 'x...x...']] },
  neon: { bpm: 116, beats: 4, div: 4, swing: 0, root: 57, scale: MIN, chords: [0, 5, 2, 6, 0, 5, 3, 4], lead: 'synth', leadOct: 12, leadGain: 0.6, arp: 'synth', arpOct: 0, arpGain: 0.42, arpLine: [0, -1, 2, -1, 1, -1, 3, -1, 0, -1, 2, -1, 1, -1, 3, 2], bass: [0, -1, -1, 0, -1, -1, 0, -1, -1, -1, 0, -1, 3, -1, -1, -1], drums: [['kick', 0.42, 'x...x...x...x...'], ['clap', 0.16, '....x.......x...'], ['shaker', 0.13, '..x...x...x...x.']] },
  sky: { bpm: 88, beats: 4, div: 2, swing: 0, root: 62, scale: LYD, chords: [0, 1, 5, 3, 0, 1, 2, 4], lead: 'glock', leadOct: 0, leadGain: 0.26, arp: 'pluck', arpOct: 0, arpGain: 0.28, arpLine: [0, 1, 2, 3, 2, 1, 2, 1], bass: [0, -1, -1, -1, -1, -1, 2, -1], drums: [['shaker', 0.08, '..x...x.']] },
};
const STYLES: Record<ThemeId, Style> = { ...BASE_STYLES,
  // an alpine oom-pah with sleigh bells
  snow: { bpm: 122, beats: 4, div: 2, swing: 0.06, root: 67, scale: MAJ, chords: [0, 0, 4, 0, 3, 0, 4, 0], lead: 'glock', leadOct: 12, leadGain: 0.24, arp: 'pluck', arpOct: 0, arpGain: 0.26, arpLine: [-1, 1, -1, 2, -1, 1, -1, 3], bass: [0, -1, 2, -1, 0, -1, 2, -1], drums: [['kick', 0.26, 'x...x...'], ['shaker', 0.17, 'xxxxxxxx'], ['tock', 0.09, '..x...x.']] },
  // seaside ska: bass on the beat, everything else off it
  beach: { bpm: 138, beats: 4, div: 2, swing: 0.1, root: 65, scale: MAJ, chords: [0, 5, 3, 4, 0, 5, 1, 4], lead: 'marimba', leadOct: 0, leadGain: 0.34, arp: 'pluck', arpOct: 0, arpGain: 0.34, arpLine: [-1, 2, -1, 1, -1, 2, -1, 3], bass: [0, -1, 1, -1, 2, -1, 1, -1], drums: [['kick', 0.34, 'x...x...'], ['clap', 0.14, '..x...x.'], ['shaker', 0.13, '.x.x.x.x'], ['conga', 0.16, '......xx']] },
  // a jig for lute and tabor in the dorian mode
  castle: { bpm: 104, beats: 4, div: 3, swing: 0, root: 67, scale: DOR, chords: [0, 0, 6, 0, 0, 2, 6, 0], lead: 'pluck', leadOct: 0, leadGain: 0.34, arp: 'marimba', arpOct: -12, arpGain: 0.24, arpLine: [0, -1, 2, 1, -1, 2, 0, -1, 2, 3, 2, 1], bass: [0, -1, -1, 0, -1, -1, 2, -1, -1, 0, -1, -1], drums: [['conga', 0.26, 'x.xx..x.xx.x'], ['shaker', 0.12, '..x..x..x..x'], ['kick', 0.22, 'x.....x.....']] },
  
  // space: a slow, floaty lounge waltz of plucks and glock; jungle: busy congas under a marimba tune
  space: { bpm: 94, beats: 3, div: 4, swing: 0.1, root: 58, scale: LYD, chords: [0, 1, 0, 4, 5, 1, 3, 1], lead: 'synth', leadOct: 12, leadGain: 0.5, arp: 'glock', arpOct: 0, arpGain: 0.17, arpLine: [0, -1, 1, -1, 2, -1, 3, -1, 2, -1, 1, -1], bass: [0, -1, -1, -1, -1, -1, 2, -1, -1, -1, 3, -1], drums: [['kick', 0.26, 'x.........x.'], ['tock', 0.09, '....x...x..x'], ['shaker', 0.09, '..x...x...x.']] },
  jungle: { bpm: 112, beats: 4, div: 4, swing: 0.06, root: 50, scale: MIN, chords: [0, 0, 6, 0, 3, 3, 6, 4], lead: 'marimba', leadOct: 12, leadGain: 0.36, arp: 'pluck', arpOct: 0, arpGain: 0.24, arpLine: [0, -1, -1, 2, -1, -1, 1, -1, 0, -1, -1, 2, -1, 3, -1, -1], bass: [0, -1, -1, -1, -1, -1, 0, -1, -1, -1, 2, -1, 0, -1, -1, -1], drums: [['conga', 0.34, 'x..x..x.x..x.xx.'], ['kick', 0.3, 'x.......x.......'], ['shaker', 0.13, 'x.xxx.xxx.xxx.xx'], ['tock', 0.13, '..x...x...x..x..']] } };

/** Endless, never quite the same: eight-bar phrases A A' B A'' with rests every other phrase. Only schedules what is due soon. */
export class Music {
  private s: Style | null = null; private step = 0; private at = 0; private seed = 1; private motif = new Int8Array(64); private phrase = 0;
  private play: Play;
  constructor(play: Play) { this.play = play; }
  start(theme: ThemeId, now: number, seed = 1) { this.s = STYLES[theme]; this.step = 0; this.phrase = 0; this.at = now + 0.12; this.seed = (seed * 7919 + theme.length * 104729) >>> 0 || 1; this.compose(); }
  stop() { this.s = null; }
  private rnd() { let s = this.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s >>> 0; return this.seed / 4294967296; }
  /** Two bars of tune as chord-relative scale steps; -99 = rest. Chord tones on the beat, neighbours between. */
  private compose() {
    const s = this.s!, n = s.beats * s.div * 2; let v = [0, 2, 4, 7][Math.floor(this.rnd() * 4)];
    for (let i = 0; i < n; i++) {
      const beat = i % s.div === 0, half = i % s.div === s.div >> 1;
      if (this.rnd() > (i === 0 ? 0.92 : beat ? 0.62 : half ? 0.34 : 0.05) || i > n - s.div) { this.motif[i] = -99; continue; }
      v += Math.floor(this.rnd() * 5) - 2; if (v < -1) v += 3; if (v > 8) v -= 3; if (beat) v = [0, 0, 2, 2, 4, 4, 4, 7, 7, 7][v + 1] ?? 4; this.motif[i] = v;
    }
  }
  private deg(d: number) { const s = this.s!, n = s.scale.length; return s.root + s.scale[((d % n) + n) % n] + 12 * Math.floor(d / n); }
  /** Call often; schedules notes up to `ahead` seconds from now. */
  tick(now: number, ahead = 0.35) {
    const s = this.s; if (!s) return;
    if (this.at < now - 0.2) this.at = now + 0.05; // tab was asleep: carry on, don't catch up
    const bar = s.beats * s.div, dur = 60 / s.bpm / s.div;
    while (this.at < now + ahead) {
      const i = this.step % bar, b = Math.floor(this.step / bar) % 8, ch = s.chords[b], t = this.at + (this.step & 1 ? dur * s.swing : 0), hum = 0.88 + 0.12 * this.rnd();
      const note = (smp: Sample, m: number, g: number) => this.play(smp, t + this.rnd() * 0.004, midi(m) / NOTE[smp]!, g * hum);
      const tune = this.phrase % 4 !== 2, intro = this.phrase === 0 && b < 4;
      if (tune && !intro) { let d = this.motif[(b & 1) * bar + i]; if (d > -99) { if (b >= 6 && i >= bar - s.div * 2) d -= 1; note(s.lead, this.deg(ch + d) + s.leadOct, s.leadGain * (i === 0 ? 1.1 : 0.9)); } }
      const a = s.arpLine[i]; if (a >= 0 && !(this.phrase % 4 === 2 && b === 7)) note(s.arp, this.deg(ch + [0, 2, 4, 7][a]) + s.arpOct, s.arpGain * (i % s.div ? 0.8 : 1));
      const l = s.bass[i]; if (l >= 0) { let m = this.deg(ch + [0, 2, 4, 7][l]) - 24; while (m < 33) m += 12; while (m > 52) m -= 12; note('bass', m, 0.42); }
      if (!intro) for (const [smp, g, p] of s.drums) if (p[i] === 'x') this.play(smp, t, 0.97 + 0.06 * this.rnd(), g * hum);
      this.at += dur; if (++this.step % (bar * 8) === 0 && ++this.phrase % 2 === 0) this.compose();
    }
  }
}
