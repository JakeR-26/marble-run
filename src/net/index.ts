import type { Transport } from '../types.ts';
import { joinRoom } from './client.ts';
import { applyQuery } from './config.ts';
import { openRoom } from './host.ts';

export { createLoopback } from './loopback.ts';
export type { LoopbackHost, LoopbackOptions } from './loopback.ts';
export { CODE_LENGTH, normalizeCode } from './codes.ts';
export { ICE_SERVERS, netConfig } from './config.ts';
export { MSG } from './messages.ts';

/** `kick` is not in the shared contract; the host transport has it so a removed player also gives up their seat. */
export interface HostSide extends Transport { kick(peer: string): void; /** the secret with which openRoom gets the same code back after a refresh */ readonly key: string }

let queryRead = false;
const readQuery = (): void => { if (!queryRead && typeof location !== 'undefined') { queryRead = true; applyQuery(location.search); } };

/** Open a room, or with `old` the one this player ran before. Rejects with an Error whose message can be shown to the player. */
export function createTransportHost(old?: { code: string; key: string }): Promise<HostSide> { readQuery(); return openRoom(old); }
/** Join a room. `patience`: for how many ms to keep looking for a room that is not there (yet). Rejects with an Error whose message can be shown to the player. */
export function createTransportClient(code: string, patience = 0): Promise<Transport> { readQuery(); return joinRoom(code, patience); }
