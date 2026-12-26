/** Sample painters: plain maths into Float32Arrays, so playback costs one buffer source per sound. No WebAudio in here. */
export const RATE = 24000;
const TAU = Math.PI * 2;

let seed = 1234567;
export const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
const noise = () => rnd() * 2 - 1;
const make = (sec: number, f: (t: number, i: number) => number) => { const n = Math.ceil(sec * RATE), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = f(i / RATE, i); return o; };

/** Scales to a peak and shapes both ends so that nothing clicks. */
export function polish(a: Float32Array, peak: number, tail = 0.012, head = 0.0008) {
  let dc = 0, m = 1e-9; for (const v of a) dc += v; dc /= a.length; for (let i = 0; i < a.length; i++) { a[i] -= dc; m = Math.max(m, Math.abs(a[i])); }
  const h = Math.max(1, Math.floor(head * RATE)), t = Math.max(1, Math.floor(tail * RATE)), k = peak / m;
  for (let i = 0; i < a.length; i++) a[i] *= k * Math.min(1, i / h) * Math.min(1, (a.length - 1 - i) / t);
  return a;
}
/** Struck solid: decaying partials [Hz, level, decay seconds] plus a tick of noise. */
const strike = (sec: number, parts: readonly (readonly [number, number, number])[], tick: number, tickDecay = 0.0012) => {
  const ph = parts.map(() => rnd() * 0.6);
  return make(sec, (t) => { let s = noise() * tick * Math.exp(-t / tickDecay); for (let k = 0; k < parts.length; k++) { const p = parts[k]; s += Math.sin(TAU * p[0] * t + ph[k]) * p[1] * Math.exp(-t / p[2]); } return s; });
};
/** Oscillator with a pitch curve. */
const glide = (sec: number, hz: (t: number) => number, amp: (t: number) => number, wave: (p: number) => number = Math.sin) => { let p = 0; return make(sec, (t) => { p += (TAU * hz(t)) / RATE; return wave(p) * amp(t); }); };
const mixIn = (out: Float32Array, a: Float32Array, at: number, gain: number) => { const o = Math.floor(at * RATE), n = Math.min(a.length, out.length - o); for (let i = 0; i < n; i++) out[o + i] += a[i] * gain; };
const svf = (hz: number, q: number) => { let lo = 0, bp = 0; const f = 2 * Math.sin((Math.PI * Math.min(hz, RATE / 6.5)) / RATE); return { lo: 0, bp: 0, hi: 0, run(x: number) { lo += f * bp; const hi = x - lo - q * bp; bp += f * hi; this.lo = lo; this.bp = bp; this.hi = hi; } }; };
/** Harmonic wave from a table: painting a chord note by note with Math.sin would cost a visible hitch. */
const wave = (h: readonly number[]) => { const t = new Float32Array(4096); for (let i = 0; i < 4096; i++) for (let k = 0; k < h.length; k++) t[i] += h[k] * Math.sin(((k + 1) * TAU * i) / 4096); return (p: number) => t[(p * (4096 / TAU)) & 4095]; };
const soft = wave([1, 0.32, 0.14]), brass = wave([1, 0.6, 0.4, 0.22, 0.12]), square = wave([1, 0, 0.33, 0, 0.18, 0, 0.09]);
export const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

export type Sample = 'clack' | 'clackHard' | 'knock' | 'thud' | 'tock' | 'boing' | 'whoosh' | 'whistle' | 'pop' | 'jingle' | 'beep' | 'go' | 'fanfare' | 'ding' | 'tap' | 'back' | 'pick' | 'start' | 'error'
  | 'rollWood' | 'rollPlastic' | 'rollGlass' | 'rollMetal' | 'wind' | 'marimba' | 'glock' | 'bass' | 'pluck' | 'synth' | 'kick' | 'shaker' | 'conga' | 'clap'
  | 'cheer' | 'clank' | 'boom' | 'hum' | 'bmx' | 'bmxGo';

/** Seamless rolling noise: steady hiss and a patter of tiny impacts through the surface's resonances. */
function rolling(sec: number, modes: readonly (readonly [number, number, number])[], hiss: number, patter: number, level: number) {
  const n = Math.floor(sec * RATE), x = Math.floor(0.25 * RATE), f = modes.map((m) => svf(m[0], m[1])), a = new Float32Array(n + x); let slow = 0;
  for (let i = -2000; i < n + x; i++) {
    slow += (noise() - slow) * 0.002; const e = noise() * hiss * (1 + 6 * slow) + (rnd() < patter / RATE ? noise() * 5.5 : 0); let s = 0;
    for (let k = 0; k < f.length; k++) { f[k].run(e); s += f[k].bp * modes[k][2]; } if (i >= 0) a[i] = s;
  }
  const o = a.slice(0, n); for (let i = 0; i < x; i++) { const w = i / x; o[i] = a[i] * Math.sqrt(w) + a[n + i] * Math.sqrt(1 - w); } // equal-power loop seam
  let e = 0; for (const v of o) e += v * v; const k = level / Math.sqrt(e / n); for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i] * k * 1.2) / 1.2; return o;
}

const PAINT: Record<Sample, () => Float32Array> = {
  // glass on glass: short, high, slightly out of tune with itself
  clack: () => polish(strike(0.13, [[2150, 0.8, 0.02], [3480, 1, 0.014], [5230, 0.55, 0.009], [7100, 0.3, 0.005], [980, 0.35, 0.012]], 0.8), 0.8),
  clackHard: () => polish(strike(0.2, [[1820, 1, 0.032], [2960, 0.9, 0.024], [4470, 0.75, 0.015], [6350, 0.5, 0.009], [760, 0.6, 0.018], [310, 0.5, 0.014]], 1.6), 0.9),
  knock: () => polish(strike(0.2, [[290, 1, 0.034], [610, 0.7, 0.022], [1130, 0.4, 0.012], [1950, 0.2, 0.007]], 0.5, 0.003), 0.85),
  thud: () => { const n = svf(420, 0.9); return polish(make(0.28, (t) => { n.run(noise()); return Math.sin(TAU * (62 * t + 1.7 * (1 - Math.exp(-t / 0.03)))) * Math.exp(-t / 0.07) + n.lo * 0.7 * Math.exp(-t / 0.035); }), 0.9); },
  tock: () => polish(strike(0.16, [[870, 1, 0.026], [1710, 0.5, 0.014], [3050, 0.3, 0.007], [430, 0.5, 0.02]], 0.6), 0.85),
  boing: () => polish(glide(0.5, (t) => 170 + 330 * Math.min(1, t / 0.07) * Math.exp(-t / 0.5) + 46 * Math.sin(TAU * 15 * t) * Math.exp(-t / 0.16), (t) => Math.exp(-t / 0.13) * Math.min(1, t / 0.003), (p) => Math.sin(p + 1.1 * Math.sin(p)) + 0.3 * Math.sin(2 * p)), 0.8, 0.05),
  whoosh: () => { let h = 0; return polish(make(0.55, (t) => { const env = Math.min(1, t / 0.07) ** 1.5 * Math.exp(-Math.max(0, t - 0.07) / 0.15), f = 2 * Math.sin((Math.PI * (500 + 3000 * Math.min(1, t / 0.3))) / RATE); W.lo += f * W.bp; const hi = noise() - W.lo - 0.6 * W.bp; W.bp += f * hi; h += (TAU * (240 + 900 * t)) / RATE; return (W.bp + 0.5 * Math.sin(h) * Math.exp(-t / 0.2)) * env; }), 0.7, 0.08); },
  whistle: () => polish(glide(0.95, (t) => 1500 * Math.exp(-t * 1.15) + 18 * Math.sin(TAU * 6.5 * t), (t) => Math.min(1, t / 0.04) * (1 - t / 0.96) ** 0.7, (p) => Math.sin(p) + 0.08 * Math.sin(2 * p)), 0.6, 0.1),
  pop: () => polish(glide(0.12, (t) => 260 + 900 * Math.min(1, t / 0.05), (t) => Math.exp(-t / 0.028) * Math.min(1, t / 0.002)), 0.8, 0.03),
  jingle: () => { const o = new Float32Array(Math.floor(0.95 * RATE)); [79, 84, 88, 91].forEach((m, i) => mixIn(o, bell(midi(m), 0.55), i * 0.075, 1)); return polish(o, 0.75, 0.1); },
  beep: () => polish(glide(0.32, () => 523.25, (t) => Math.min(1, t / 0.004) * Math.exp(-t / 0.09), soft), 0.75, 0.05),
  go: () => { const o = new Float32Array(Math.floor(0.95 * RATE)); for (const m of [72, 76, 79, 84]) mixIn(o, glide(0.95, () => midi(m), (t) => Math.min(1, t / 0.006) * Math.exp(-t / 0.27), soft), 0, 1); return polish(o, 0.85, 0.12); },
  fanfare: () => { // ta-ta-ta-taaa
    const o = new Float32Array(Math.floor(2.1 * RATE)), chord = (at: number, len: number, ms: number[], g: number) => ms.forEach((m) => mixIn(o, glide(len + 0.25, (t) => midi(m) * (1 + 0.004 * Math.sin(TAU * 5.2 * t) * Math.min(1, t * 2)), (t) => Math.min(1, t / 0.018) * (t < len ? 1 - 0.3 * Math.min(1, t / 0.2) : 0.7 * Math.exp(-(t - len) / 0.06)), brass), at, g));
    chord(0, 0.1, [60, 64, 67], 1); chord(0.16, 0.1, [60, 64, 67], 1); chord(0.32, 0.1, [65, 69, 72], 1); chord(0.5, 1.1, [67, 72, 76, 79], 1); mixIn(o, bell(midi(96), 1), 0.5, 0.8); mixIn(o, bell(midi(91), 1), 0.62, 0.6);
    const lp = svf(3400, 0.9); for (let i = 0; i < o.length; i++) { lp.run(o[i]); o[i] = lp.lo; } return polish(o, 0.85, 0.2);
  },
  // ---- start gate, cannon, crowd
  bmx: () => polish(glide(0.17, () => 632, (t) => Math.min(1, t / 0.004) * (t < 0.12 ? 1 : Math.exp(-(t - 0.12) / 0.012)), square), 0.6, 0.02),
  bmxGo: () => polish(glide(0.95, () => 880, (t) => Math.min(1, t / 0.004) * (t < 0.7 ? 1 : Math.exp(-(t - 0.7) / 0.07)), square), 0.6, 0.06),
  clank: () => { // a steel flap slapping down, then rattling
    const o = new Float32Array(Math.floor(0.95 * RATE)), slap = () => strike(0.7, [[148, 1, 0.05], [317, 0.8, 0.12], [533, 0.7, 0.16], [871, 0.6, 0.13], [1423, 0.5, 0.08], [2237, 0.4, 0.05], [3310, 0.25, 0.03]], 2.2, 0.004);
    mixIn(o, slap(), 0, 1); mixIn(o, slap(), 0.085, 0.4); mixIn(o, slap(), 0.145, 0.2); mixIn(o, slap(), 0.185, 0.1); return polish(o, 0.95, 0.1);
  },
  boom: () => { const n = svf(520, 0.8), c = svf(2600, 0.7); return polish(make(1.1, (t) => { const x = noise(); n.run(x); c.run(x); return Math.tanh(2.2 * Math.sin(TAU * (44 * t + 3.4 * (1 - Math.exp(-t / 0.045)))) * Math.exp(-t / 0.2) + n.lo * 1.5 * Math.exp(-t / 0.22) + c.bp * 1.2 * Math.exp(-t / 0.02)); }), 0.98, 0.2); },
  hum: () => rolling(2.2, [[96, 0.12, 1.1], [192, 0.12, 0.6], [410, 0.3, 0.25], [1500, 0.8, 0.06]], 0.5, 70, 0.17),
  cheer: () => { // a small crowd: whoops at all pitches over a roar, and some clapping
    const sec = 2.6, o = new Float32Array(Math.floor(sec * RATE)), lo = svf(720, 0.55), hi = svf(1750, 0.5), f = svf(2100, 0.6);
    mixIn(o, make(sec, (t) => { const x = noise(); lo.run(x); hi.run(x); return (lo.bp + 0.55 * hi.bp) * Math.min(1, t / 0.16) * Math.exp(-Math.max(0, t - 0.7) / 0.6) * (1 + 0.18 * Math.sin(TAU * 7.3 * t) + 0.15 * Math.sin(TAU * 11.9 * t)); }), 0, 0.8);
    for (let k = 0; k < 15; k++) { const at = rnd() * 0.5, len = 0.5 + rnd() * 0.9, hz = 250 + 420 * rnd(), up = 0.25 + 0.4 * rnd(), ph = rnd() * 7; mixIn(o, glide(len, (t) => hz * (1 + up * Math.min(1, t / 0.18) - 0.35 * up * (t / len)) + 7 * Math.sin(TAU * 6 * t + ph), (t) => Math.min(1, t / 0.06) * Math.max(0, 1 - t / len) ** 0.8, brass), at, 0.075); }
    for (let k = 0; k < 46; k++) mixIn(o, make(0.03, (t) => { f.run(noise()); return f.bp * Math.exp(-t / 0.007); }), 0.2 + rnd() * 2, 0.35 * (0.4 + 0.6 * rnd()));
    return polish(o, 0.8, 0.5, 0.01);
  },
  ding: () => polish(bell(midi(86), 0.6), 0.6, 0.1),
  tap: () => polish(strike(0.07, [[1150, 1, 0.011], [2300, 0.4, 0.006]], 0.25), 0.55),
  back: () => polish(glide(0.12, (t) => 760 - 2600 * t, (t) => Math.min(1, t / 0.002) * Math.exp(-t / 0.026)), 0.55, 0.03),
  pick: () => polish(strike(0.16, [[1568, 1, 0.034], [3136, 0.35, 0.016]], 0.15), 0.5, 0.03),
  start: () => { const o = new Float32Array(Math.floor(0.55 * RATE)); [67, 72, 79].forEach((m, i) => mixIn(o, strike(0.35, [[midi(m), 1, 0.12], [midi(m) * 3.98, 0.25, 0.03]], 0.1), i * 0.07, 1)); return polish(o, 0.7, 0.08); },
  error: () => { const o = new Float32Array(Math.floor(0.34 * RATE)); for (const at of [0, 0.13]) mixIn(o, glide(0.18, () => (at ? 185 : 208), (t) => Math.min(1, t / 0.004) * Math.exp(-t / 0.05), soft), at, 1); return polish(o, 0.6, 0.05); },
  rollWood: () => rolling(2.3, [[130, 0.7, 1.3], [390, 0.5, 0.8], [840, 0.4, 0.35], [1700, 0.9, 0.12]], 0.5, 260, 0.2),
  rollPlastic: () => rolling(2.1, [[210, 0.8, 0.9], [560, 0.7, 0.6], [1350, 0.9, 0.35], [2600, 1, 0.14]], 0.6, 150, 0.17),
  rollGlass: () => rolling(1.9, [[430, 0.6, 0.35], [1250, 0.18, 0.4], [2480, 0.2, 0.32], [3500, 0.6, 0.25]], 0.45, 210, 0.13),
  rollMetal: () => rolling(2.7, [[170, 0.4, 0.8], [523, 0.04, 0.24], [1187, 0.035, 0.2], [2130, 0.05, 0.16], [2900, 0.9, 0.2]], 0.45, 190, 0.15),
  wind: () => rolling(2.9, [[420, 0.9, 1], [900, 0.8, 0.4]], 1, 0, 0.18),
  // ---- instruments, all painted at a known pitch: see NOTE
  marimba: () => polish(strike(0.8, [[220, 1, 0.2], [220 * 3.93, 0.28, 0.05], [220 * 9.6, 0.1, 0.014]], 0.12, 0.002), 0.8, 0.1),
  glock: () => polish(bell(880, 1.2), 0.7, 0.2),
  bass: () => polish(glide(0.7, () => 110, (t) => Math.min(1, t / 0.006) * Math.exp(-t / 0.2), (p) => Math.sin(p) + 0.28 * Math.sin(2 * p) + 0.1 * Math.sin(3 * p)), 0.85, 0.1),
  pluck: () => { const n = Math.round(RATE / 220), d = Array.from({ length: n }, noise); let k = 0, l = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) d[i] = (d[i] + d[(i + 1) % n]) / 2; return polish(make(1.1, () => { const v = d[k], q = (v + l) * 0.4985; l = v; d[k] = q; k = (k + 1) % n; return v; }), 0.75, 0.15); },
  synth: () => { const lp = svf(1500, 0.7); let a = 0, b = 0; return polish(make(0.5, (t) => { a = (a + 220 / RATE) % 1; b = (b + 221.4 / RATE) % 1; lp.run((a + b - 1) * Math.exp(-t / 0.1)); return lp.lo * Math.exp(-t / 0.16); }), 0.7, 0.08); },
  kick: () => polish(glide(0.24, (t) => 46 + 90 * Math.exp(-t / 0.022), (t) => Math.exp(-t / 0.075)), 0.9, 0.04),
  shaker: () => { const f = svf(3600, 0.8); return polish(make(0.08, (t) => { f.run(noise()); return f.hi * Math.min(1, t / 0.012) * Math.exp(-t / 0.018); }), 0.5, 0.02, 0.002); },
  conga: () => polish(glide(0.26, (t) => 205 + 60 * Math.exp(-t / 0.012), (t) => Math.exp(-t / 0.055), (p) => Math.sin(p) + 0.25 * Math.sin(1.52 * p)), 0.8, 0.04),
  clap: () => { const f = svf(1500, 0.7); return polish(make(0.16, (t) => { f.run(noise()); const e = t < 0.01 ? 1 - t * 60 : t < 0.02 ? 1 - (t - 0.01) * 60 : Math.exp(-(t - 0.02) / 0.03); return f.bp * e; }), 0.6, 0.04); },
};
const W = { lo: 0, bp: 0 };
function bell(hz: number, sec: number) { return strike(sec, [[hz, 1, sec * 0.28], [hz * 2.756, 0.32, sec * 0.11], [hz * 5.404, 0.12, sec * 0.045]], 0.06, 0.002); }

/** Pitch (Hz) each instrument sample was painted at. */
export const NOTE: Partial<Record<Sample, number>> = { marimba: 220, glock: 880, bass: 110, pluck: 220, synth: 220 };
export const paint = (s: Sample): Float32Array => PAINT[s]();
export const SAMPLES = Object.keys(PAINT) as Sample[];
