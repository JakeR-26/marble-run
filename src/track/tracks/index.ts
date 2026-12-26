import type { Track } from '../../types.ts';
import { FACTORIES } from './registry.ts';
/** Tracks are built the first time they are asked for. Names, sizes and maps for menus come from catalog.ts, which needs no building. */
export const TRACK_FACTORIES: Record<string, () => Track> = { ...FACTORIES };
const cache = new Map<string, Track>();
export function getTrack(id: string): Track { let t = cache.get(id); if (!t) { const f = Object.hasOwn(TRACK_FACTORIES, id) ? TRACK_FACTORIES[id] : undefined; if (!f) throw new Error('unknown track ' + id); if (cache.size > 7) cache.delete(cache.keys().next().value!); cache.set(id, (t = f())); } return t; }
export const trackIds = () => Object.keys(TRACK_FACTORIES);
