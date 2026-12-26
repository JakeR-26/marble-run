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
export interface HostSide extends Transport { kick(peer: string): void }

let queryRead = false;
const readQuery = (): void => { if (!queryRead && typeof location !== 'undefined') { queryRead = true; applyQuery(location.search); } };

/** Open a room. Rejects with an Error whose message can be shown to the player. */
export function createTransportHost(): Promise<HostSide> { readQuery(); return openRoom(); }
/** Join a room. Rejects with an Error whose message can be shown to the player. */
export function createTransportClient(code: string): Promise<Transport> { readQuery(); return joinRoom(code); }
