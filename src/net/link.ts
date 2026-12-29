import {
  encode, encodeStamp, kindOf, payloadOf, sinceStamp, smoothRtt, BYE_LEFT,
  K_BYE, K_DATA, K_HELLO, K_HIDDEN, K_PING, K_PONG, K_WELCOME, MAX_RELIABLE, MAX_UNRELIABLE,
} from './frame.ts';

/** An RTCPeerConnection that some signalling service set up for us. `end` releases it and whatever carried it. */
export interface Carrier { pc: RTCPeerConnection; end(): void }

export interface LinkEvents {
  open(): void; // both channels are ready
  hello(payload: Uint8Array): void;
  welcome(): void;
  data(payload: Uint8Array): void;
  /** after every message of any kind: a chance to do timed work while our own timers are throttled */
  activity(): void;
  /** once, whoever ended it (except our own shut()). bye = a BYE_* reason, or -1 if it just went quiet */
  end(bye: number): void;
}

const UNRELIABLE_BACKLOG = 16_000; // bytes queued before we skip snapshots: the next one is fresher anyway
const RELIABLE_BACKLOG = 4_000_000; // this far behind, the other side is not coming back
const TICK_MS = 1000;
const MISSES = 5; // unanswered ticks before a visible peer counts as gone
const MISSES_HIDDEN = 60; // a background tab, a phone switching apps
const FLOOD = 5000; // messages per tick; the game sends well under 200

/**
 * One peer connection with our own two channels on it. Both ends open them as `negotiated` with fixed ids, so what we get
 * is exactly {ordered, reliable} and {unordered, maxRetransmits: 0} regardless of what the signalling library does.
 */
export class Link {
  rtt = -1;
  isOpen = false;
  readonly born = performance.now();
  #carrier: Carrier;
  #ev: LinkEvents;
  #rel: RTCDataChannel;
  #fast: RTCDataChannel;
  #dead = false;
  #lastTick = performance.now();
  #heard = true; // anything received since the last tick
  #missed = 0;
  #count = 0;
  #peerHidden = false;

  constructor(carrier: Carrier, ev: LinkEvents) {
    this.#carrier = carrier;
    this.#ev = ev;
    const pc = carrier.pc;
    this.#rel = pc.createDataChannel('ctl', { negotiated: true, id: 20, ordered: true });
    this.#fast = pc.createDataChannel('fast', { negotiated: true, id: 21, ordered: false, maxRetransmits: 0 });
    for (const [ch, max] of [[this.#rel, MAX_RELIABLE], [this.#fast, MAX_UNRELIABLE]] as const) {
      ch.binaryType = 'arraybuffer';
      ch.onopen = () => this.#opened();
      ch.onmessage = (e) => this.#receive(e.data, max);
      ch.onclose = () => this.#finish(-1);
    }
    pc.addEventListener('connectionstatechange', this.#state);
    pc.addEventListener('iceconnectionstatechange', this.#state);
  }
  get pc(): RTCPeerConnection { return this.#carrier.pc; }
  get dead(): boolean { return this.#dead; }
  /** For tests: what the browser really gave us. */
  describe(): object {
    const d = (c: RTCDataChannel): object => ({ ordered: c.ordered, maxRetransmits: c.maxRetransmits, state: c.readyState });
    return { reliable: d(this.#rel), unreliable: d(this.#fast) };
  }

  #state = (): void => {
    const s = this.#carrier.pc.connectionState;
    if (s === 'failed' || s === 'closed') this.#finish(-1);
  };
  #opened(): void {
    if (this.#dead || this.isOpen || this.#rel.readyState !== 'open' || this.#fast.readyState !== 'open') return;
    this.isOpen = true;
    this.#ping();
    if (typeof document !== 'undefined' && document.hidden) this.tellHidden(true);
    this.#ev.open();
  }
  #receive(raw: unknown, max: number): void {
    if (this.#dead) return;
    const kind = kindOf(raw, max);
    if (kind < 0) return;
    if (++this.#count > FLOOD) return this.#finish(-1);
    this.#heard = true;
    const p = payloadOf(raw as ArrayBuffer);
    switch (kind) {
      case K_DATA: this.#ev.data(p); break;
      case K_PING: if (p.length === 4) this.#raw(K_PONG, p, false); break;
      case K_PONG: {
        const ms = sinceStamp(p, performance.now());
        if (ms >= 0) this.rtt = smoothRtt(this.rtt, ms);
        break;
      }
      case K_HELLO: this.#ev.hello(p); break;
      case K_WELCOME: this.#ev.welcome(); break;
      case K_HIDDEN: this.#peerHidden = p[0] === 1; break;
      case K_BYE: this.#finish(p.length ? p[0]! : BYE_LEFT); break;
    }
    this.#ev.activity();
  }
  /**
   * Call at least once a second, and also whenever any message arrives: background tabs get timers as rarely as once a
   * minute but still receive messages. Silence is counted in unanswered ticks, not in time, so our own tab having been
   * frozen or throttled never makes somebody else look dead.
   */
  tick(now: number): void {
    if (this.#dead || now - this.#lastTick < TICK_MS * 0.9) return;
    this.#lastTick = now;
    this.#count = 0;
    if (!this.isOpen) return;
    this.#missed = this.#heard ? 0 : this.#missed + 1;
    this.#heard = false;
    if (this.#missed >= (this.#peerHidden ? MISSES_HIDDEN : MISSES)) this.#finish(-1);
    else this.#ping();
  }
  #ping(): void { this.#raw(K_PING, encodeStamp(performance.now()), false); }
  tellHidden(hidden: boolean): void { this.#raw(K_HIDDEN, new Uint8Array([hidden ? 1 : 0]), true); }

  #raw(kind: number, payload: Uint8Array | null, reliable: boolean): void {
    const f = encode(kind, payload, reliable ? MAX_RELIABLE : MAX_UNRELIABLE);
    if (f) this.write(f, reliable);
  }
  sendHello(payload: Uint8Array): void { this.#raw(K_HELLO, payload, true); }
  sendWelcome(): void { this.#raw(K_WELCOME, null, true); }
  /** Send an already encoded frame. */
  write(frame: Uint8Array<ArrayBuffer>, reliable: boolean): void {
    const ch = reliable ? this.#rel : this.#fast;
    if (this.#dead || ch.readyState !== 'open') return;
    if (reliable) { if (ch.bufferedAmount > RELIABLE_BACKLOG) return this.#finish(-1); }
    else if (ch.bufferedAmount > UNRELIABLE_BACKLOG) return;
    try { ch.send(frame); } catch { /* closing, or the browser's own buffer is full: the heartbeat decides */ }
  }

  /** End it ourselves; no end() event. The goodbye is given a moment to get out unless the page itself is going away. */
  shut(bye: number, now = false): void {
    if (this.#dead) return;
    this.#raw(K_BYE, new Uint8Array([bye]), true);
    this.#dispose();
    if (now) this.#release(); else setTimeout(() => this.#release(), 400);
  }
  #finish(bye: number): void {
    if (this.#dead) return;
    this.#dispose();
    this.#release();
    this.#ev.end(bye);
  }
  #dispose(): void {
    this.#dead = true;
    this.isOpen = false;
    this.#carrier.pc.removeEventListener('connectionstatechange', this.#state);
    this.#carrier.pc.removeEventListener('iceconnectionstatechange', this.#state);
    for (const ch of [this.#rel, this.#fast]) ch.onopen = ch.onmessage = ch.onclose = null;
  }
  #release(): void {
    try { this.#carrier.end(); } catch { /* already gone */ }
    try { this.#carrier.pc.close(); } catch { /* already gone */ }
  }
}

/** Runs `tick` every second, and tells links when this tab goes to the background or away. Returns a stop function. */
export function watchPage(tick: () => void, hidden: (h: boolean) => void, leaving: () => void): () => void {
  const timer = setInterval(tick, TICK_MS);
  const vis = (): void => { hidden(document.hidden); tick(); };
  document.addEventListener('visibilitychange', vis);
  window.addEventListener('pagehide', leaving);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', vis);
    window.removeEventListener('pagehide', leaving);
  };
}
