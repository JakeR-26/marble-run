import type { Track } from '../../../types.ts';
import type { Shape, Turtle } from '../../builder.ts';
import { TrackBuilder } from '../../builder.ts';
import { BOARD, GUTTER, esses, fork, lap, merge, section, sweep } from '../parts.ts';
import { withShortcuts, type Shortcut } from '../shortcuts.ts';
import * as M from './originals.ts';
import { comeback, bowl as funnelBowl } from './t1.ts';
import { interchange, loop as loopOn, pegs, skiJump, wide, type Line } from './t3.ts';
import { forest, slalom } from './t4.ts';
import { funnel, mortar, planet, sling } from './t6.ts';
import { PIPE, bridge, flags, pyramid } from './t7.ts';
import * as V from './moves.ts';

/** For tools/track/layout.ts, which looks for turns that keep the decks apart: used instead of what the track says while set. */
export const layout: { way?: string; nerve?: number; bends: number } = { bends: 0 };

type Dress = (t: Turtle) => void;
type Meta = TrackBuilder['meta'] & { /** which way each bend goes, in order: L or R, or l and r to go 60 degrees or so further round */ way: string; /** degrees added to the lip of every open bend: more is safer */ nerve?: number; /** metres added to the walls of a section that catches too many, by name */ safe?: Record<string, number> };
interface Look { style?: string; slope?: number }

/**
 * A track laid as a string of moments, each carrying on where the last one stopped. `t` is the turtle at the end of it, for things no moment covers.
 * Bends take their direction from `way`, so that the course can be folded differently without touching the rest.
 * The last argument of a moment dresses it: it gets the ribbon just laid, and places things `back` metres from its end.
 */
export class Run {
  t: Turtle; readonly b: TrackBuilder; private readonly meta: Meta; private n = 0; private bends = 0; private more = 0; private last: -1 | 1 = 1;
  constructor(meta: Meta, start: Partial<Shape> = {}, style = 'main') {
    this.meta = meta; const { way: _, nerve: __, safe: ___, ...m } = meta; this.b = new TrackBuilder(m); this.t = this.b.start({ slope: 12, left: 6, right: 6, ...start }, 500, style);
  }
  private name(kind: string) { return kind + ++this.n; }
  private dir(): -1 | 1 { const w = layout.way ?? this.meta.way, c = w[this.bends++ % w.length]; layout.bends = this.bends; this.more = c > 'Z' ? 60 : 0; return (this.last = c === 'L' || c === 'l' ? -1 : 1); }
  private turn(deg: number) { const k = this.dir(); return k * (deg + this.more); }
  private lip(v: number) { return v + (layout.nerve ?? this.meta.nerve ?? 0); }
  private done(t: Turtle, dress?: Dress) { this.t = t; dress?.(t); return this; }
  /** A wide floor drawn in before the next section starts, so that nobody ends up in a corner. */
  private neck() { this.t.straight(16, { left: 7, right: 7 }, 16); return this; }
  /** Anything else: gets the turtle, returns the one to go on with. */
  with(f: (t: Turtle, name: (kind: string) => string, dir: () => -1 | 1) => Turtle) { return this.done(f(this.t, (k) => this.name(k), () => this.dir())); }
  /** A section laid earlier, counted back from the end of the list. */
  back(n: number) { return this.b.turtles.at(-1 - n)!; }

  /** ---- straight on ---- */
  board(len: number, half: number, slope: number, dress?: Dress, o: Partial<Shape> & Look = {}) { const { style, ...s } = o; return this.done(section(this.t, this.name('board'), style).straight(len, { ...BOARD, left: half, right: half, slope, ...s }, Math.min(14, len / 2)), dress); }
  humps(len: number, deg: number, waves: number, dress?: Dress, o: Partial<Shape> & Look = {}) { const { style, slope = 9, ...s } = o; return this.done(section(this.t, this.name('humps'), style).straight(12, { ...wide(5.5), slope, ...s }, 12).bumps(len, deg, waves), dress); }
  trough(len: number, bend: number, dress?: Dress, o: Partial<Shape> & Look & { waves?: number } = {}) { const { style, waves = 1, slope = 9, ...s } = o; return this.done(section(this.t, this.name('trough'), style).straight(12, { R: 6, left: 7, right: 7, railL: 0.4, railR: 0.4, bank: 0, slope, ...s }, 12).wiggle(len, bend * this.dir(), {}, waves, 6), dress); }
  tube(len: number, bend: number, dress?: Dress, o: Look & { waves?: number; r?: number } = {}) { const r = o.r ?? 2.3; return this.done(section(this.t, this.name('tube'), o.style ?? 'glass').straight(14, { ...PIPE, R: r, left: r * 3.15, right: r * 3.15, slope: o.slope ?? 10 }, 14).wiggle(len, bend * this.dir(), {}, o.waves ?? 1), dress); }
  /** Down a shaft: `deg` steep for `len` metres, and out along the flat. */
  plunge(deg: number, len: number, dress?: Dress, o: Look & { sh?: Partial<Shape> } = {}) { return this.done(section(this.t, this.name('plunge'), o.style ?? 'metal').straight(24, { R: 7, left: 7, right: 7, railL: 0.8, railR: 0.8, bank: 0, ...o.sh, slope: deg }, 24).straight(len).straight(28, { slope: o.slope ?? 7 }, 28), dress); }
  slalom(count: number, gap: number, o: Look & { half?: number; off?: number } = {}) { const len = count * gap + 8, h = o.half ?? 7; return this.board(len, h, o.slope ?? 11, (t) => slalom(t, len - 8, count, gap, o.off ?? 2.6), { style: o.style, railL: 1.6, railR: 1.6 }); }
  forest(len: number, half: number, per: number, o: Look & { gap?: number; r?: number; seed?: number } = {}) { return this.board(len + 12, half, o.slope ?? 11, (t) => forest(t, len, len - 8, half, o.gap ?? 9, per, o.seed ?? 1, o.r ?? 0.5), { style: o.style, railL: 1.8, railR: 1.8 }); }
  pins(rows: number, half: number, o: Look & { gap?: number; step?: number } = {}) { const g = o.gap ?? 7, len = rows * g + 6; return this.board(len, half, o.slope ?? 13, (t) => pegs(t, len - 4, rows, g, half, o.step ?? 3.6, 0.35), { style: o.style, railL: 2.2, railR: 2.2 }); }
  bridge(len: number, half: number, sag: number, dress?: Dress, o: Partial<Shape> & { waves?: number } = {}) { const { waves = 1, slope = 9, ...s } = o; return this.done(bridge(this.t, this.name('bridge'), len, half, slope, sag, waves, s), dress); }
  /** Checkerboard of flagstones that drop out in turn. */
  flags(rows: number, half: number, period = 2.8, o: Look = {}) { return this.board(rows * 9 + 10, half, o.slope ?? 8, (t) => flags(t, 6, rows, 9, half, period), { style: o.style }); }

  /** ---- moments with machinery (see originals.ts) ---- */
  piano(o: Parameters<typeof M.piano>[2] = {}) { return this.done(M.piano(this.t, this.name('piano'), o)); }
  pinball(o: Parameters<typeof M.pinball>[2] = {}) { return this.done(M.pinball(this.t, this.name('table'), o)); }
  belts(o: Parameters<typeof M.belts>[2] = {}) { return this.done(M.belts(this.t, this.name('belts'), { ...o, first: this.dir() })); }
  discs(o: Parameters<typeof M.discs>[2] = {}) { return this.done(M.discs(this.t, this.name('discs'), o)); }
  crossing(o: Parameters<typeof M.crossing>[2] = {}) { return this.done(M.crossing(this.t, this.name('crossing'), o)); }
  mills(o: Parameters<typeof M.mills>[2] = {}) { return this.done(M.mills(this.t, this.name('mills'), o)); }
  geysers(o: Parameters<typeof M.geysers>[2] = {}) { if (this.t.length < 1) this.t.straight(8); return this.done(M.geysers(this.t, this.name('geysers'), o)); }
  river(len: number, o: Parameters<typeof M.river>[3] = {}) { return this.done(M.river(this.t, this.name('river'), len, { ...o, bend: (o.bend ?? 22) * this.dir() })); }
  hammers(o: Parameters<typeof M.hammers>[2] = {}) { return this.done(M.hammers(this.t, this.name('hammers'), o)); }
  gusts(o: Parameters<typeof M.gusts>[2] = {}) { return this.done(M.gusts(this.t, this.name('gusts'), { ...o, first: this.dir() })); }
  tolls(o: Parameters<typeof M.tolls>[2] = {}) { return this.done(M.tolls(this.t, this.name('tolls'), o)); }
  stairs(n: number, o: Parameters<typeof M.stairs>[3] = {}, dress?: Dress) { return this.done(M.stairs(this.t, this.name('step') + '_', n, o), dress); }
  hops(n: number, o: Parameters<typeof M.hops>[2] = {}) { const k = this.name('hop'); return this.done(M.hops(this.t, Array.from({ length: n + 1 }, (_, i) => `${k}_${i}`), o)); }
  sieve(o: Parameters<typeof M.trapBridge>[2] = {}, dress?: Dress) { const k = this.name('sieve'); return this.done(M.trapBridge(this.t, [k, k + 'Under'], o), dress); }

  /** ---- for hopping and dashing (see moves.ts) ---- */
  lanes(n: number, len: number, o: Parameters<typeof V.lanes>[4] = {}, dress?: Parameters<typeof V.lanes>[5]) { return this.done(V.lanes(this.t, this.name('lanes'), n, len, o, dress)); }
  ring(len: number, o: Parameters<typeof V.ring>[3] = {}, dress?: Parameters<typeof V.ring>[4]) { return this.done(V.ring(this.t, this.name('ring'), len, o, dress)).neck(); }
  holes(n: number, o: Parameters<typeof V.holes>[3] = {}, dress?: Parameters<typeof V.holes>[4]) { return this.done(V.holes(this.t, this.name('holes'), n, o, dress)).neck(); }
  stones(n: number, o: Parameters<typeof V.stones>[3] = {}, dress?: Parameters<typeof V.stones>[4]) { return this.done(V.stones(this.t, this.name('stones'), n, o, dress)).neck(); }
  winding(n: number, radius: number, o: Parameters<typeof V.winding>[5] = {}, dress?: Parameters<typeof V.winding>[6]) { return this.done(V.winding(this.t, this.name('winding'), this.dir(), n, radius, o, dress)); }
  hurdles(n: number, o: Parameters<typeof V.hurdles>[3] = {}) { return this.done(V.hurdles(this.t, this.name('hurdles'), n, o)); }
  zigzag(n: number, o: Parameters<typeof V.zigzag>[4] = {}, dress?: Parameters<typeof V.zigzag>[5]) { return this.done(V.zigzag(this.t, this.name('zigzag'), this.dir(), n, o, dress)); }

  /** ---- round bends ---- */
  bend(deg: number, radius: number, o: Parameters<typeof M.bend>[4] = {}, dress?: Dress) { return this.done(M.bend(this.t, this.name('bend'), this.turn(deg), radius, o), dress); }
  /** Open outer edge. Too fast and you are over it. */
  sweep(deg: number, radius: number, lip = 55, o: Parameters<typeof sweep>[5] = {}, dress?: Dress) { return this.done(sweep(this.t, this.name('sweep'), this.turn(deg), radius, this.lip(lip), o), dress); }
  esses(deg: number, radius: number, lip = 50, slope = 10, dress?: Dress) { return this.done(esses(section(this.t, this.name('ledge')), deg * this.dir(), radius, this.lip(lip), slope), dress); }
  /** A full turn that comes back underneath itself, on to a wide strip. */
  lap(radius: number, lip = 57, o: Parameters<typeof lap>[5] = {}, dress?: (exit: Turtle, under: Turtle, open: Turtle) => void) { const k = this.dir(); this.t = lap(this.t, this.name('lap'), k, radius, this.lip(lip), { round: 282 + this.more * 1.4, ...o }); this.back(2).pad(radius * 1.1, 9, -2, 2, 20, 26); dress?.(this.t, this.back(1), this.back(2)); return this; }
  /** Closed corkscrew. */
  screw(deg: number, radius: number, o: Look & { pads?: number; r?: number } = {}, dress?: Dress) {
    const r = o.r ?? 2.3, t = section(this.t, this.name('screw'), o.style ?? 'glass').straight(16, { ...PIPE, R: r, left: r * 3.15, right: r * 3.15, slope: o.slope ?? 10 }, 14).turn(this.turn(deg), radius, {}, { blend: 0.06 }), L = t.length - 20, n = o.pads ?? 2;
    for (let i = 0; i < n; i++) t.pad(L * (1 - (i + 0.5) / n), 10, -3, 3, 22, 27); return this.done(t, dress);
  }
  /** Spiral dish, with things on it. */
  dish(deg: number, radius: number, o: Parameters<typeof M.bowl>[4] = {}, dress?: Dress) { return this.done(M.bowl(this.t, this.name('dish'), deg * this.dir(), radius, o), dress); }
  funnel(r0: number, r1: number, turns: number, o: Partial<Parameters<typeof funnel>[5]> & { style?: string } = {}, dress?: (t: Turtle, side: -1 | 1) => void) {
    const k = this.dir(), { style, ...f } = o, t = funnel(section(this.t, this.name('funnel'), style).straight(16, { R: 7, left: 7, right: 7, railL: 0.4, railR: 0.4, bank: 0, slope: 8 }), k, r0, r1, turns, { slope: 8, bank: 18, wall: 9, lead: true, ...f }); dress?.(t, k); return this.done(t);
  }
  /** Round a planet, moon, boulder or other large round thing. */
  orbit(radius: number, turns: number, size: number, o: Partial<Parameters<typeof funnel>[5]> & { style?: string } = {}, dress?: (t: Turtle, side: -1 | 1) => void) { return this.funnel(radius, radius, turns, { planet: [size, size * 0.4], R: 8, ...o }, dress); }
  /** Out to one side and right round the other way, ending up underneath where it began. */
  comeback(radius: number, slope = 10, dress?: Dress, o: Look & { rail?: number } = {}) {
    const k = this.dir(), sh = (side: number, rail: number): Partial<Shape> => ({ R: 8, left: 5.4, right: 5.4, bank: side * 17, slope, railL: side > 0 ? rail : 1, railR: side > 0 ? 1 : rail }); return this.done(comeback(section(this.t, this.name('comeback'), o.style).straight(8), k, radius, sh(k, 0.8), sh(-k, o.rail ?? 0)), dress);
  }
  /** There and back again on terraces, each one under the open edge of the one above. */
  terraces(n: number, o: Look & { len?: number; half?: number } = {}, dress?: (t: Turtle, i: number) => void) {
    const h = o.half ?? 6.5, slope = o.slope ?? 11, first = this.dir(); let t = this.t;
    for (let i = 0; i < n; i++) { const k = i % 2 ? -first : first, out: Partial<Shape> = k > 0 ? { left: 9, right: 6, railL: 1.6, railR: 0.4 } : { left: 6, right: 9, railL: 0.4, railR: 1.6 };
      t = section(t, this.name('terrace'), i % 2 ? 'main' : o.style ?? 'alt').turn(k * 180, 7.5, { R: 7, bank: k * 18, slope, ...out }, { blend: 0.15, ease: 12 }).straight(o.len ?? 44, { R: 60, left: h, right: h, bank: 0, slope, railL: k > 0 ? 0 : 1.3, railR: k > 0 ? 1.3 : 0 }); dress?.(t, i); }
    return this.done(t);
  }
  /**
   * A road winding down the inside of a tower with nothing along its inner edge, then across the floor of it. Whoever drops down the middle lands on the floor.
   */
  tower(radius: number, turns: number, o: Look & { floor?: number; inner?: number } = {}, dress?: (road: Turtle, floor: Turtle, side: -1 | 1) => void) {
    const k = this.dir(), road: Partial<Shape> = { R: 14, bank: k * 15, slope: o.slope ?? 9, left: k > 0 ? 5.5 : o.inner ?? 3.4, right: k > 0 ? o.inner ?? 3.4 : 5.5, railL: k > 0 ? 1.4 : 0, railR: k > 0 ? 0 : 1.4 };
    const t = section(this.t, this.name('tower'), o.style).turn(k * 360 * turns, radius, road, { blend: 0.05, ease: 18 }), f = section(t, this.name('floor'), 'alt').turn(k * 90, 11, { R: 9, left: 7, right: 7, railL: 1.4, railR: 1.4, bank: k * 18 }, { blend: 0.25 }).straight(2 * radius + 6, { R: 26, left: o.floor ?? 13, right: o.floor ?? 13, bank: 0, railL: 2, railR: 2, slope: 9 }, 12);
    dress?.(t, f, k); return this.done(f).neck();
  }
  /** Off the end of the board and into a trough that runs across below it. */
  tee(o: Look & { down?: number; len?: number; fwd?: number; turn?: number } = {}, dress?: Dress) {
    const k = this.dir(), down = o.down ?? 6.5, up = this.t.straight(14, { ...BOARD, left: 5, right: 5, slope: 5 }, 12); 
    const t = up.gap(o.fwd ?? 10, down - 2.6, this.name('gully'), { right: -k * 13, turn: k * (o.turn ?? 90), slope: 13, style: o.style ?? 'alt', shape: { R: 9, left: k > 0 ? 14 : 8, right: k > 0 ? 8 : 14, railL: k > 0 ? 3 : 1.2, railR: k > 0 ? 1.2 : 3, bank: 0 } }).straight(o.len ?? 42).straight(12, { slope: o.slope ?? 10, left: 7, right: 7 }, 12);
    return this.done(t, dress);
  }

  /** ---- up and over ---- */
  loop(radius: number, o: Parameters<typeof loopOn>[4] & { shift?: number } = {}) { return this.done(loopOn(this.t, this.name('loop'), radius, this.dir() * (o.shift ?? 8.5 + Math.max(0, radius - 5.5) * 2), o)); }
  loops(n: number, radius: number, grow = 0.5, o: Parameters<typeof loopOn>[4] & { shift?: number } = {}) { for (let i = 0; i < n; i++) this.loop(radius + i * grow, { slope: 6, style: i % 2 ? 'metal' : 'glass', ...o }); return this; }
  /** Ramp, gap, landing hill. v: speed at the lip. */
  jump(v: number, down: number, o: Partial<Parameters<typeof skiJump>[2]> & { kick?: number; ramp?: number } = {}, dress?: Dress) {
    const { kick = 6, ramp = 14, ...j } = o, up = section(this.t, this.name('ramp')).straight(24, { ...wide(6), slope: ramp }).straight(13, { slope: -kick }).pad(12, 11, -6, 6, 34, v); return this.done(skiJump(up, this.name('landing'), { v, down, slow: 0.65, half: 9, out: 8, run: 34, ...j }), dress).neck(); 
  }
  cannon(fwd: number, up: number, down: number, o: Partial<Parameters<typeof mortar>[2]> = {}, dress?: Dress) { return this.done(mortar(section(this.t, this.name('bay')).straight(18, { ...wide(6), slope: 6 }), this.name('shot'), { fwd, up, down, half: 10, before: 9, ...o }), dress).neck(); }
  fling(gap: number, down: number, o: Partial<Parameters<typeof sling>[2]> = {}, dress?: Dress) { return this.done(sling(section(this.t, this.name('kick')), this.name('catch'), { gap, down, ...o }), dress).neck(); }
  /** Islands, each a step to one side of the last, with next to nothing round them. */
  islands(n: number, o: Look & { len?: number; gap?: number; down?: number; half?: number; side?: number; rail?: number } = {}, dress?: (t: Turtle, i: number) => void) {
    let t = section(this.t, this.name('quay')).straight(12, { ...wide(o.half ?? 6), slope: 6 }); const k = this.dir(), id = this.name('island');
    for (let i = 0; i < n; i++) { t = t.gap(o.gap ?? 4, o.down ?? 2, `${id}_${i}`, { slope: o.slope ?? 7, style: i % 2 ? 'main' : o.style ?? 'alt', right: (i % 2 ? -k : k) * (o.side ?? 1.6), shape: { ...wide(o.half ?? 6), railL: o.rail ?? 0.4, railR: o.rail ?? 0.4 } }).straight(o.len ?? 20); dress?.(t, i); }
    return this.done(t);
  }

  /** ---- choices ---- */
  /** Two lanes that leave to either side, turn full circle and meet again underneath. */
  twins(rl: number, rr: number, o: { slope?: number; shapes?: [Partial<Shape>, Partial<Shape>]; styles?: [string, string]; turns?: number } = {}, dress?: (l: Turtle, r: Turtle) => void) {
    const [a, c] = o.shapes ?? [{ ...GUTTER, left: 5, right: 5, railL: 0.6, railR: 0.6 }, PIPE], s = o.slope ?? 9, tan = (d: number) => Math.tan((d * Math.PI) / 180), sr = (Math.atan((tan(s) * rl) / rr) * 180) / Math.PI, turns = (o.turns ?? 1) * 360;
    const pre = section(this.t, this.name('twins')).straight(26, { ...BOARD, left: 5, right: 5, slope: 9 }), [l, r] = fork(pre, [this.name('left'), this.name('right')], 5, o.styles ?? ['alt', 'glass']);
    l.turn(-turns, rl, { ...a, slope: s }, { blend: 0.08 }); r.turn(turns, rr, { ...c, slope: sr }, { blend: 0.08 }); l.straight(26, { slope: 7, bank: 0 }); r.straight(6, { slope: 7 }); dress?.(l, r); return this.done(merge(l, r, -1, this.name('meet')).straight(16, { slope: 9 }));
  }
  /** Two unequal lanes that swing `x` metres out and come back together. */
  split(len: number, drop: number, l: Parameters<typeof M.twoWays>[4], r: Parameters<typeof M.twoWays>[5], dress?: Dress) { const k = this.name('way'); return this.done(M.twoWays(section(this.t, this.name('choice')), [k + 'L', k + 'R', this.name('join')], len, drop, l, r), dress); }
  /** Three lines that swap over. */
  braid(lines: [Partial<Line>, Partial<Line>, Partial<Line>], o: Parameters<typeof interchange>[3] = {}, dress?: (lanes: Turtle[], hub: Turtle) => void) {
    const k = this.name('line'), std: Line[] = [{ name: k + 'a', style: 'glass', shape: PIPE }, { name: k + 'b', style: 'alt', shape: { ...wide(3), R: 12 } }, { name: k + 'c', style: 'metal', shape: { ...GUTTER, railL: 0.6, railR: 0.6 } }], pre = section(this.t, this.name('platform')).straight(24, { ...wide(9), slope: 9 });
    const { lanes, hub } = interchange(pre, lines.map((x, i) => ({ ...std[i], ...x })) as [Line, Line, Line], this.name('hub'), { len: 200, down: 32, swing: 25, ...o }); hub.straight(26, { slope: 9 }); dress?.(lanes, hub); return this.done(hub);
  }
  pyramid(side: number, o: Parameters<typeof pyramid>[3] = {}, dress?: (a: Turtle, b: Turtle) => void) { const k = this.name('face'), pre = section(this.t, this.name('summit')).straight(20, { ...wide(6), slope: 7 }); const t = pyramid(pre, [k + 'a', k + 'b', this.name('base')], side, o); dress?.(this.back(2), this.back(1)); return this.done(t); }
  /** A true funnel: once round the rim, down the wall, and out of the hole. */
  sink(radius: number, depth: number, exit = 60, o: { swirl?: number; styles?: string[] } = {}) {
    const k = this.dir(), sh = (inner: number, outer: number, ri: number, ro: number): Partial<Shape> => k > 0 ? { left: outer, right: inner, railL: ro, railR: ri } : { left: inner, right: outer, railL: ri, railR: ro };
    const t = section(this.t, this.name('rim'), 'metal').straight(20, { ...BOARD, ...sh(4, 6, 1.2, 1.2), slope: 10 }).turn(k * 90, radius, { bank: k * 20, slope: 8 }).turn(k * 70, radius, { bank: k * 38, ...sh(3.4, 5, 0, 1.3) }, { blend: 0.03, ease: 16 }).turn(k * 80, radius, { R: 20, bank: k * 50, ...sh(5, 1, 0, 1.3), slope: 7 }, { blend: 0.03, ease: 50 });
    t.pad(radius * 3, 9, -3, 3, 20, 25).pad(radius * 1.2, 9, -3, 3, 20, 25);
    const hole = funnelBowl(t, this.name('sink'), k, radius, { rim: radius + 0.8, hole: 4, depth, prog: radius * 2.4, exit: k * exit, ...o }); return this.done(hole.straight(8).straight(26, { slope: 14 }, 24));
  }

  /** ---- the end ---- */
  finish(shortcuts: Shortcut[] = [], half = 6): Track {
    const t = section(this.t, 'end').straight(30, { ...BOARD, left: half, right: half, railL: 1.4, railR: 1.4, slope: 9 }).straight(38, { slope: 1 }).straight(16, { slope: -4 }); const track = this.b.finish(t, 46);
    for (const r of track.ribbons) { const more = this.meta.safe?.[r.name]; if (more) for (let i = 0; i < r.n; i++) { const v = more * Math.min(1, r.S[i] / 8); r.railL[i] += v; r.railR[i] += v; } }
    return withShortcuts(track, shortcuts);
  }
}
export { GUTTER, PIPE, planet, wide };
