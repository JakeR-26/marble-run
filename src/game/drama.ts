import type { SimEvent, Track } from '../types.ts';
import { MAX_PLAYERS as N, STATUS } from '../types.ts';
import { F, STRIDE } from '../sim/world.ts';
import type { World } from '../sim/world.ts';

export type CallKind = 'fall' | 'knock' | 'lead' | 'air' | 'shortcut' | 'comeback' | 'stretch' | 'photo' | 'win' | 'finish';
/** One thing worth saying. banner: big in the middle, otherwise a line in the feed. slot: whose colour to show, or -1. */
export interface Callout { kind: CallKind; text: string; sub: string; mine: boolean; banner: boolean; slot: number; at: number }

const CELL = 10; // metres of progress between time stamps
const HARD = 3.2, BLAME = 240; // a knock counts if it was this hard (m/s) and this recent (ticks)
const LINES = {
  knock: ['{a} knocked {b} off', '{a} sent {b} packing', '{a} did not say sorry to {b}', '{b} was shown the door by {a}', '{a} needed that space more than {b}', '{b} has been moved along by {a}'],
  iKnock: ['Cheerio, {b}', 'Mind out, {b}', 'Off you pop, {b}', '{b} had it coming', 'After you, {b}'],
  knockMe: ['{a} sent you packing', 'Shoved off by {a}', '{a} did that on purpose', '{a} says cheerio'],
  fall: ['{a} went the scenic way', '{a} forgot about the edge', '{a} has left the building', '{a} took the bend personally', '{a} ran out of track'],
  iFall: ['Over the edge', 'That was the edge', 'Bit keen, that', 'Gravity wins again', 'Down you go'],
  lead: ['{a} nicks the lead', '{a} goes in front', '{a} takes over at the front', 'New leader: {a}'],
  iLead: ['You\u2019re in front', 'Lead\u2019s yours', 'Out in front'],
  lost: ['{a} nicked your lead', '{a} has your spot now', '{a} went past you into the lead'],
  scrap: ['{a} and {b} can\u2019t settle on a leader', '{a} and {b} are fighting over first'],
  air: ['{a} flew for {n} seconds', '{a} got {n} seconds of air', '{a} was a bird for {n} seconds'],
  iAir: ['{n} seconds of air', '{n} seconds without a floor', 'Flew for {n} seconds'],
  shortcut: ['{a} found a shortcut', '{a} skipped a bit', '{a} knows a quicker way'],
  comeback: ['{a} is up from {n}', '{a} came back from {n}'],
} as const;
const nth = (n: number) => n + (n > 10 && n < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');

/**
 * Reads the race and decides what is worth telling: who shoved whom off, who took the lead, long flights, comebacks, close finishes.
 * Also keeps the running order and the gaps in seconds. Works from the local world, so every client tells its own story.
 */
export class Drama {
  /** marble indices, best first; `place` is the reverse, 1-based */
  readonly order = new Int8Array(N); readonly place = new Int8Array(N); count = 0;
  /** the leader is nearly home (stays true until the next race) */
  stretch = false;
  /** finished marbles, and the player's own place once home */
  home = 0; myPlace = 0;
  private readonly push: (c: Callout) => void; private readonly name: (i: number) => string;
  private pass = new Float32Array(0); private cells = 0; private cell = new Int32Array(N); private length = 1;
  private key = new Float64Array(N); private hitBy = new Int8Array(N); private hitAt = new Int32Array(N); private air = new Float32Array(N); private shot = new Uint8Array(N);
  private worst = new Int8Array(N); private worstT = new Float32Array(N); private kos = 0; private bestAir = 0; private myAir = 0;
  private leader = -1; private prevLeader = -1; private rival = -1; private rivalT = 0; private leadAt = -99; private swaps = 0; private scrapAt = -99; private lastFin = -1; private lastFinT = 0;
  private w: World | null = null; private lineAt = -99; private t = 0; private me = -1; private turn: Record<string, number> = {}; private look = 0;

  constructor(push: (c: Callout) => void, name: (i: number) => string) { this.push = push; this.name = name; }

  reset(track: Track) {
    this.length = track.length; this.cells = Math.ceil(track.length / CELL) + 8; if (this.pass.length < this.cells * N) this.pass = new Float32Array(this.cells * N); this.pass.fill(-1);
    this.cell.fill(0); this.hitBy.fill(-1); this.hitAt.fill(-1e6); this.air.fill(0); this.shot.fill(0); this.worst.fill(0); this.worstT.fill(0); for (let i = 0; i < N; i++) { this.order[i] = i; this.place[i] = 0; }
    this.count = this.home = this.myPlace = this.kos = this.swaps = this.bestAir = this.myAir = 0; this.stretch = false; this.leader = this.prevLeader = this.rival = this.lastFin = -1; this.leadAt = this.scrapAt = this.lineAt = -99; this.t = 0;
  }

  private line(pool: keyof typeof LINES, a = '', b = '', n = '') { const l = LINES[pool], k = this.turn[pool] ?? Math.floor(Math.random() * l.length); this.turn[pool] = k + 1; return l[k % l.length].replace('{a}', a).replace('{b}', b).replace('{n}', n); }
  private banner(kind: CallKind, text: string, sub = '', slot = this.me) { this.push({ kind, text, sub, mine: slot === this.me, banner: true, slot, at: performance.now() }); }
  /** A line about somebody else. rest: seconds of quiet it needs before it, so that dull news waits for a gap and is otherwise dropped. */
  private feed(kind: CallKind, rest: number, slot: number, text: string, mine = false) { if (!mine && this.t - this.lineAt < rest) return false; this.lineAt = this.t; this.push({ kind, text, sub: '', mine, banner: false, slot, at: performance.now() }); return true; }

  event(e: SimEvent) {
    const { i, j } = e, me = this.me;
    if (e.type === 'hit') { if (e.strength >= HARD && j >= 0) { this.hitBy[i] = j; this.hitBy[j] = i; this.hitAt[i] = this.hitAt[j] = e.tick; } }
    else if (e.type === 'bumper') { if (j === -2) this.shot[i] = 1; }
    else if (e.type === 'fall') {
      const by = e.tick - this.hitAt[i] < BLAME ? this.hitBy[i] : -1; this.hitBy[i] = -1;
      if (i === me) this.banner('fall', by >= 0 ? this.line('knockMe', this.name(by)) : this.line('iFall'));
      else if (by === me && by >= 0) this.banner('knock', this.line('iKnock', '', this.name(i)), ++this.kos > 1 ? this.kos + ' knocked off so far' : '');
      else if (by >= 0) this.feed('knock', 1.4, i, this.line('knock', this.name(by), this.name(i)));
      else if (this.place[i] > 0 && this.place[i] <= 3 && this.t > 5) this.feed('fall', 4, i, this.line('fall', this.name(i)));
    } else if (e.type === 'shortcut') {
      if (i === me) this.banner('shortcut', 'Shortcut', Math.round(e.strength) + ' metres saved'); else this.feed('shortcut', 1, i, this.line('shortcut', this.name(i)));
    } else if (e.type === 'finish') this.finished(i, e.strength);
  }
  private finished(i: number, ticks: number) {
    const last = this.lastFin, gap = (ticks - this.lastFinT) / 120, close = last >= 0 && Math.abs(gap) < 0.3, by = Math.abs(gap) < 0.005 ? 'nothing at all' : Math.abs(gap).toFixed(2) + ' s', first = last < 0; this.home++;
    if (first || ticks > this.lastFinT) { this.lastFin = i; this.lastFinT = ticks; }
    if (i === this.me) {
      let p = 1; const w = this.w!; for (let k = 0; k < N; k++) if (k !== i && w.s[k * STRIDE + F.STATUS] === STATUS.FINISHED && w.s[k * STRIDE + F.FINISH] < ticks) p++; this.myPlace = p;
      this.banner('finish', nth(p), close && gap > 0 ? this.name(last) + ' beat you by ' + by : p === 1 ? 'You won it' : p === this.count ? 'Somebody had to' : p < 4 ? 'That\u2019s a podium' : 'Home in one piece');
    } else if (close && last === this.me) this.feed('photo', 0, i, 'You beat ' + this.name(i) + ' by ' + by, true);
    else if (close && this.home === 2) this.feed('photo', 0, last, 'Photo finish: ' + this.name(last) + ' by ' + by);
    else if (first) this.feed('win', 0, i, this.name(i) + ' wins it');
  }

  /** Once per frame. mask: bit i set if marble i races. me: the player's marble or -1. */
  update(w: World, t: number, dt: number, mask: number, me: number) {
    this.me = me >= 0 && mask & (1 << me) ? me : -1; this.t = t; this.w = w; const s = w.s, O = this.order, K = this.key; let n = 0;
    for (let i = 0; i < N; i++) { const o = i * STRIDE; K[i] = !(mask & (1 << i)) ? -1e9 : s[o + F.STATUS] === STATUS.FINISHED ? 1e9 - s[o + F.FINISH] : s[o + F.PROG]; if (mask & (1 << i)) n++; }
    this.count = n; for (let a = 1; a < N; a++) { const v = O[a]; let b = a - 1; while (b >= 0 && K[O[b]] < K[v]) { O[b + 1] = O[b]; b--; } O[b + 1] = v; } // nearly sorted already
    for (let a = 0; a < N; a++) this.place[O[a]] = a + 1; if (t <= 0) return;
    for (let i = 0; i < N; i++) if (mask & (1 << i)) this.track(s, i, t);
    if (this.home > 0) { this.stretch = true; return; }
    const top = O[0], done = K[top] / this.length;
    if (!this.stretch && done > 0.9 && done < 1.01) { this.stretch = true; this.banner('stretch', 'Final stretch', this.me < 0 ? '' : top === this.me ? 'Don\u2019t look back' : this.name(top) + ' is nearly home', -1); }
    this.lead(top, t, dt);
    if ((this.look += dt) > 0.25) { this.look = 0; for (let i = 0; i < n; i++) this.comeback(O[i], i + 1, t); }
  }
  private track(s: Float64Array, i: number, t: number) {
    const o = i * STRIDE, p = s[o + F.PROG], c = Math.min(this.cells - 1, Math.max(0, Math.floor(p / CELL))), v = Math.max(4, Math.hypot(s[o + 3], s[o + 4], s[o + 5]));
    if (c < this.cell[i]) this.cell[i] = c; else while (this.cell[i] < c) { const k = ++this.cell[i]; this.pass[i * this.cells + k] = t - Math.min(2, (p - k * CELL) / v); } // a gap in time, not metres: when did it come by here
    const air = s[o + F.AIR], racing = s[o + F.STATUS] === STATUS.RACING && s[o + F.LOST] === 0;
    if (!racing) this.air[i] = 0; else if (air > this.air[i]) this.air[i] = air;
    else if (air === 0 && this.air[i] > 0) {
      const f = this.air[i], shot = this.shot[i]; this.air[i] = 0; if (f > 0.3) this.shot[i] = 0;
      if (i === this.me) { if (f > 1.7 && f > this.myAir + 0.15) { this.myAir = f; this.banner('air', this.line('iAir', '', '', f.toFixed(1))); } }
      else if (f > 2.2 && !shot && f > this.bestAir + 0.2) { this.bestAir = f; this.feed('air', 4, i, this.line('air', this.name(i), '', f.toFixed(1))); }
    }
  }
  private lead(top: number, t: number, dt: number) {
    if (this.leader < 0 || t < 5) { this.leader = top; return; }
    if (top === this.leader) { this.rival = -1; return; } if (top !== this.rival) { this.rival = top; this.rivalT = 0; } if ((this.rivalT += dt) < 0.45) return; // side by side they swap all the time
    const old = this.leader, me = this.me; this.leader = top; this.rival = -1; this.swaps = t - this.leadAt < 6 ? this.swaps + 1 : 0; const quick = t - this.leadAt < 3;
    if (this.swaps >= 3 && top === this.prevLeader && t - this.scrapAt > 20 && top !== me && old !== me) { this.scrapAt = t; this.feed('lead', 1, top, this.line('scrap', this.name(top), this.name(old))); }
    else if (top === me) { if (!quick) this.banner('lead', this.line('iLead')); } else if (old === me) { if (!quick) this.feed('lead', 0, top, this.line('lost', this.name(top)), true); }
    else if (!quick) this.feed('lead', 2.5, top, this.line('lead', this.name(top)));
    this.prevLeader = old; this.leadAt = t;
  }
  private comeback(i: number, p: number, t: number) {
    if (t < 8 || p >= this.worst[i] || t - this.worstT[i] > 35) { this.worst[i] = p; this.worstT[i] = t; return; }
    const from = this.worst[i]; if (from - p < (i === this.me ? 4 : 6) || p > 5) return; this.worst[i] = p; this.worstT[i] = t;
    if (i === this.me) this.banner('comeback', nth(from) + ' to ' + nth(p), 'Where did you come from'); else this.feed('comeback', 2.5, i, this.line('comeback', this.name(i), '', nth(from)));
  }
  /** Seconds between two marbles, front one first: how long ago it was where the other one is now. */
  gap(w: World, front: number, back: number, t: number): number {
    const s = w.s, o = back * STRIDE, p = Math.max(0, s[o + F.PROG]), c = Math.min(this.cells - 2, Math.floor(p / CELL)), q = front * this.cells + c, a = this.pass[q], b = this.pass[q + 1];
    if (a >= 0 && b >= a && s[front * STRIDE + F.PROG] >= (c + 1) * CELL) return Math.max(0, t - (a + ((b - a) * (p - c * CELL)) / CELL));
    return Math.max(0, (s[front * STRIDE + F.PROG] - p) / Math.max(8, Math.hypot(s[o + 3], s[o + 4], s[o + 5])));
  }
}
