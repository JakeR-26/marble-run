import type { Transport } from '../types.ts';
import { HOST_ID, MAX_PLAYERS } from '../types.ts';
import { MAX_RELIABLE, MAX_UNRELIABLE } from './frame.ts';
import { Hooks } from './hooks.ts';
import { MSG } from './messages.ts';

export interface LoopbackOptions {
  latency?: number; // one way, ms
  jitter?: number; // up to this much extra, ms; reorders unreliable messages
  loss?: number; // 0..1. Unreliable messages vanish, reliable ones arrive a round trip later
  seed?: number;
  /** true = nothing is delivered until advance(ms) is called: fully deterministic */
  manual?: boolean;
}
export interface LoopbackHost extends Transport {
  connect(): Transport;
  /** Move the manual clock on and deliver everything that became due, in order. */
  advance(ms: number): void;
  /** ms on the loopback's own clock */
  readonly now: number;
  /** Live network conditions, may be changed at any time. */
  readonly conditions: { latency: number; jitter: number; loss: number };
  kick(peer: string): void;
}

interface Wire { lastReliable: number } // one direction of one connection

class Net {
  readonly cond: { latency: number; jitter: number; loss: number };
  readonly manual: boolean;
  #rng: number;
  #clock = 0;
  #queue: { at: number; run: () => void }[] = []; // sorted by time, then by insertion
  #timer: ReturnType<typeof setTimeout> | null = null;
  constructor(o: LoopbackOptions) {
    this.cond = { latency: o.latency ?? 0, jitter: o.jitter ?? 0, loss: o.loss ?? 0 };
    this.manual = !!o.manual;
    this.#rng = (o.seed ?? 1) >>> 0;
  }
  get now(): number { return this.manual ? this.#clock : performance.now(); }
  #rand(): number { // mulberry32
    let t = (this.#rng = (this.#rng + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  post(w: Wire, reliable: boolean, run: () => void): void {
    const c = this.cond;
    const lost = c.loss > 0 && this.#rand() < c.loss;
    let at = this.now + c.latency + (c.jitter > 0 ? this.#rand() * c.jitter : 0);
    if (reliable) {
      if (lost) at += 2 * c.latency + c.jitter;
      at = w.lastReliable = Math.max(at, w.lastReliable);
    } else if (lost) return;
    const q = this.#queue;
    let i = q.length;
    while (i > 0 && q[i - 1]!.at > at) i--;
    q.splice(i, 0, { at, run });
    if (!this.manual && i === 0) this.#arm();
  }
  #arm(): void {
    if (this.#timer !== null) clearTimeout(this.#timer);
    this.#timer = null;
    const head = this.#queue[0];
    if (head) this.#timer = setTimeout(() => { this.#timer = null; this.#runUntil(performance.now()); this.#arm(); }, Math.max(0, head.at - performance.now()));
  }
  #runUntil(t: number): void {
    const q = this.#queue;
    while (q.length && q[0]!.at <= t) {
      const e = q.shift()!;
      if (e.at > this.#clock) this.#clock = e.at;
      e.run();
    }
  }
  advance(ms: number): void {
    if (!this.manual) return;
    const end = this.#clock + ms;
    this.#runUntil(end);
    this.#clock = end;
  }
}

const tooBig = (data: Uint8Array, reliable: boolean): boolean => {
  if (data.length <= (reliable ? MAX_RELIABLE : MAX_UNRELIABLE)) return false;
  console.warn(`net: dropped an outgoing message of ${data.length} bytes`);
  return true;
};

class LoopClient extends Hooks implements Transport {
  readonly isHost = false;
  readonly code: string;
  readonly id: string;
  readonly up: Wire = { lastReliable: 0 };
  readonly down: Wire = { lastReliable: 0 };
  open = true; // this side
  #host: LoopHost;
  constructor(host: LoopHost, id: string) { super(); this.#host = host; this.code = host.code; this.id = id; }
  send(to: string | null, data: Uint8Array, reliable: boolean): void {
    if (!this.open || (to !== null && to !== HOST_ID) || tooBig(data, reliable)) return;
    const copy = data.slice();
    this.#host.net.post(this.up, reliable, () => this.#host.receive(this.id, copy));
  }
  receive(data: Uint8Array): void { if (this.open) this.emitMessage(HOST_ID, data); }
  end(message: string): void { if (this.open) { this.open = false; this.emitClosed(message); } }
  rtt(peer: string): number { return this.open && peer === HOST_ID ? this.#host.roundTrip() : -1; }
  close(): void {
    if (!this.open) return;
    this.open = false;
    this.#host.net.post(this.up, true, () => this.#host.gone(this.id));
  }
}

class LoopHost extends Hooks implements LoopbackHost {
  readonly isHost = true;
  readonly code = 'LOCAL';
  readonly net: Net;
  #peers = new Map<string, LoopClient>();
  #reserved = 0;
  #next = 1;
  #open = true;
  constructor(o: LoopbackOptions) { super(); this.net = new Net(o); }
  get now(): number { return this.net.now; }
  get conditions(): { latency: number; jitter: number; loss: number } { return this.net.cond; }
  advance(ms: number): void { this.net.advance(ms); }
  roundTrip(): number { return 2 * this.net.cond.latency + this.net.cond.jitter; }

  connect(): Transport {
    const c = new LoopClient(this, `p${this.#next++}`);
    if (!this.#open || this.#reserved >= MAX_PLAYERS - 1) {
      const why = this.#open ? MSG.full : MSG.noRoom;
      this.net.post(c.down, true, () => c.end(why));
      return c;
    }
    this.#reserved++;
    this.net.post(c.up, true, () => {
      if (!this.#open) return this.net.post(c.down, true, () => c.end(MSG.hostLeft));
      this.#peers.set(c.id, c);
      this.emitJoin(c.id);
    });
    return c;
  }
  send(to: string | null, data: Uint8Array, reliable: boolean): void {
    if (!this.#open || tooBig(data, reliable)) return;
    if (to !== null) {
      const c = this.#peers.get(to);
      if (c) this.#post(c, data.slice(), reliable);
    } else for (const c of this.#peers.values()) this.#post(c, data.slice(), reliable);
  }
  #post(c: LoopClient, data: Uint8Array, reliable: boolean): void { this.net.post(c.down, reliable, () => c.receive(data)); }
  receive(id: string, data: Uint8Array): void { if (this.#open && this.#peers.has(id)) this.emitMessage(id, data); }
  gone(id: string): void {
    if (!this.#open || !this.#peers.delete(id)) return;
    this.#reserved--;
    this.emitLeave(id);
  }
  kick(id: string): void {
    const c = this.#peers.get(id);
    if (!c) return;
    this.net.post(c.down, true, () => c.end(MSG.kicked));
    this.gone(id);
  }
  rtt(peer: string): number { return this.#peers.has(peer) ? this.roundTrip() : -1; }
  close(): void {
    if (!this.#open) return;
    this.#open = false;
    for (const c of this.#peers.values()) this.net.post(c.down, true, () => c.end(MSG.hostLeft));
    this.#peers.clear();
  }
}

/** A host transport with no peers (solo play), plus connect() for linked clients in the same process. No browser API. */
export function createLoopback(options: LoopbackOptions = {}): LoopbackHost { return new LoopHost(options); }
