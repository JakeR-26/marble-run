import type { JoinRoomConfig } from 'trystero';
import { APP_PREFIX, netConfig } from './config.ts';
import type { Carrier } from './link.ts';
import type { Signaller } from './peerjs.ts';

/**
 * Fallback matchmaking: Trystero over public Nostr relays.
 *
 * Trystero connects everybody in a room with everybody else. To keep our star shape, the code stands for SLOTS separate
 * Trystero rooms. The host sits in all of them as a `passive` member (it answers, but never announces itself) and each
 * client picks one at random. Two clients in the same slot do connect to each other, but only the host answers HELLO, so
 * that link is never used. All slots share one set of relay sockets and one subscription.
 */
const SLOTS = 16;
type Lib = typeof import('./lib-trystero.ts');
const load = (): Promise<Lib> => import('./lib-trystero.ts');

const config = (passive: boolean): JoinRoomConfig => ({
  appId: APP_PREFIX,
  passive,
  identity: 'none',
  rtcConfig: { iceServers: netConfig.ice },
  relayConfig: { warnOnRelayFailure: false, ...(netConfig.nostr ? { urls: netConfig.nostr } : {}) },
});
const slotName = (code: string, i: number): string => `${code}/${i}`;
const anyRelayOpen = (lib: Lib): boolean => Object.values(lib.getRelaySockets()).some((s) => s?.readyState === 1);

let parking: ReturnType<typeof setTimeout> | null = null;
function wakeRelays(lib: Lib): void {
  if (parking !== null) clearTimeout(parking);
  parking = null;
  lib.setRelayConnectivity('auto');
}

function enter(lib: Lib, code: string, slot: number, passive: boolean, on: { carrier(c: Carrier): void; failed(): void }): () => void {
  const room = lib.joinRoom(config(passive), slotName(code, slot));
  room.onError((e) => { if (e.code === 'relay-failed') on.failed(); });
  room.onPeerJoin(({ peerId }) => {
    const pc = room.getPeers()[peerId]?.connection;
    if (pc) on.carrier({ pc, end: () => {} });
  });
  return () => { room.leave().catch(() => {}); };
}

export function hostOnNostr(code: string, on: { ready(): void; failed(): void; incoming(c: Carrier): void }): Signaller {
  let stopped = false, ready = false;
  const leave: (() => void)[] = [];
  let poll: ReturnType<typeof setInterval> | undefined;
  void load().then((lib) => {
    if (stopped) return;
    wakeRelays(lib);
    for (let i = 0; i < SLOTS; i++) leave.push(enter(lib, code, i, true, { carrier: on.incoming, failed: () => { if (!ready) on.failed(); } }));
    poll = setInterval(() => {
      if (!anyRelayOpen(lib)) return;
      clearInterval(poll);
      ready = true;
      on.ready();
    }, 100);
  }).catch(() => { if (!stopped) on.failed(); });
  return {
    tick() {}, // Trystero reconnects to relays by itself
    stop() { stopped = true; clearInterval(poll); for (const f of leave) f(); },
  };
}

export function joinOnNostr(code: string, on: { carrier(c: Carrier): void; reached(): void; failed(): void }): { stop(): void; settle(): void } {
  let stopped = false, lib: Lib | null = null;
  let leave: (() => void) | null = null;
  let poll: ReturnType<typeof setInterval> | undefined;
  void load().then((l) => {
    if (stopped) return;
    lib = l;
    wakeRelays(l);
    leave = enter(l, code, Math.floor(Math.random() * SLOTS), false, { carrier: on.carrier, failed: on.failed });
    poll = setInterval(() => { if (anyRelayOpen(l)) { clearInterval(poll); on.reached(); } }, 100);
  }).catch(() => { if (!stopped) on.failed(); });
  return {
    stop() { stopped = true; clearInterval(poll); leave?.(); },
    /** Joined: stay in the room (leaving would close the connection) but hang up on the relays. */
    settle() {
      clearInterval(poll);
      const l = lib;
      if (l) parking = setTimeout(() => { parking = null; if (!stopped) l.setRelayConnectivity('offline'); }, 5000);
    },
  };
}
