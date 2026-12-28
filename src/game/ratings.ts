import { packJson, unpackJson } from './protocol.ts';

/**
 * Star ratings of the tracks. There is no server to add them up, so every browser keeps a copy of everybody's and passes on what
 * it knows whenever people meet in a room: ratings travel from match to match, also those of people who are not there.
 * One sheet per person. `n` counts the changes its owner has made, so of two copies the one with the higher n is newer.
 */
export interface Sheet { id: string; n: number; stars: Record<string, number> }
export interface Mark { mean: number; count: number }
/** What people tell each other: the sheets they have (id -> n), or sheets that the other lacks. */
export interface RatingNews { have: Record<string, number> | null; sheets: Sheet[] }

export const STARS = 5;
const MAX_SHEETS = 300, MAX_TRACKS = 400, MAX_BYTES = 60000, BATCH = 30000;
const ID = /^[a-z0-9]{12}$/, TRACK = /^[a-z0-9_-]{1,40}$/i, NONE: Mark = { mean: 0, count: 0 };
const whole = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

function cleanSheet(v: unknown): Sheet | null {
  if (!isObject(v) || typeof v.id !== 'string' || !ID.test(v.id) || !whole(v.n, 1, 1e6) || !isObject(v.stars)) return null;
  const stars: Record<string, number> = Object.create(null); let count = 0;
  // tracks unknown here are kept: a newer version of the game may have more of them
  for (const [track, s] of Object.entries(v.stars)) if (TRACK.test(track) && whole(s, 1, STARS) && count++ < MAX_TRACKS) stars[track] = s;
  return count ? { id: v.id, n: v.n, stars } : null;
}
const newId = () => { let t = ''; for (const b of crypto.getRandomValues(new Uint8Array(12))) t += (b % 36).toString(36); return t; };

/** Where the ratings are kept between visits. */
export interface RatingStore { load(): unknown; save(v: unknown): void }

export class Ratings {
  private me = newId(); private sheets = new Map<string, Sheet>(); private marks = new Map<string, Mark>(); private readonly store: RatingStore | null;
  constructor(store: RatingStore | null = null) { this.store = store; this.read(); }

  /** Also before every change: another tab of the game may have saved something meanwhile. */
  private read() {
    const v = this.store?.load(); if (!isObject(v)) return;
    if (typeof v.me === 'string' && ID.test(v.me)) this.me = v.me;
    if (Array.isArray(v.sheets)) for (const x of v.sheets) { const s = cleanSheet(x); if (s) this.take(s); }
  }
  private save() { this.store?.save({ me: this.me, sheets: [...this.sheets.values()] }); }
  private take(s: Sheet): boolean {
    if ((this.sheets.get(s.id)?.n ?? 0) >= s.n) return false;
    this.sheets.delete(s.id); this.sheets.set(s.id, s); // the latest news last, so that the stalest sheet is the first to go
    if (this.sheets.size > MAX_SHEETS) for (const id of this.sheets.keys()) if (id !== this.me) { this.sheets.delete(id); break; }
    this.marks.clear(); return true;
  }

  /** My own stars for a track, 0 = not rated. */
  mine(track: string): number { return this.sheets.get(this.me)?.stars[track] ?? 0; }
  /** Returns my sheet to pass on, or null if nothing changed. */
  rate(track: string, stars: number): Sheet | null {
    if (!TRACK.test(track) || !whole(stars, 1, STARS)) return null; this.read(); if (this.mine(track) === stars) return null;
    const old = this.sheets.get(this.me), s: Sheet = { id: this.me, n: (old?.n ?? 0) + 1, stars: Object.assign(Object.create(null), old?.stars, { [track]: stars }) };
    this.take(s); this.save(); return s;
  }
  /** What everybody known here thinks of a track. */
  of(track: string): Mark {
    if (!this.marks.size) {
      const sum = new Map<string, Mark>(); for (const s of this.sheets.values()) for (const t in s.stars) { const m = sum.get(t) ?? { mean: 0, count: 0 }; m.mean += s.stars[t]; m.count++; sum.set(t, m); }
      for (const m of sum.values()) m.mean /= m.count; this.marks = sum;
    }
    return this.marks.get(track) ?? NONE;
  }
  /** For sorting: pulled towards the middle while few have voted, so that a single five does not beat a dozen fours and fives. 0 = not rated. */
  rank(track: string): number { const { mean, count } = this.of(track); return count ? (mean * count + 3 * 2) / (count + 2) : 0; }

  /** Takes over what is newer and returns just that. My own sheet only ever changes here. */
  merge(sheets: readonly Sheet[]): Sheet[] { if (!sheets.length) return []; this.read(); const fresh = sheets.filter((s) => s.id !== this.me && this.take(s)); if (fresh.length) this.save(); return fresh; }
  have(): Record<string, number> { return Object.fromEntries([...this.sheets.values()].map((s) => [s.id, s.n])); }
  /** The sheets that somebody with these is missing. */
  missing(have: Record<string, number>): Sheet[] { return [...this.sheets.values()].filter((s) => !(have[s.id] >= s.n)); }
}

/** As many messages as it takes, each small enough to send. */
export function packRatings(type: number, sheets: readonly Sheet[], have: Record<string, number> | null = null): Uint8Array[] {
  const out: Uint8Array[] = have ? [packJson(type, { have })] : []; let batch: Sheet[] = [], size = 0;
  const flush = () => { if (batch.length) out.push(packJson(type, { sheets: batch })); batch = []; size = 0; };
  for (const s of sheets) { const n = JSON.stringify(s).length; if (size + n > BATCH) flush(); batch.push(s); size += n; }
  flush(); return out;
}
export function unpackRatings(d: Uint8Array): RatingNews | null {
  const v = unpackJson(d, MAX_BYTES); if (!v) return null; let have: RatingNews['have'] = null;
  if (isObject(v.have)) { have = Object.create(null) as Record<string, number>; for (const [id, n] of Object.entries(v.have).slice(0, MAX_SHEETS)) if (ID.test(id) && whole(n, 1, 1e6)) have[id] = n; }
  return { have, sheets: (Array.isArray(v.sheets) ? v.sheets.slice(0, MAX_SHEETS) : []).map(cleanSheet).filter((s) => s !== null) };
}
