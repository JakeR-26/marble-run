import type { Transport } from '../types.ts';
import { MAX_PLAYERS } from '../types.ts';
import { makeCode } from './codes.ts';
import { netConfig } from './config.ts';
import {
  BYE_AWAY, BYE_FULL, BYE_KICKED, BYE_LEFT, BYE_VERSION, K_DATA, MAX_RELIABLE, MAX_UNRELIABLE, PROTOCOL, TOKEN_LEN, encode,
} from './frame.ts';
import { Hooks } from './hooks.ts';
import type { Carrier } from './link.ts';
import { Link, watchPage } from './link.ts';
import { MSG } from './messages.ts';
import { hostOnNostr } from './nostr.ts';
import type { Signaller } from './peerjs.ts';
import { hostOnPeerJs } from './peerjs.ts';

const MAX_WAITING = 32; // connections that have not said hello yet
const HELLO_TIMEOUT = 30_000;
const SETTLE_MS = 5000; // once one service is up, how long to wait for the other's verdict
const GIVE_UP_MS = 20_000;

export class HostTransport extends Hooks implements Transport {
  readonly isHost = true;
  readonly code: string;
  readonly key: string;
  #peers = new Map<string, { link: Link; token: string }>();
  #waiting = new Set<Link>();
  #signals: Signaller[] = [];
  #next = 1;
  #open = true;
  #lastTick = 0;
  #unwatch: () => void;

  constructor(code: string, key: string) {
    super();
    this.code = code;
    this.key = key;
    this.#unwatch = watchPage(() => this.#tick(), (h) => { for (const p of this.#peers.values()) p.link.tellHidden(h); }, () => this.#shut(true));
  }
  addSignaller(s: Signaller): void { if (this.#open) this.#signals.push(s); else s.stop(); }

  /** Somebody new arrived through any signalling service. */
  accept(carrier: Carrier): void {
    if (!this.#open || this.#waiting.size >= MAX_WAITING) { carrier.end(); return; }
    let id = '';
    let link: Link;
    try {
      link = new Link(carrier, {
        open() {},
        welcome() {}, // only hosts send this; ignore
        hello: (p) => {
          if (id) return link.sendWelcome(); // our first welcome is on its way or got lost
          if (!link.isOpen || p.length !== TOKEN_LEN + 1) return;
          this.#waiting.delete(link);
          if (p[0] !== PROTOCOL) return link.shut(BYE_VERSION);
          const token = p.subarray(1).join();
          for (const q of this.#peers.values()) if (q.token === token) return link.shut(BYE_LEFT); // reached us twice
          if (this.#peers.size >= MAX_PLAYERS - 1) return link.shut(BYE_FULL);
          id = `p${this.#next++}`;
          this.#peers.set(id, { link, token });
          link.sendWelcome();
          this.emitJoin(id);
        },
        data: (p) => { if (id) this.emitMessage(id, p); },
        activity: () => this.#tick(),
        end: () => {
          this.#waiting.delete(link);
          if (id && this.#peers.delete(id)) this.emitLeave(id);
        },
      });
    } catch { carrier.end(); return; }
    this.#waiting.add(link);
  }

  #tick(): void {
    const now = performance.now();
    if (!this.#open || now - this.#lastTick < 250) return;
    this.#lastTick = now;
    for (const p of this.#peers.values()) p.link.tick(now);
    for (const l of this.#waiting) if (now - l.born > HELLO_TIMEOUT) { this.#waiting.delete(l); l.shut(BYE_LEFT); }
    for (const s of this.#signals) s.tick(now);
  }

  send(to: string | null, data: Uint8Array, reliable: boolean): void {
    if (!this.#open) return;
    const frame = encode(K_DATA, data, reliable ? MAX_RELIABLE : MAX_UNRELIABLE);
    if (!frame) { console.warn(`net: dropped an outgoing message of ${data.length} bytes`); return; }
    if (to !== null) this.#peers.get(to)?.link.write(frame, reliable);
    else for (const p of this.#peers.values()) p.link.write(frame, reliable);
  }
  rtt(peer: string): number { return this.#peers.get(peer)?.link.rtt ?? -1; }
  /** Remove a player. They see "The host removed you from the room." onLeave fires as for anyone else. */
  kick(peer: string): void {
    const p = this.#peers.get(peer);
    if (!p) return;
    this.#peers.delete(peer);
    p.link.shut(BYE_KICKED);
    this.emitLeave(peer);
  }
  describe(peer: string): object | undefined { return this.#peers.get(peer)?.link.describe(); }
  close(): void { this.#shut(false); }
  #shut(now: boolean): void {
    if (!this.#open) return;
    this.#open = false;
    this.#unwatch();
    for (const p of this.#peers.values()) p.link.shut(now ? BYE_AWAY : BYE_LEFT, now); // after a refresh the host is back in a moment
    for (const l of this.#waiting) l.shut(BYE_LEFT, now);
    this.#peers.clear();
    this.#waiting.clear();
    const stop = (): void => { for (const s of this.#signals) s.stop(); }; // also tears down the connections it set up
    if (now) stop(); else setTimeout(stop, 500);
    // The page may come back from the back/forward cache with a dead room: say so.
    if (now) this.emitClosed(MSG.hostLeft);
  }
}

const makeKey = (): string => crypto.getRandomValues(new Uint32Array(4)).join('-');

/**
 * Resolves once at least one matchmaking service knows the room; the other keeps trying in the background.
 * With `old`, it is that room or none.
 */
export function openRoom(old?: { code: string; key: string }): Promise<HostTransport> {
  return new Promise((resolve, reject) => {
    if (typeof RTCPeerConnection === 'undefined') return reject(new Error(MSG.noWebRtc));
    const began = performance.now();
    const attempt = (): void => {
      const host = new HostTransport(old?.code ?? makeCode(), old?.key ?? makeKey());
      type S = 'wait' | 'up' | 'down';
      let peerjs: S = netConfig.peerjs === false ? 'down' : 'wait';
      let nostr: S = netConfig.nostr === false ? 'down' : 'wait';
      let done = false;
      const settle = (f: () => void): void => { if (!done) { done = true; clearTimeout(grace); clearTimeout(limit); f(); } };
      const ok = (): void => settle(() => resolve(host));
      const fail = (): void => settle(() => { host.close(); reject(new Error(MSG.unreachable)); });
      let grace: ReturnType<typeof setTimeout> | undefined;
      const limit = setTimeout(() => (peerjs === 'up' || nostr === 'up' ? ok() : fail()), Math.max(1000, GIVE_UP_MS - (performance.now() - began)));
      const judge = (): void => {
        if (peerjs === 'up' || (nostr === 'up' && peerjs === 'down')) ok();
        else if (nostr === 'up') grace ??= setTimeout(ok, SETTLE_MS);
        else if (peerjs === 'down' && nostr === 'down') fail();
      };
      const incoming = (c: Carrier): void => host.accept(c);
      if (peerjs === 'wait') host.addSignaller(hostOnPeerJs(host.code, host.key, {
        incoming,
        ready() { peerjs = 'up'; judge(); },
        failed() { if (peerjs === 'wait') { peerjs = 'down'; judge(); } },
        taken() { if (!old) settle(() => { host.close(); attempt(); }); }, // someone has this code: pick another. Our own old one is asked for again by itself
      }));
      if (nostr === 'wait') host.addSignaller(hostOnNostr(host.code, {
        incoming,
        ready() { nostr = 'up'; judge(); },
        failed() { if (nostr === 'wait') { nostr = 'down'; judge(); } },
      }));
      judge();
    };
    attempt();
  });
}
