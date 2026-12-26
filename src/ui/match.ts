import type { ThemeId } from '../types.ts';
import { CATALOG } from '../track/tracks/catalog.ts';
import type { LengthClass, TrackCard } from '../track/tracks/catalog.ts';

export const WORLDS: { id: ThemeId; label: string }[] = [{ id: 'toybox', label: 'Toybox' }, { id: 'candy', label: 'Candy' }, { id: 'volcano', label: 'Volcano' }, { id: 'sky', label: 'Sky' }, { id: 'neon', label: 'Neon' }, { id: 'snow', label: 'Snow' }, { id: 'beach', label: 'Beach' }, { id: 'castle', label: 'Castle' }, { id: 'space', label: 'Space' }, { id: 'jungle', label: 'Jungle' }];
export const SIZES: { id: LengthClass; label: string }[] = [{ id: 'short', label: 'Short' }, { id: 'medium', label: 'Medium' }, { id: 'long', label: 'Long' }, { id: 'epic', label: 'Epic' }];
export const card = (id: string | null | undefined): TrackCard | null => CATALOG.find((c) => c.id === id) ?? null;
export const cardName = (id: string | null | undefined) => card(id)?.name ?? 'Mystery track';
export const worldName = (t: ThemeId) => WORLDS.find((w) => w.id === t)?.label ?? '';
/** To the nearest ten seconds: it is a race, not a timetable. */
export function length(par: number) { const t = Math.round(par / 10) * 10, m = Math.floor(t / 60), s = t % 60; return (m ? m + ' min' : '') + (m && s ? ' ' : '') + (s ? s + (m ? '' : ' sec') : ''); }
export const meta = (c: TrackCard | null) => (c ? worldName(c.theme) + ', ' + length(c.par) : '');
/** Races plus the countdowns and breathers around them. */
export function total(ids: readonly string[]) { const s = ids.reduce((a, id) => a + (card(id)?.par ?? 90) + 25, 0); return 'About ' + Math.max(1, Math.round(s / 60)) + ' min'; }
