import type { DataConnection, Peer } from 'peerjs';
import { netConfig, peerIdFor } from './config.ts';
import type { Carrier } from './link.ts';

// Imported on demand: PeerJS touches browser globals when it loads, and node tests import this folder.
async function newPeer(id: string | null, token?: string): Promise<Peer> {
  const { Peer } = await import('./lib-peerjs.ts');
  const o = { ...(netConfig.peerjs || {}), config: { iceServers: netConfig.ice }, debug: 0, ...(token ? { token } : {}) };
  return new Peer(id ?? `${peerIdFor('')}c-${crypto.getRandomValues(new Uint32Array(3)).join('-')}`, o);
}
const carrierOf = (c: DataConnection): Carrier | null => {
  const pc = c.peerConnection as RTCPeerConnection | null;
  return pc ? { pc, end: () => c.close() } : null;
};

export interface Signaller { tick(now: number): void; stop(): void }

/**
 * Host side. `ready` fires on the first contact with the server; later outages are repaired quietly.
 * The server gives an id that is in use to whoever knows its `key`, so a refreshed page gets its room back at once.
 */
export function hostOnPeerJs(code: string, key: string, on: { ready(): void; taken(): void; failed(): void; incoming(c: Carrier): void }): Signaller {
  let peer: Peer | null = null, stopped = false, wasReady = false, busy = false;
  let retryAt = Infinity, wait = 1000;
  const retry = (): void => { busy = false; if (retryAt === Infinity) { retryAt = performance.now() + wait; wait = Math.min(wait * 2, 30_000); } };
  const start = async (): Promise<void> => {
    let p: Peer;
    try { p = await newPeer(peerIdFor(code), key); } catch { retry(); return on.failed(); }
    if (stopped) return p.destroy();
    peer = p;
    p.on('open', () => { busy = false; wasReady = true; wait = 1000; retryAt = Infinity; on.ready(); });
    p.on('connection', (c) => {
      c.on('error', () => {}); // an EventEmitter without an error listener throws
      const carrier = carrierOf(c);
      if (carrier) on.incoming(carrier);
    });
    p.on('error', (e) => {
      if (e.type === 'unavailable-id' && !wasReady) on.taken();
      // 'peer-unavailable' and 'webrtc' concern a single visitor
      else if (e.type !== 'peer-unavailable' && e.type !== 'webrtc') on.failed();
    });
    p.on('disconnected', () => { if (!stopped) retry(); });
  };
  busy = true;
  void start();
  return {
    tick(now) {
      if (stopped || busy || now < retryAt) return;
      retryAt = Infinity;
      busy = true;
      if (!peer || peer.destroyed) { wasReady = false; void start(); }
      else try { peer.reconnect(); } catch { retry(); } // same id and token: the server gives us our room back
    },
    stop() { stopped = true; try { peer?.destroy(); } catch { /* fine */ } },
  };
}

/** Client side: one attempt. */
export function joinOnPeerJs(code: string, on: { carrier(c: Carrier): void; noRoom(): void; failed(): void; blocked(): void }): { stop(): void; settle(): void; again(): void } {
  let peer: Peer | null = null, stopped = false;
  const call = (p: Peer): void => {
    const c = p.connect(peerIdFor(code), { serialization: 'raw', reliable: true });
    // PeerJS closes the connection itself when ICE fails, so this is the only place that shows why
    c?.on('error', (e) => { if (!stopped && e.type === 'negotiation-failed') on.blocked(); });
    const carrier = c && carrierOf(c);
    if (carrier) on.carrier(carrier); else on.failed();
  };
  void (async () => {
    let p: Peer;
    try { p = await newPeer(null); } catch { return on.failed(); }
    if (stopped) return p.destroy();
    peer = p;
    p.on('open', () => call(p));
    p.on('error', (e) => {
      if (stopped) return;
      if (e.type === 'peer-unavailable') on.noRoom(); else on.failed();
    });
  })();
  return {
    stop() { stopped = true; try { peer?.destroy(); } catch { /* fine */ } },
    /** Call the host once more. */
    again() { if (!stopped && peer?.open) call(peer); },
    /** Joined: the signalling server has done its job, so hang up on it. Existing connections stay. */
    settle() { stopped = true; try { peer?.disconnect(); } catch { /* fine */ } },
  };
}
