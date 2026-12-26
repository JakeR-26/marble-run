/** Everything about how players find and reach each other. Mutable on purpose: tests and self-hosters override it. */

/**
 * ICE servers: how two browsers find a path to each other.
 * STUN only tells a browser its public address, and is enough for most home connections. Some pairs (strict office,
 * campus or mobile networks) also need a TURN server, which relays the traffic. The PeerJS TURN below is the free shared
 * one PeerJS ships by default: best effort, no guarantees.
 *
 * TO ADD YOUR OWN TURN (coturn, Cloudflare, Metered...), append an entry:
 *   { urls: ['turn:turn.example.com:3478', 'turns:turn.example.com:443?transport=tcp'], username: 'u', credential: 'p' }
 * The `turns:...:443?transport=tcp` form is the one that gets through strict firewalls. These credentials are visible to
 * anyone who opens the page, so use a quota or short-lived ones. Keep the list short: every server slows down joining.
 */
export const ICE_SERVERS: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
];

export interface NetConfig {
  /** false = do not use PeerJS. Empty = the public PeerJS cloud. */
  peerjs: false | { host?: string; port?: number; path?: string; secure?: boolean };
  /** false = no fallback. null = Trystero's default public Nostr relays. */
  nostr: false | string[] | null;
  ice: RTCIceServer[];
  /** how long a client tries PeerJS alone before also trying the fallback */
  fallbackAfterMs: number;
}

export const netConfig: NetConfig = { peerjs: {}, nostr: null, ice: ICE_SERVERS, fallbackAfterMs: 6000 };

/** `?signal=host:port` or `?signal=off`, `?relay=ws://host:port[,...]` or `?relay=off`. For testing and self-hosting. */
export function applyQuery(search: string, cfg: NetConfig = netConfig): void {
  const q = new URLSearchParams(search);
  const signal = q.get('signal'), relay = q.get('relay');
  if (signal === 'off') cfg.peerjs = false;
  else if (signal) {
    const m = /^([\w.-]+)(?::(\d{1,5}))?$/.exec(signal);
    if (m) {
      const local = m[1] === 'localhost' || m[1] === '127.0.0.1';
      cfg.peerjs = { host: m[1], port: m[2] ? +m[2] : local ? 9000 : 443, path: '/', secure: !local };
    }
  }
  if (relay === 'off') cfg.nostr = false;
  else if (relay) {
    const urls = relay.split(',').filter((u) => /^wss?:\/\/[\w.-]+(:\d+)?(\/.*)?$/.test(u));
    if (urls.length) cfg.nostr = urls;
  }
}

/** Shared by every copy of the game; changing it separates versions that must not meet. */
export const APP_PREFIX = 'marble-run-party-game-v1-';
export const peerIdFor = (code: string): string => APP_PREFIX + code;
