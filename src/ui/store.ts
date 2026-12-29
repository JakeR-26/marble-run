import type { MarbleLook } from '../types.ts';
import { Ratings } from '../game/ratings.ts';
import { Controls } from './controls.ts';
import type { Settings } from './types.ts';
import { FINISHES, HATS, PATTERNS, TRAILS, randomLook, sanitizeLook } from '../render/skins.ts';
import type { Item } from '../render/skins.ts';

const get = (k: string): any => { try { return JSON.parse(localStorage.getItem('marble-run/' + k) ?? 'null'); } catch { return null; } };
const put = (k: string, v: unknown) => { try { localStorage.setItem('marble-run/' + k, JSON.stringify(v)); } catch { /* private window: fine, just forgets */ } };

// first and last halves of a default name, so that two newcomers rarely share one; any pair fits in 16 characters
const FIRST = ['Wobbly', 'Dizzy', 'Turbo', 'Sir', 'Captain', 'Slippy', 'Mighty', 'Sneaky', 'Speedy', 'Clumsy', 'Lucky', 'Bouncy', 'Grumpy', 'Tiny', 'Rowdy', 'Wonky', 'Cheeky', 'Doctor', 'Big', 'Rusty'];
const LAST = ['Pebble', 'Marble', 'Bonk', 'Noodle', 'Pickle', 'Biscuit', 'Waffle', 'Bumper', 'Gumball', 'Button', 'Conker', 'Turnip', 'Dumpling', 'Crumpet', 'Roller', 'Nugget', 'Yoyo', 'Sprocket', 'Meatball', 'Pinball'];
const pick = (l: string[]) => l[Math.floor(Math.random() * l.length)];
export const cleanName = (s: unknown) => (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

export function loadProfile(): { name: string; look: MarbleLook } {
  const p = get('profile'), name = cleanName(p?.name) || pick(FIRST) + ' ' + pick(LAST), look = p?.look ? sanitizeLook(p.look) : { ...randomLook(undefined, (e) => !e.cost), size: 'medium' as const };
  const out = { name, look }; put('profile', out); return out;
}
export const saveProfile = (p: { name: string; look: MarbleLook }) => put('profile', p);
export function loadSettings(): Settings {
  const s = get('settings') ?? {}, v = Number(s.volume);
  return { volume: s.volume !== undefined && v >= 0 && v <= 1 ? v : 0.7, music: s.music !== false, quality: ['low', 'medium', 'high'].includes(s.quality) ? s.quality : 'auto', showFps: s.showFps === true };
}
export const saveSettings = (s: Settings) => put('settings', s);

export const openControls = () => new Controls({ load: () => get('controls'), save: (v) => put('controls', v) });
export const openRatings = () => new Ratings({ load: () => get('ratings'), save: (v) => put('ratings', v) });

/** ---- Points to spend, and what they have bought. Kept in this browser like the rest; nothing is enforced online, it is only for fun. ---- */
const KEYS = new Map<Item<string>, string>(); for (const [kind, list] of [['pattern', PATTERNS], ['finish', FINISHES], ['trail', TRAILS], ['hat', HATS]] as const) for (const e of list) KEYS.set(e, kind + ':' + e.id);
export interface Wallet {
  readonly points: number; has(e: Item<string>): boolean; /** False if it costs too much. */ buy(e: Item<string>): boolean;
  /** Adds the points of a race once, however often it is told about the same one. */ bank(race: string, n: number): void;
}
export function openWallet(): Wallet {
  // read afresh every time: another tab of the game may have changed it
  const load = () => { const v = get('wallet'), n = Math.floor(Number(v?.points)); return { points: n > 0 && n < 1e7 ? n : 0, owned: (Array.isArray(v?.owned) ? v.owned.filter((x: unknown) => typeof x === 'string') : []) as string[], races: (Array.isArray(v?.races) ? v.races.slice(-5) : []) as string[] }; };
  let w = load(); const sync = () => { if (get('wallet')) w = load(); }; // private window without storage: keep what this visit earned
  return {
    get points() { return w.points; }, has: (e) => !e.cost || w.owned.includes(KEYS.get(e)!),
    buy(e) { sync(); const k = KEYS.get(e)!; if (w.owned.includes(k)) return true; if (!e.cost || w.points < e.cost) return false; w = { ...w, points: w.points - e.cost, owned: [...w.owned, k] }; put('wallet', w); return true; },
    bank(race, n) { sync(); if (n <= 0 || w.races.includes(race)) return; w = { ...w, points: w.points + n, races: [...w.races, race].slice(-5) }; put('wallet', w); },
  };
}
