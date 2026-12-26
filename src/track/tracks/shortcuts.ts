import type { Track } from '../../types.ts';

/** A stretch of open edge that is worth leaving: arc length s0..s1 on `ribbon`, side -1 left, 1 right. For testing and tuning only: shortcuts are a secret for players to find, so nothing in the game may mark them. */
export interface Shortcut { ribbon: string; side: -1 | 1; s0: number; s1: number }

/** Attach a track's shortcuts. Stretches are measured, not guessed: most marbles that go over there land and gain 100 m or more. */
export function withShortcuts(track: Track, shortcuts: Shortcut[]): Track & { shortcuts: Shortcut[] } {
  for (const s of shortcuts) if (!track.ribbons.some((r) => r.name === s.ribbon && s.s0 < s.s1 && s.s1 <= r.S[r.n - 1] + 1)) throw new Error(`${track.id}: no such stretch ${s.ribbon} ${s.s0}-${s.s1}`);
  return Object.assign(track, { shortcuts });
}
export const shortcutsOf = (t: Track): Shortcut[] => (t as Track & { shortcuts?: Shortcut[] }).shortcuts ?? [];
