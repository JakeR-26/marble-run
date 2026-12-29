import type { Transport } from '../types.ts';
import { HOST_ID } from '../types.ts';
import { normalizeCode } from './codes.ts';
import { netConfig } from './config.ts';
import {
  BYE_AWAY, BYE_FULL, BYE_KICKED, BYE_LEFT, BYE_VERSION, K_DATA, MAX_RELIABLE, MAX_UNRELIABLE, PROTOCOL, TOKEN_LEN, encode,
} from './frame.ts';
import { Hooks } from './hooks.ts';
import type { Carrier } from './link.ts';
import { Link, watchPage } from './link.ts';
import { MSG } from './messages.ts';
import { joinOnNostr } from './nostr.ts';
import { joinOnPeerJs } from './peerjs.ts';

const ROOM_SEARCH_MS = 6000; // on the fallback, once a relay is reached, before we say there is no such room
const CONNECT_MS = 20_000; // for a room that answered but does not connect
const GIVE_UP_MS = 35_000;
const CALL_AGAIN_MS = 4000; // while waiting for a host to come back

export class ClientTransport extends Hooks implements Transport {
  readonly isHost = false;
  readonly code: string;
  #link: Link;
  #stop: () => void;
  #open = true;
  #unwatch: () => void;
  constructor(code: string, link: Link, stop: () => void) {
    super();
    this.code = code;
    this.#link = link;
    this.#stop = stop;
    this.#unwatch = watchPage(() => link.tick(performance.now()), (h) => link.tellHidden(h), () => this.#shut(true));
  }
  receive(p: Uint8Array): void {
    if (!this.#open) return;
    this.emitMessage(HOST_ID, p);
  }
  ended(bye: number): void {
    if (!this.#open) return;
    this.#open = false;
    this.#unwatch();
    this.#stop();
    this.emitClosed(bye === BYE_KICKED ? MSG.kicked : bye === BYE_LEFT ? MSG.hostLeft : bye === BYE_AWAY ? MSG.hostAway : MSG.lost);
  }
  send(to: string | null, data: Uint8Array, reliable: boolean): void {
    if (!this.#open || (to !== null && to !== HOST_ID)) return;
    const frame = encode(K_DATA, data, reliable ? MAX_RELIABLE : MAX_UNRELIABLE);
    if (frame) this.#link.write(frame, reliable);
    else console.warn(`net: dropped an outgoing message of ${data.length} bytes`);
  }
  rtt(peer: string): number { return this.#open && peer === HOST_ID ? this.#link.rtt : -1; }
  describe(): object { return this.#link.describe(); }
  close(): void { this.#shut(false); }
  #shut(now: boolean): void {
    if (!this.#open) return;
    this.#open = false;
    this.#unwatch();
    this.#link.shut(BYE_LEFT, now);
    if (now) this.#stop(); else setTimeout(this.#stop, 500);
    if (now) this.emitClosed(MSG.lost);
  }
}

/** With `patience` (ms) a room that is not there is waited for, because its host is probably refreshing the page. */
export function joinRoom(input: string, patience = 0): Promise<ClientTransport> {
  return new Promise((resolve, reject) => {
    const code = normalizeCode(input);
    if (!code) return reject(new Error(MSG.badCode));
    if (typeof RTCPeerConnection === 'undefined') return reject(new Error(MSG.noWebRtc));

    const hello = new Uint8Array(TOKEN_LEN + 1); // the token lets the host notice we arrived by both routes
    crypto.getRandomValues(hello);
    hello[0] = PROTOCOL;

    let transport: ClientTransport | null = null;
    let done = false;
    const links = new Map<Link, Route>();
    interface Route { stop(): void; settle(): void }
    let viaPeer: (Route & { again(): void }) | null = null, viaNostr: Route | null = null;
    // what we learned, to choose the most helpful message
    let peerSaysNoRoom = false, peerDown = netConfig.peerjs === false, peerBlocked = false;
    let nostrDown = netConfig.nostr === false, nostrSearched = false, nostrReached = false;

    const timers = new Set<ReturnType<typeof setTimeout>>();
    const after = (ms: number, f: () => void): void => { timers.add(setTimeout(f, ms)); };
    const helloTimer = setInterval(() => { for (const l of links.keys()) if (l.isOpen) l.sendHello(hello); }, 250);
    const answered = new WeakSet<Link>();
    // What we sent may have reached the page that was just closed, so an old call is no use: make a new one.
    const callTimer = patience ? setInterval(() => {
      let waiting = false;
      for (const [l, r] of links) if (r === viaPeer) { if (answered.has(l)) waiting = true; else { links.delete(l); l.shut(BYE_LEFT); } }
      if (!waiting) viaPeer?.again();
    }, CALL_AGAIN_MS) : undefined;
    const finish = (): void => { done = true; clearInterval(helloTimer); clearInterval(callTimer); for (const t of timers) clearTimeout(t); };
    const fail = (message: string): void => {
      if (done) return;
      finish();
      for (const l of links.keys()) l.shut(BYE_LEFT);
      setTimeout(() => { viaPeer?.stop(); viaNostr?.stop(); }, 500);
      reject(new Error(message));
    };
    const verdict = (): void => {
      if (done) return;
      if (peerBlocked) return fail(MSG.blocked);
      if (!(peerDown || (peerSaysNoRoom && !patience)) || !(nostrDown || nostrSearched)) return;
      fail(peerSaysNoRoom || nostrSearched ? MSG.noRoom : MSG.unreachable);
    };

    const addLink = (carrier: Carrier, route: () => Route | null): void => {
      if (done) { carrier.end(); return; }
      let link: Link;
      try {
        link = new Link(carrier, {
          open() { link.sendHello(hello); },
          hello() {}, // another client that shares our fallback slot
          welcome() {
            if (done) return;
            finish();
            const mine = route();
            for (const l of links.keys()) if (l !== link) l.shut(BYE_LEFT);
            for (const r of [viaPeer, viaNostr]) if (r !== mine) r?.stop();
            // Trickled ICE candidates may still improve the path: hang up on the service a little later.
            const settled = setTimeout(() => mine?.settle(), 4000);
            transport = new ClientTransport(code, link, () => { clearTimeout(settled); mine?.stop(); });
            resolve(transport);
          },
          data(p) { transport?.receive(p); },
          activity() { link.tick(performance.now()); },
          end(bye) {
            links.delete(link);
            if (transport) return transport.ended(bye);
            if (done) return;
            if (bye === BYE_FULL) fail(MSG.full);
            else if (bye === BYE_VERSION) fail(MSG.version);
            else if (route() === viaPeer) { peerDown = true; startFallback(); verdict(); }
          },
        });
      } catch { carrier.end(); return; }
      links.set(link, route()!);
    };

    const startFallback = (): void => {
      if (done || viaNostr || netConfig.nostr === false) return;
      viaNostr = joinOnNostr(code, {
        carrier: (c) => addLink(c, () => viaNostr),
        reached() { if (!nostrReached) { nostrReached = true; after(ROOM_SEARCH_MS, () => { nostrSearched = true; verdict(); }); } },
        failed() { if (!nostrReached) { nostrDown = true; verdict(); } },
      });
    };

    if (netConfig.peerjs !== false) {
      viaPeer = joinOnPeerJs(code, {
        carrier(c) {
          const pc = c.pc;
          // An answer proves the room exists; not connecting after that is the network's fault, whichever service we use.
          pc.addEventListener('signalingstatechange', () => {
            if (pc.signalingState !== 'stable' || !pc.remoteDescription) return;
            for (const l of links.keys()) if (l.pc === pc) answered.add(l);
            after(CONNECT_MS, () => { peerBlocked = true; verdict(); });
          });
          addLink(c, () => viaPeer);
        },
        blocked() { peerBlocked = true; verdict(); },
        noRoom() { peerSaysNoRoom = true; startFallback(); verdict(); },
        failed() { if (!viaPeerAnswered()) { peerDown = true; startFallback(); verdict(); } },
      });
      after(netConfig.fallbackAfterMs, startFallback);
    } else startFallback();
    // A server hiccup after the host has answered does not matter: the browsers are already talking.
    const viaPeerAnswered = (): boolean => { for (const [l, r] of links) if (r === viaPeer && l.isOpen) return true; return false; };
    after(patience || GIVE_UP_MS, () => fail(peerSaysNoRoom || nostrReached ? MSG.noRoom : MSG.unreachable));
    verdict();
  });
}
