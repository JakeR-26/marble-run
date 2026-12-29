/**
 * Wire format of both data channels: [payload bytes..., kind]. The kind sits at the END so that the payload handed to the
 * game starts at byte 0 of its ArrayBuffer (safe for DataView and aligned typed arrays) without copying.
 */
export const PROTOCOL = 1;
export const K_DATA = 0, K_PING = 1, K_PONG = 2, K_HELLO = 3, K_WELCOME = 4, K_BYE = 5, K_HIDDEN = 6;
const K_MAX = K_HIDDEN;

/** Biggest payloads accepted in either direction. 64 KB is the size every browser agrees on. */
export const MAX_RELIABLE = 60_000;
export const MAX_UNRELIABLE = 16_000;

/** Why a connection ended, as sent in K_BYE. Peers only ever send the number, never text to display. */
export const BYE_LEFT = 0, BYE_FULL = 1, BYE_KICKED = 2, BYE_VERSION = 3, BYE_AWAY = 4; // away: the host's page closed or is being refreshed

export const TOKEN_LEN = 16;

const scratch = new Uint8Array(MAX_RELIABLE + 1);
/** Returns a view of a shared buffer: valid until the next call. null if the payload is too big. */
export function encode(kind: number, payload: Uint8Array | null, max: number = MAX_RELIABLE): Uint8Array<ArrayBuffer> | null {
  const n = payload ? payload.length : 0;
  if (n > max) return null;
  if (payload) scratch.set(payload);
  scratch[n] = kind;
  return scratch.subarray(0, n + 1);
}

/** The kind of a received message, or -1 for anything malformed or oversized. */
export function kindOf(data: unknown, max: number): number {
  if (!(data instanceof ArrayBuffer)) return -1;
  const n = data.byteLength;
  if (n < 1 || n > max + 1) return -1;
  const k = new Uint8Array(data, n - 1, 1)[0]!;
  return k <= K_MAX ? k : -1;
}
export const payloadOf = (data: ArrayBuffer): Uint8Array<ArrayBuffer> => new Uint8Array(data, 0, data.byteLength - 1);

const stamp = new Uint8Array(4), stampView = new DataView(stamp.buffer);
export function encodeStamp(now: number): Uint8Array { stampView.setUint32(0, Math.floor(now) >>> 0); return stamp; }
/** Milliseconds since the echoed stamp, or -1 if it is nonsense. */
export function sinceStamp(payload: Uint8Array, now: number): number {
  if (payload.length !== 4) return -1;
  const t = ((payload[0]! << 24) | (payload[1]! << 16) | (payload[2]! << 8) | payload[3]!) >>> 0;
  const d = ((Math.floor(now) >>> 0) - t) >>> 0;
  return d <= 60_000 ? d : -1;
}
export const smoothRtt = (old: number, sample: number): number => (old < 0 ? sample : old + (sample - old) * 0.2);
