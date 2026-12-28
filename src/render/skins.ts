import type { ExtraPatternId, FinishId, HatId, MarbleLook, PatternId, SizeId, Skin, TrailId } from '../types.ts';
import { BOLT, CELLS, CRACKS, DOTS, GRIN, PARTY, Pen, ROSES, SPRINKLES, STARS, at, cell, clamp, edge, fbm, heart, lattice, near, noise, poly, smooth, snap, starDist } from './paintkit.ts';
import { MORE } from './patterns.ts';

/** cost: race points to unlock it; without one it is free from the start. */
export interface Item<T extends string> { id: T; label: string; cost?: number }
/** Free ones first, then by price. */
const byCost = <T extends Item<string>>(l: T[]): readonly T[] => l.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0));
export const PATTERNS = byCost<Item<PatternId> & { /** the colours it is made for; it still takes any others */ paint?: readonly [string, string, string] }>([
  { id: 'solid', label: 'Solid' }, { id: 'swirl', label: 'Swirl' }, { id: 'catseye', label: "Cat's eye" }, { id: 'stripes', label: 'Stripes' },
  { id: 'dots', label: 'Dots' }, { id: 'galaxy', label: 'Galaxy' }, { id: 'checker', label: 'Checker' }, { id: 'marbled', label: 'Marbled' },
  { id: 'beachball', label: 'Beach ball' }, { id: 'smiley', label: 'Smiley' }, { id: 'star', label: 'Star' }, { id: 'eightball', label: '8-ball' },
  { id: 'target', label: 'Target', cost: 15, paint: ['#ffffff', '#e8352c', '#ffcb2e'] }, { id: 'hearts', label: 'Hearts', cost: 15 }, { id: 'bolt', label: 'Lightning', cost: 15, paint: ['#22427c', '#ffcb2e', '#ffffff'] }, { id: 'peppermint', label: 'Peppermint', cost: 15, paint: ['#ffffff', '#e2303a', '#b81f2c'] },
  { id: 'zebra', label: 'Zebra', cost: 30, paint: ['#fbf7ee', '#1c1d22', '#1c1d22'] }, { id: 'camo', label: 'Camo', cost: 30, paint: ['#7c8a4a', '#3f4f2c', '#c3b27a'] }, { id: 'tennis', label: 'Tennis ball', cost: 30, paint: ['#cfe635', '#ffffff', '#ffffff'] }, { id: 'basketball', label: 'Basketball', cost: 30, paint: ['#e87722', '#26180f', '#26180f'] },
  { id: 'football', label: 'Football', cost: 30, paint: ['#ffffff', '#1c1d22', '#9aa4b5'] }, { id: 'web', label: 'Spider web', cost: 50, paint: ['#1b1b2a', '#e9eef8', '#e2303a'] }, { id: 'leopard', label: 'Leopard', cost: 50, paint: ['#f0b455', '#2c1a10', '#b9702a'] }, { id: 'honeycomb', label: 'Honeycomb', cost: 50, paint: ['#ffb51f', '#8a4a0c', '#ffe08a'] },
  { id: 'watermelon', label: 'Watermelon', cost: 50, paint: ['#4fae4a', '#1d6b34', '#f04a55'] }, { id: 'donut', label: 'Doughnut', cost: 50, paint: ['#d9964f', '#ff7fb6', '#ffffff'] }, { id: 'cat', label: 'Cat', cost: 80, paint: ['#f39a3c', '#b85a18', '#9be04a'] }, { id: 'pumpkin', label: 'Pumpkin', cost: 80, paint: ['#f07818', '#ffd84a', '#5a2408'] },
  { id: 'skull', label: 'Skull', cost: 80, paint: ['#2a1f3d', '#f6f0df', '#1a1326'] }, { id: 'eyeball', label: 'Eyeball', cost: 80, paint: ['#fbf6f0', '#2f9be0', '#e0484a'] }, { id: 'jupiter', label: 'Gas giant', cost: 120, paint: ['#e3b98a', '#b5683c', '#fbeed8'] }, { id: 'planet', label: 'Planet', cost: 120, paint: ['#1a63c4', '#3f9d4a', '#ffffff'] },
  { id: 'lava', label: 'Lava', cost: 150, paint: ['#2a1a1c', '#ff5a14', '#ffe25a'] }, { id: 'disco', label: 'Mirror ball', cost: 150, paint: ['#cfd8ea', '#ff7fc8', '#6fd6ff'] },
  { id: 'spiral', label: 'Spiral' }, { id: 'halves', label: 'Half and half' }, { id: 'tartan', label: 'Tartan' },
  { id: 'terrazzo', label: 'Terrazzo' }, { id: 'waves', label: 'Waves' }, { id: 'argyle', label: 'Argyle', cost: 15 },
  { id: 'clover', label: 'Lucky clover', cost: 15, paint: ['#eef6dc', '#35a04c', '#1b6a33'] }, { id: 'crescent', label: 'Night sky', cost: 15, paint: ['#22306e', '#ffe08a', '#ffffff'] }, { id: 'paws', label: 'Paw prints', cost: 15 },
  { id: 'notes', label: 'Music notes', cost: 15 }, { id: 'bricks', label: 'Bricks', cost: 15, paint: ['#b8482f', '#e6d9c4', '#8d3424'] }, { id: 'ladybird', label: 'Ladybird', cost: 30, paint: ['#e3262b', '#1b1a20', '#ffffff'] },
  { id: 'bee', label: 'Bumblebee', cost: 30, paint: ['#ffc928', '#2a2023', '#e4f4ff'] }, { id: 'baseball', label: 'Baseball', cost: 30, paint: ['#fbf7ee', '#d3242c', '#d9cdb8'] }, { id: 'bowling', label: 'Bowling ball', cost: 30, paint: ['#2a2f8f', '#7f3fd0', '#6fd6ff'] },
  { id: 'volleyball', label: 'Volleyball', cost: 30, paint: ['#ffd23f', '#ffffff', '#2a6fd6'] }, { id: 'cookie', label: 'Choc chip cookie', cost: 30, paint: ['#d99a56', '#4a2513', '#f0c184'] }, { id: 'strawberry', label: 'Strawberry', cost: 30, paint: ['#e62a3c', '#3fa344', '#ffdf7a'] },
  { id: 'citrus', label: 'Orange slice', cost: 30, paint: ['#ff8c1a', '#ffa62b', '#fff0cf'] }, { id: 'tiger', label: 'Tiger', cost: 50, paint: ['#f58a1f', '#1f1714', '#fff1dc'] }, { id: 'giraffe', label: 'Giraffe', cost: 50, paint: ['#fbe3ae', '#b8682a', '#8a4517'] },
  { id: 'cow', label: 'Cow', cost: 50, paint: ['#ffffff', '#23212a', '#ffb0b8'] }, { id: 'scales', label: 'Fish scales', cost: 50, paint: ['#5fe0cf', '#1f6fc4', '#d9fff4'] }, { id: 'peacock', label: 'Peacock', cost: 50, paint: ['#1f9a6a', '#1fa6d8', '#e8b83a'] },
  { id: 'kiwi', label: 'Kiwi', cost: 50, paint: ['#8a6238', '#8fcf3a', '#f6f5cf'] }, { id: 'sushi', label: 'Sushi roll', cost: 50, paint: ['#1d3327', '#ff8258', '#8ccf5a'] }, { id: 'pizza', label: 'Pizza', cost: 50, paint: ['#ffd566', '#d23a2a', '#3c8f3c'] },
  { id: 'panda', label: 'Panda', cost: 80, paint: ['#ffffff', '#24222b', '#ff9eb0'] }, { id: 'fox', label: 'Fox', cost: 80, paint: ['#f0722a', '#3a2320', '#fff4e6'] }, { id: 'frog', label: 'Frog', cost: 80, paint: ['#5fc244', '#e4f5b8', '#ff9a9a'] },
  { id: 'pig', label: 'Pig', cost: 80, paint: ['#ffb3c4', '#ff8aa6', '#a83e5c'] }, { id: 'robot', label: 'Robot', cost: 80, paint: ['#b9c4d4', '#232a3c', '#3fe6ff'] }, { id: 'alien', label: 'Alien', cost: 80, paint: ['#8fe05a', '#14141f', '#6a5fc8'] },
  { id: 'ninja', label: 'Ninja', cost: 80, paint: ['#2b2d3c', '#d8292f', '#f2c49a'] }, { id: 'craters', label: 'Moon', cost: 120, paint: ['#c9c8cf', '#85858f', '#f6f4ee'] }, { id: 'circuit', label: 'Circuit board', cost: 120, paint: ['#0f6b42', '#e2c14a', '#ffe9a0'] },
  { id: 'stained', label: 'Stained glass', cost: 120, paint: ['#d8342f', '#2a6fd6', '#ffc52e'] }, { id: 'aurora', label: 'Northern lights', cost: 120, paint: ['#101a3f', '#48f0a0', '#a45cf0'] }, { id: 'coderain', label: 'Code rain', cost: 150, paint: ['#04120a', '#25d366', '#d8ffe4'] },
  { id: 'supernova', label: 'Supernova', cost: 150, paint: ['#190f3a', '#ff4f8f', '#ffd98a'] },
]);
export const FINISHES = byCost<Item<FinishId>>([
  { id: 'glossy', label: 'Glossy' }, { id: 'matte', label: 'Matte' }, { id: 'metal', label: 'Metal' }, { id: 'glass', label: 'Glass' },
  { id: 'frosted', label: 'Frosted', cost: 30 }, { id: 'glitter', label: 'Glitter', cost: 50 }, { id: 'pearl', label: 'Pearl', cost: 50 }, { id: 'crackle', label: 'Crackle', cost: 80 },
  { id: 'chrome', label: 'Chrome', cost: 120 }, { id: 'holo', label: 'Holographic', cost: 150 }, { id: 'gold', label: 'Solid gold', cost: 200 },
  { id: 'satin', label: 'Satin' }, { id: 'stone', label: 'Stone', cost: 30 }, { id: 'sepia', label: 'Old photo', cost: 30 },
  { id: 'wood', label: 'Wood', cost: 50 }, { id: 'brushed', label: 'Brushed steel', cost: 50 }, { id: 'negative', label: 'Negative', cost: 50 },
  { id: 'neon', label: 'Neon', cost: 80 }, { id: 'ice', label: 'Ice', cost: 80 }, { id: 'pixel', label: 'Pixels', cost: 80 },
  { id: 'copper', label: 'Copper', cost: 120 }, { id: 'oil', label: 'Oil slick', cost: 120 }, { id: 'diamond', label: 'Diamond', cost: 200 },
]);
export const TRAILS = byCost<Item<TrailId>>([
  { id: 'none', label: 'None' }, { id: 'ribbon', label: 'Ribbon' }, { id: 'sparkle', label: 'Sparkle' }, { id: 'smoke', label: 'Smoke' }, { id: 'rainbow', label: 'Rainbow' },
  { id: 'bubbles', label: 'Bubbles', cost: 15 }, { id: 'twin', label: 'Twin lines', cost: 30 }, { id: 'confetti', label: 'Confetti', cost: 30 }, { id: 'snow', label: 'Snow', cost: 50 }, { id: 'slime', label: 'Slime', cost: 50 },
  { id: 'comet', label: 'Comet', cost: 80 }, { id: 'helix', label: 'Corkscrew', cost: 80 }, { id: 'fire', label: 'Fire', cost: 120 }, { id: 'coins', label: 'Loose change', cost: 120 }, { id: 'stardust', label: 'Stardust', cost: 150 },
  { id: 'dotted', label: 'Dotted line' }, { id: 'racing', label: 'Racing stripes' }, { id: 'leaves', label: 'Autumn leaves', cost: 15 },
  { id: 'petals', label: 'Blossom', cost: 15 }, { id: 'zigzag', label: 'Zigzag', cost: 30 }, { id: 'ink', label: 'Ink', cost: 30 },
  { id: 'embers', label: 'Embers', cost: 50 }, { id: 'fireflies', label: 'Fireflies', cost: 50 }, { id: 'popcorn', label: 'Popcorn', cost: 50 },
  { id: 'toxic', label: 'Toxic fumes', cost: 50 }, { id: 'echo', label: 'Afterimage', cost: 80 }, { id: 'sparks', label: 'Sparks', cost: 80 },
  { id: 'rings', label: 'Smoke rings', cost: 120 }, { id: 'aurora', label: 'Aurora', cost: 120 }, { id: 'dna', label: 'Double helix', cost: 150 },
  { id: 'fireworks', label: 'Fireworks', cost: 200 },
]);
export const HATS = byCost<Item<HatId>>([
  { id: 'none', label: 'None' }, { id: 'party', label: 'Party hat' }, { id: 'crown', label: 'Crown' }, { id: 'propeller', label: 'Propeller cap' }, { id: 'cone', label: 'Traffic cone' },
  { id: 'halo', label: 'Halo' }, { id: 'horns', label: 'Horns' }, { id: 'tophat', label: 'Top hat' }, { id: 'duck', label: 'Rubber duck' },
  { id: 'bow', label: 'Bow', cost: 15 }, { id: 'beanie', label: 'Beanie', cost: 15 }, { id: 'egg', label: 'Fried egg', cost: 15 }, { id: 'flower', label: 'Daisy', cost: 15 },
  { id: 'catears', label: 'Cat ears', cost: 30 }, { id: 'bunny', label: 'Bunny ears', cost: 30 }, { id: 'chef', label: 'Chef hat', cost: 30 }, { id: 'boppers', label: 'Boppers', cost: 30 },
  { id: 'cowboy', label: 'Cowboy hat', cost: 50 }, { id: 'gradcap', label: 'Graduate', cost: 50 }, { id: 'mushroom', label: 'Toadstool', cost: 50 }, { id: 'headphones', label: 'Headphones', cost: 50 },
  { id: 'santa', label: 'Santa hat', cost: 50 }, { id: 'sombrero', label: 'Sombrero', cost: 50 }, { id: 'fin', label: 'Shark fin', cost: 80 }, { id: 'cactus', label: 'Cactus', cost: 80 },
  { id: 'mohawk', label: 'Mohawk', cost: 80 }, { id: 'pirate', label: 'Pirate hat', cost: 80 }, { id: 'viking', label: 'Viking helmet', cost: 80 }, { id: 'cake', label: 'Birthday cake', cost: 120 },
  { id: 'antlers', label: 'Antlers', cost: 120 }, { id: 'unicorn', label: 'Unicorn', cost: 120 }, { id: 'wizard', label: 'Wizard hat', cost: 150 }, { id: 'ufo', label: 'Flying saucer', cost: 200 },
  { id: 'cap', label: 'Baseball cap' }, { id: 'sweatband', label: 'Sweatband' }, { id: 'bucket', label: 'Bucket hat' },
  { id: 'fez', label: 'Fez', cost: 15 }, { id: 'sprout', label: 'Sprout', cost: 15 }, { id: 'cherry', label: 'Cherries', cost: 15 },
  { id: 'paperhat', label: 'Paper hat', cost: 15 }, { id: 'beret', label: 'Beret', cost: 15 }, { id: 'hardhat', label: 'Hard hat', cost: 30 },
  { id: 'bowler', label: 'Bowler hat', cost: 30 }, { id: 'bulb', label: 'Bright idea', cost: 30 }, { id: 'goggles', label: 'Ski goggles', cost: 30 },
  { id: 'bearears', label: 'Bear ears', cost: 30 }, { id: 'boater', label: 'Straw boater', cost: 30 }, { id: 'icecream', label: 'Dropped ice cream', cost: 50 },
  { id: 'burger', label: 'Burger', cost: 50 }, { id: 'pineapple', label: 'Pineapple', cost: 50 }, { id: 'cheese', label: 'Cheese', cost: 50 },
  { id: 'froggy', label: 'Frog', cost: 50 }, { id: 'crab', label: 'Crab', cost: 50 }, { id: 'knight', label: "Knight's helmet", cost: 80 },
  { id: 'samurai', label: 'Samurai helmet', cost: 80 }, { id: 'jesterhat', label: 'Jester hat', cost: 80 }, { id: 'octopus', label: 'Octopus', cost: 80 },
  { id: 'snail', label: 'Snail', cost: 80 }, { id: 'penguin', label: 'Penguin', cost: 80 }, { id: 'rocket', label: 'Rocket', cost: 120 },
  { id: 'snowman', label: 'Snowman', cost: 120 }, { id: 'campfire', label: 'Campfire', cost: 120 }, { id: 'castle', label: 'Sandcastle', cost: 120 },
  { id: 'rainbow', label: 'Rainbow', cost: 150 }, { id: 'dragon', label: 'Baby dragon', cost: 200 },
]);

export const SIZES: readonly Item<SizeId>[] = [{ id: 'small', label: 'Small' }, { id: 'medium', label: 'Medium' }, { id: 'large', label: 'Large' }];

export const DEFAULT_LOOK: MarbleLook = { a: '#e8432e', b: '#ffd23f', c: '#fff6e0', pattern: 'swirl', finish: 'glossy', trail: 'ribbon', hat: 'none', size: 'medium' };

/** Curated [a, b, c] triples. a is the body colour, c mostly a light or dark accent. */
const PALETTES: readonly (readonly [string, string, string])[] = [
  ['#e8432e', '#ffd23f', '#fff6e0'], ['#1f7ae0', '#ffffff', '#ffb627'], ['#16a37b', '#f7f3d7', '#ff7a4d'], ['#ff8c1a', '#fff1cf', '#2b4c8c'],
  ['#ffcb2e', '#e0452f', '#26324a'], ['#ef5da0', '#fff0f5', '#3ec1c9'], ['#2bb7c4', '#ffe066', '#ffffff'], ['#7bc043', '#fdf6b2', '#2d5d34'],
  ['#c8322b', '#ffffff', '#1d2b45'], ['#22427c', '#f26b3a', '#ffe9c4'], ['#f7f1e3', '#e2574c', '#2f8f9d'], ['#8a4fc7', '#ffd166', '#f7f0ff'],
  ['#0f8b8d', '#ffd9a0', '#ec5b3b'], ['#ff6f59', '#254441', '#ffe5b4'], ['#5b3a29', '#ffb86b', '#fff3df'], ['#8fd3f4', '#ff7aa2', '#ffffff'],
  ['#24292f', '#ffb000', '#f4f4f0'], ['#b7d63f', '#e6457a', '#fffbe6'], ['#d9482b', '#31a9b8', '#f9e8c9'], ['#3f51b5', '#8bd450', '#fff7d6'],
];

const hexRe = /^#[0-9a-f]{6}$/i;
const hex = (v: unknown, d: string) => (typeof v === 'string' && hexRe.test(v) ? v.toLowerCase() : d);
const known = <T extends string>(list: readonly { id: T }[], v: unknown, d: T): T => { for (const e of list) if (e.id === v) return e.id; return d; };

/** Turns anything (network data, localStorage) into a valid look. Never throws; returns a fresh object with known keys only. */
export function sanitizeLook(v: any): MarbleLook {
  const d = DEFAULT_LOOK, o: Record<string, unknown> = v !== null && typeof v === 'object' ? v : {};
  return {
    a: hex(o.a, d.a), b: hex(o.b, d.b), c: hex(o.c, d.c), pattern: known(PATTERNS, o.pattern, d.pattern), finish: known(FINISHES, o.finish, d.finish),
    trail: known(TRAILS, o.trail, d.trail), hat: known(HATS, o.hat, d.hat), size: known(SIZES, o.size, d.size),
  };
}

/** Same seed, same look. Seeds that follow each other give a varied field: every other one goes bare-headed and no hat, pattern or palette comes back until the others have had a turn. may: which items it can use. */
export function randomLook(seed?: number, may: (e: Item<string>) => boolean = () => true): MarbleLook {
  const id = (seed ?? Math.random() * 4294967296) >>> 0; let s = Math.imul(id + 1, 0x9e3779b1) >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = <T>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
  const turn = <T>(l: readonly T[], step: number) => l[(id * step + Math.floor(id / l.length)) % l.length];
  let [a, b, c] = turn(PALETTES, 7); const pat = turn(PATTERNS.filter(may), 5), pattern = pat.id, hats = HATS.slice(1).filter(may); if (pat.paint) [a, b, c] = pat.paint;
  if (pattern === 'smiley') { a = pick(['#ffd12e', '#ffd12e', '#ff9f43', '#8fd3f4', '#a5dd5a', '#ff9ebb']); b = '#2b2320'; c = '#ff7a5c'; }
  if (pattern === 'eightball') { a = pick(['#1c1d22', '#1c1d22', '#1c1d22', '#a3202a', '#1c4a8f', '#16694a']); b = '#fbf7ea'; c = '#1c1d22'; }
  if (pattern === 'galaxy') { a = pick(['#141a3c', '#0f2a3a', '#2a1633']); b = pick(['#ff6fae', '#3fc7d6', '#ff8a4c']); c = pick(['#ffe9a8', '#8fd8ff']); }
  const glassy = pattern === 'swirl' || pattern === 'catseye' || pattern === 'marbled' || pattern === 'galaxy';
  const finish: FinishId = rnd() < 0.5 ? (glassy ? 'glass' : 'glossy') : pick(FINISHES.filter(may)).id;
  const trail = rnd() < 0.25 ? 'none' : pick(TRAILS.filter(may)).id, hat = id & 1 || !hats.length ? 'none' : hats[(id >>> 1) % hats.length].id;
  return { a, b, c, pattern, finish, trail, hat, size: SIZES[(id + (id >>> 2)) % 3].id };
}

const FINISH: Record<FinishId, { gloss: number; metal: number; glass: number }> = {
  glossy: { gloss: 0.8, metal: 0, glass: 0 }, matte: { gloss: 0.12, metal: 0, glass: 0 }, metal: { gloss: 0.9, metal: 1, glass: 0 }, glass: { gloss: 1, metal: 0, glass: 0.85 },
  frosted: { gloss: 0.2, metal: 0, glass: 0.6 }, glitter: { gloss: 0.9, metal: 0, glass: 0 }, pearl: { gloss: 0.95, metal: 0, glass: 0 }, crackle: { gloss: 1, metal: 0, glass: 0.6 },
  chrome: { gloss: 1, metal: 1, glass: 0 }, holo: { gloss: 1, metal: 0.55, glass: 0 }, gold: { gloss: 1, metal: 0.9, glass: 0 },
  satin: { gloss: 0.4, metal: 0, glass: 0 }, stone: { gloss: 0.1, metal: 0, glass: 0 }, sepia: { gloss: 0.3, metal: 0, glass: 0 }, wood: { gloss: 0.45, metal: 0, glass: 0 }, brushed: { gloss: 0.55, metal: 0.85, glass: 0 }, negative: { gloss: 0.8, metal: 0, glass: 0 },
  neon: { gloss: 0.3, metal: 0, glass: 0 }, ice: { gloss: 1, metal: 0, glass: 0.8 }, pixel: { gloss: 0.3, metal: 0, glass: 0 }, copper: { gloss: 0.9, metal: 0.9, glass: 0 }, oil: { gloss: 1, metal: 0.4, glass: 0 }, diamond: { gloss: 1, metal: 0, glass: 0.9 },
};

/** ---- painting ---- */
export const hexRgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Unit direction of every texel. Column u, row v: lon = (u - 0.5) * 2pi, lat = (0.5 - v) * pi, dir = (sin lon cos lat, sin lat, cos lon cos lat). So +z is the middle of the map, +y the top row. */
const dirCache = new Map<number, Float32Array>();
function directions(size: number) {
  let d = dirCache.get(size); if (d) return d;
  const w = size * 2; d = new Float32Array(w * size * 3); let o = 0;
  for (let j = 0; j < size; j++) {
    const lat = (0.5 - (j + 0.5) / size) * Math.PI, y = Math.sin(lat), c = Math.cos(lat);
    for (let i = 0; i < w; i++) { const lon = ((i + 0.5) / w - 0.5) * 2 * Math.PI; d[o++] = Math.sin(lon) * c; d[o++] = y; d[o++] = Math.cos(lon) * c; }
  }
  dirCache.set(size, d); return d;
}
/**
 * Paints the marble. Each texel is a function of its direction on the sphere, so there are no seams and shapes keep their form near the poles.
 * Faces and numbers are on both +z and -z, so one of them is usually in view. Rows go from +y (first) to -y.
 */
export function makeSkin(look: MarbleLook, size = 96): Skin {
  const L = sanitizeLook(look), D = directions(size), n = size * size * 2, px = new Uint8Array(n * 4), aa = (Math.PI / size) * 0.75;
  const A = hexRgb(L.a), B = hexRgb(L.b), C = hexRgb(L.c), pat = L.pattern;
  let r = 0, g = 0, b = 0;
  const set = (c: readonly number[]) => { r = c[0]; g = c[1]; b = c[2]; };
  const mix = (c: readonly number[], t: number) => { r += (c[0] - r) * t; g += (c[1] - g) * t; b += (c[2] - b) * t; };
  const light = (k: number) => { if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; } };
  /** coverage of a shape from its signed distance in radians */
  const cov = (d: number) => clamp(0.5 - d / (2 * aa));
  const deep = [A[0] * 0.35, A[1] * 0.35, A[2] * 0.42];
  const pen = new Pen(A, B, C, aa), more = MORE[pat as ExtraPatternId];
  for (let k = 0, o = 0; k < n; k++, o += 4) {
    let x = D[3 * k], y = D[3 * k + 1], z = D[3 * k + 2];
    if (L.finish === 'pixel') { snap(x, y, z, 11); [x, y, z] = at; }
    switch (pat) {
      case 'solid': set(A); light((fbm(x * 1.6 + 4, y * 1.6 + 4, z * 1.6 + 4) - 0.5) * 0.55); break; // pearly, so that you can see it roll
      case 'swirl': {
        const ax = 0.8 * x + 0.6 * y, ay = 0.8 * y - 0.6 * x, h = Math.sqrt(Math.max(1e-6, 1 - ay * ay)), warp = (noise(x * 1.7 + 3, y * 1.7 + 3, z * 1.7 + 3) - 0.5) * 1.3;
        const t = Math.atan2(z, ax) + ay * 2.6 + warp, w = (t / (2 * Math.PI)) * 3, f = w - Math.floor(w), e = h * ((2 * Math.PI) / 3);
        set(A); light((fbm(x * 2 + 9, y * 2 + 1, z * 2 + 4) - 0.55) * 0.5);
        const band = (m: number, half: number) => { let d = Math.abs(f - m); d = Math.min(d, 1 - d); return cov((d - half) * e); };
        mix(B, band(0.3, 0.17)); mix(C, band(0.3, 0.05)); mix(C, band(0.74, 0.045)); mix(B, band(0.86, 0.02)); break;
      }
      case 'catseye': {
        const ax = 0.94 * x + 0.34 * y, ay = 0.94 * y - 0.34 * x, h = Math.sqrt(Math.max(0, 1 - ay * ay)), t = Math.atan2(z, ax) + ay * 0.7, w = (t / (2 * Math.PI)) * 3 + 0.25, f = Math.abs(w - Math.floor(w) - 0.5) * ((2 * Math.PI) / 3);
        const half = 0.62 * Math.max(0, 1 - ay * ay * 1.12); // almond from pole to pole
        set(C); light(-0.1 + (noise(x * 3, y * 3, z * 3) - 0.5) * 0.12); mix(deep, 0.16 * smooth(half + 0.45, half, f) * h);
        const d = (f - half) * Math.max(0.25, h); mix(A, cov(d)); if (d < 0) { light(-0.35 * smooth(-0.22, 0, d)); mix(B, smooth(0.16, 0.04, f / Math.max(0.05, half) * 0.3) * 0.95 * smooth(0, -0.06, d)); } break;
      }
      case 'stripes': {
        const q = Math.asin(clamp((0.92 * y + 0.39 * x) * 0.5 + 0.5) * 2 - 1), e = Math.abs(q);
        set(A); mix(B, cov(Math.abs(e - 0.42) - 0.17)); mix(C, cov(e - 0.09)); mix(C, cov(Math.abs(e - 0.98) - 0.09)); mix(B, cov(1.3 - e)); break;
      }
      case 'dots': {
        set(A); for (let i = 0; i < 32; i++) { const p = DOTS[i], c = p[0] * x + p[1] * y + p[2] * z; if (c > 0.9) mix(i < 12 ? B : C, cov(Math.acos(Math.min(1, c)) - (i < 12 ? 0.29 : 0.15))); } break;
      }
      case 'galaxy': {
        const wx = noise(x * 2 + 5, y * 2, z * 2) - 0.5, wy = noise(x * 2, y * 2 + 5, z * 2) - 0.5, band = 0.8 * y + 0.5 * x + 0.33 * z + wx * 0.9, m = fbm(x * 2.2 + wx * 2 + 3, y * 2.2 + wy * 2 + 3, z * 2.2 + 3);
        set(A); light(0.05 + (m - 0.5) * 0.3); const arm = smooth(0.95, 0.05, Math.abs(band)); mix(B, arm * smooth(0.22, 0.62, m)); mix(C, arm * smooth(0.45, 0.72, m + 0.2 * wy) * 0.95); mix(deep, smooth(0.42, 0.25, m) * 0.6 * arm);
        for (let i = 0; i < 34; i++) { const p = STARS[i], c = p[0] * x + p[1] * y + p[2] * z; if (c > 0.99) light(clamp(1.25 - Math.acos(Math.min(1, c)) / Math.max(aa * 1.3, p[3]))); } break;
      }
      case 'checker': {
        // planes x,y,z = 0 and +-0.6 cut the ball in patches that alternate without any pole
        let s = 1, e = 9; for (let i = 0; i < 3; i++) { const v = i === 0 ? x : i === 1 ? y : z, m = Math.abs(v), c = Math.sqrt(Math.max(0.04, 1 - v * v)); if (v < 0) s = -s; if (m > 0.6) s = -s; e = Math.min(e, m / c, Math.abs(m - 0.6) / c); }
        const t = clamp(0.5 + e / (2 * aa)); set(s > 0 ? A : B); mix(s > 0 ? B : A, 1 - t); mix(C, cov(e - 0.03)); break;
      }
      case 'marbled': {
        const u = fbm(x * 1.5 + 2, y * 1.5 + 6, z * 1.5 + 1), v = fbm(x * 1.5 + 8, y * 1.5 + 1, z * 1.5 + 3), q = noise(x * 1.9 + u * 3.6, y * 1.9 + v * 3.6, z * 1.9 + 4) * 0.8 + noise(x * 3.7 + v * 4, y * 3.7 + u * 4, z * 3.7) * 0.2;
        set(A); mix(B, smooth(0.46, 0.56, q)); light((u - 0.5) * 0.5); const vein = Math.abs(q - 0.5); mix(C, smooth(0.035, 0.01, vein)); mix(C, smooth(0.02, 0.004, Math.abs(q - 0.64)) * 0.8); mix(deep, smooth(0.02, 0.004, Math.abs(q - 0.4)) * 0.45); break;
      }
      case 'beachball': {
        const ax = 0.9 * x - 0.44 * y, ay = 0.9 * y + 0.44 * x, h = Math.sqrt(Math.max(0, 1 - ay * ay)), w = (Math.atan2(z, ax) / (2 * Math.PI) + 0.5) * 8, i = Math.floor(w) & 7, f = w - Math.floor(w);
        const col = (j: number) => (j & 1 ? C : j & 2 ? B : A), e = Math.min(f, 1 - f) * (Math.PI / 4) * h; set(col(i)); mix(col((f < 0.5 ? i + 7 : i + 1) & 7), cov(e)); mix(B, cov(Math.acos(Math.min(1, Math.abs(ay))) - 0.24)); break;
      }
      case 'smiley': {
        set(A); if (Math.abs(z) < 0.3) break;
        const X = Math.abs(x), Y = y, u = Math.asin(X), v = Math.asin(Y);
        mix(C, cov(Math.hypot((u - 0.62) / 1.15, v + 0.13) - 0.13) * 0.75);
        const ex = (u - 0.27) / 0.105, ey = (v - 0.25) / 0.2; mix(B, cov((Math.hypot(ex, ey) - 1) * 0.12)); mix([255, 255, 255], cov(Math.hypot(u - 0.24, v - 0.34) - 0.035));
        // open grin: below a chord, inside a disc
        const m = Math.max(Math.hypot(u, v + 0.1) - 0.44, v + 0.17); mix(B, cov(m)); mix(C, cov(Math.max(m + 0.05, Math.hypot(u, v + 0.62) - 0.24))); break;
      }
      case 'star': {
        set(A); const e = Math.abs(z); mix(C, cov(Math.abs(Math.asin(e)) - 0.1)); if (e < 0.25) break;
        const u = Math.asin(x), v = Math.asin(y), d = starDist(u, v - 0.02, 0.82); mix(C, cov(d - 0.09)); mix(B, cov(d)); break;
      }
      case 'eightball': {
        set(A); if (Math.abs(z) < 0.5) break;
        const u = Math.asin(x), v = Math.asin(y), d = Math.hypot(u, v); mix(B, cov(d - 0.6));
        mix(C, cov(Math.min(Math.abs(Math.hypot(u, v - 0.165) - 0.135) - 0.052, Math.abs(Math.hypot(u * 0.95, v + 0.155) - 0.175) - 0.055))); break;
      }
      case 'target': { const e = Math.acos(Math.min(1, Math.abs(z))) / 0.2, i = Math.round(e); set(i & 1 ? B : A); const t = clamp(0.5 + ((e - i + 0.5) * 0.2) / (2 * aa)); mix(i & 1 ? A : B, 1 - Math.max(t, 0)); mix(C, cov(e * 0.2 - 0.12)); break; }
      case 'hearts': {
        set(A); for (let i = 0; i < 12; i++) { const p = DOTS[i], c = p[0] * x + p[1] * y + p[2] * z; if (c < 0.86) continue; const l = Math.hypot(p[0], p[2]), u = (p[2] * x - p[0] * z) / l, v = (y - p[1] * c) / l; mix(i & 1 ? B : C, cov(heart(u / 0.46, v / 0.46 + 0.55) * 0.46)); } break;
      }
      case 'bolt': { set(A); light((fbm(x * 2 + 4, y * 2 + 4, z * 2 + 4) - 0.5) * 0.4); if (Math.abs(z) < 0.3) break; const d = poly(BOLT, Math.asin(x), Math.asin(y)); mix(C, cov(d - 0.07)); mix(B, cov(d)); break; }
      case 'peppermint': {
        const an = Math.acos(Math.min(1, Math.abs(z))), t = (Math.atan2(y, x) * Math.sign(z) + an * 1.25) / (2 * Math.PI) * 8, f = Math.abs(t - Math.floor(t) - 0.5) * (Math.PI / 4) * Math.sin(an);
        set(A); mix(B, cov(f - (Math.PI / 16) * 1.25 * Math.sin(an))); mix(C, cov(Math.abs(f - 0.15 * Math.sin(an)) - 0.03 * Math.sin(an)) * 0.7); break;
      }
      case 'zebra': { const w = fbm(x * 1.5 + 4, y * 1.5 + 8, z * 1.5 + 2) - 0.5, s = Math.sin((0.35 * x + 0.8 * y + 0.5 * z + w * 1.5) * 10); set(A); mix(B, cov((s - 0.05) / 11)); break; }
      case 'camo': {
        const q = (o1: number) => noise(x * 2.1 + o1, y * 2.6 + o1, z * 2.1 + o1) * 0.72 + noise(x * 5 + o1, y * 6 + o1, z * 5 + o1) * 0.28;
        set(A); mix(C, smooth(0.55, 0.57, q(3))); mix(B, smooth(0.54, 0.56, q(11))); mix([B[0] * 0.45, B[1] * 0.45, B[2] * 0.45], smooth(0.62, 0.64, q(23))); break;
      }
      case 'tennis': { const f = y - 1.5 * (x * x - z * z), gr = Math.sqrt(1 + 9 * (x * x + z * z)); set(A); light((lattice(Math.floor(x * 40 + 99), Math.floor(y * 40 + 99), Math.floor(z * 40 + 99)) - 0.5) * 0.16); mix(B, cov(Math.abs(f) / gr - 0.055)); break; }
      case 'basketball': {
        set(A); light((lattice(Math.floor(x * 34 + 99), Math.floor(y * 34 + 99), Math.floor(z * 34 + 99)) - 0.5) * 0.18);
        mix(B, cov(Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.acos(Math.min(1, Math.abs(x))) - 0.72)) - 0.032)); break;
      }
      case 'football': {
        let a1 = 9, a2 = 9, i1 = 0; for (let i = 0; i < 32; i++) { const p = DOTS[i], c = p[0] * x + p[1] * y + p[2] * z; if (c < 0.5) continue; const an = Math.acos(Math.min(1, c)) + (i < 12 ? 0.055 : 0); if (an < a1) { a2 = a1; a1 = an; i1 = i; } else if (an < a2) a2 = an; }
        set(i1 < 12 ? B : A); mix(C, cov((a2 - a1) * 0.55 - 0.018)); break;
      }
      case 'web': {
        const an = Math.acos(Math.min(1, Math.abs(z))), t = (Math.atan2(y, x) / (2 * Math.PI) + 0.5) * 12, f = Math.abs(t - Math.round(t)), e = f * (Math.PI / 6) * Math.sin(an), q = (an * (1 + 0.34 * f) + 0.02) / 0.24;
        set(A); light((fbm(x * 2 + 3, y * 2 + 3, z * 2 + 3) - 0.4) * 0.3); mix(B, cov(e - 0.014)); if (an > 0.12) mix(B, cov(Math.abs(q - Math.round(q)) * 0.24 - 0.012)); mix(C, Math.max(cov(Math.hypot(x, (y - 0.2) * 0.8) - 0.085), cov(Math.hypot(x, y - 0.33) - 0.055))); break;
      }
      case 'leopard': {
        const w = noise(x * 6 + 9, y * 6 + 9, z * 6 + 9) - 0.5; cell(ROSES, x, y, z); const c = Math.acos(Math.min(1, ROSES[near] * x + ROSES[near + 1] * y + ROSES[near + 2] * z)) + w * 0.12, gap = noise(x * 5 + 31, y * 5 + 7, z * 5 + 19);
        set(A); light(-0.12 * y); mix(C, cov(c - 0.13)); if (gap < 0.66) mix(B, cov(Math.abs(c - 0.155) - 0.045)); mix(B, cov(edge - 0.02) * (gap > 0.6 ? 1 : 0)); break;
      }
      case 'honeycomb': { cell(CELLS, x, y, z); const full = (near * 5) % 7; set(A); light(full * 0.045 - 0.1); if (full === 2) mix(C, 0.75); light(-0.35 * smooth(0.11, 0.03, edge)); mix(B, cov(edge - 0.026)); break; }
      case 'watermelon': {
        const lon = Math.atan2(z, x), w = noise(x * 5 + 5, y * 5 + 5, z * 5 + 5) - 0.5, s = Math.cos(lon * 9 + w * 3.4); set(A); mix(B, cov((0.1 - s) / 8)); mix([232, 240, 190], smooth(0.45, 0.95, -s) * 0.22);
        const an = Math.acos(Math.min(1, Math.abs(z))); mix([235, 244, 205], cov(an - 0.8)); mix(C, smooth(0.74, 0.66, an));
        if (an < 0.62) for (const [n1, r1] of [[6, 0.26], [11, 0.48]]) { const t = Math.atan2(y, x) / (2 * Math.PI) * n1, f = (t - Math.round(t)) * ((2 * Math.PI) / n1) * Math.sin(an); mix([42, 22, 18], cov(Math.hypot(f * 1.7, an - r1) - 0.045)); } break;
      }
      case 'donut': {
        const lon = Math.atan2(z, x), w = -0.12 + 0.13 * Math.sin(lon * 5) + 0.07 * Math.sin(lon * 8 + 1); set(A); light(0.24 * smooth(-0.05, -0.5, y) - 0.1 * smooth(-0.6, -1, y)); light(-0.3 * smooth(0.12, 0, w - y)); mix(B, cov(w - y)); if (y > w) light(0.2 * smooth(0.14, 0.02, y - w));
        for (let i = 0; i < 90; i++) { const k3 = i * 3, c = SPRINKLES[k3] * x + SPRINKLES[k3 + 1] * y + SPRINKLES[k3 + 2] * z; if (c < 0.988 || SPRINKLES[k3 + 1] < 0.12) continue; const l = Math.max(0.05, Math.hypot(SPRINKLES[k3], SPRINKLES[k3 + 2])), u = (SPRINKLES[k3 + 2] * x - SPRINKLES[k3] * z) / l, v = (y - SPRINKLES[k3 + 1] * c) / l, a1 = i * 2.1, p1 = u * Math.cos(a1) + v * Math.sin(a1), q1 = v * Math.cos(a1) - u * Math.sin(a1); mix(i % 3 ? PARTY[i % 5] : C, cov(Math.hypot(Math.max(0, Math.abs(p1) - 0.045), q1) - 0.024)); } break;
      }
      case 'cat': {
        set(A); const X = Math.abs(x), u = Math.asin(X), v = Math.asin(y); if (Math.abs(z) < 0.2) { mix(B, cov(Math.abs(Math.abs(y) - 0.35) - 0.08)); break; }
        mix(B, cov(Math.max(Math.abs(u - 0.2 * Math.round(Math.min(1, u / 0.2))) - 0.05, 0.62 - v, v - 1.15 + u * 0.8))); mix(B, cov(Math.max(Math.abs(v - 0.1 + (u - 1) * 0.2) - 0.045, 0.86 - u))); mix(B, cov(Math.max(Math.abs(v + 0.12 + (u - 1) * 0.1) - 0.045, 0.9 - u)));
        mix([255, 247, 232], cov(Math.hypot(u - 0.15, (v + 0.28) * 1.1) - 0.21)); const e = Math.hypot((u - 0.42) / 0.2, (v - 0.18) / 0.22) - 1; mix([38, 22, 16], cov((e - 0.16) * 0.2)); mix(C, cov(e * 0.2)); mix([20, 16, 18], cov((Math.hypot((u - 0.42) / 0.06, (v - 0.18) / 0.19) - 1) * 0.06)); mix([255, 255, 255], cov(Math.hypot(u - 0.36, v - 0.28) - 0.035));
        mix([232, 92, 110], cov(Math.max(v + 0.1, -v - 0.2 + u * 1.1))); mix([60, 32, 24], cov(Math.max(Math.abs(Math.hypot(u - 0.11, v + 0.24) - 0.11) - 0.018, v + 0.27))); mix([255, 255, 255], cov(Math.max(Math.min(Math.abs(v + 0.2 - (u - 0.3) * 0.18), Math.abs(v + 0.33 + (u - 0.3) * 0.12)) - 0.013, 0.36 - u, u - 0.88))); break;
      }
      case 'pumpkin': {
        const lon = Math.atan2(z, x), rib = Math.abs(Math.sin(lon * 5)); set(A); light(-0.42 * smooth(0.42, 0, rib) + 0.12 * rib); mix([86, 120, 40], cov(Math.acos(Math.max(-1, Math.min(1, y))) - 0.22 - 0.05 * Math.sin(lon * 5)));
        if (Math.abs(z) < 0.35) break; const u = Math.asin(Math.abs(x)), v = Math.asin(y), d = Math.min(poly([0.14, 0.14, 0.5, 0.14, 0.36, 0.5], u, v), poly([-0.09, -0.04, 0.09, -0.04, 0, 0.11], u, v), poly(GRIN, Math.asin(x), v)); mix(C, cov(d - 0.05)); mix(B, cov(d)); break;
      }
      case 'skull': {
        set(A); light((fbm(x * 2 + 3, y * 2 + 3, z * 2 + 3) - 0.5) * 0.3); if (Math.abs(z) < 0.3) break; const u = Math.asin(Math.abs(x)), v = Math.asin(y);
        const d = Math.min(Math.hypot(u, (v - 0.16) * 1.12) - 0.6, Math.max(u - 0.33, Math.abs(v + 0.42) - 0.26)); mix(B, cov(d)); if (d > 0.1) break; light(-0.16 * smooth(-0.12, 0, d));
        mix(C, cov(Math.hypot(u - 0.26, (v - 0.1) * 0.95) - 0.17)); mix(C, cov(poly([-0.08, -0.16, 0.08, -0.16, 0, 0.0], u, v))); mix(C, cov(Math.max(Math.min(Math.abs(u), Math.abs(u - 0.15)) - 0.018, v + 0.38, -v - 0.66))); break;
      }
      case 'eyeball': {
        const an = Math.acos(Math.min(1, Math.max(-1, z))), t = Math.atan2(y, x); set(A); const vein = Math.abs(noise(x * 3.4 + 7, y * 3.4 + 7, z * 3.4 + 7) - 0.5) + Math.abs(noise(x * 9 + 7, y * 9 + 7, z * 9 + 7) - 0.5) * 0.12; mix(C, smooth(0.05, 0.012, vein) * smooth(0.6, 1.5, an) * 0.85); mix(C, 0.4 * smooth(2, 3.1, an));
        if (an > 0.75) break; mix([B[0] * 0.35, B[1] * 0.35, B[2] * 0.35], cov(an - 0.6)); mix(B, cov(an - 0.54)); if (an < 0.54) { light((noise(Math.cos(t) * 9 + 20, Math.sin(t) * 9 + 20, an * 3) - 0.35) * 0.7); mix([255, 226, 150], 0.4 * smooth(0.36, 0.24, an)); } mix([14, 12, 18], cov(an - 0.25)); mix([255, 255, 255], cov(Math.hypot(x + 0.17, y - 0.2) - 0.085)); break;
      }
      case 'jupiter': {
        const w = fbm(x * 2 + 4, y * 5 + 4, z * 2 + 4) - 0.5, q = y + w * 0.3, s = Math.sin(q * 11), t = Math.sin(q * 23 + 2); set(A); mix(B, smooth(0.1, 0.5, s) * 0.85); mix(C, smooth(0.15, 0.7, -s) * 0.8); light(t * 0.07); light(-0.25 * smooth(0.7, 1, Math.abs(y)));
        const sp = Math.hypot((x - 0.25) * 0.62, y + 0.32); if (z > 0) { mix(C, cov(sp - 0.2) * 0.9); mix([B[0], B[1] * 0.62, B[2] * 0.5], cov(sp - 0.155)); if (sp < 0.155) light(0.18 * Math.sin(sp * 70)); } break;
      }
      case 'planet': {
        const h = fbm(x * 1.7 + 11, y * 1.7 + 4, z * 1.7 + 6); set(A); light(0.35 * smooth(0.44, 0.52, h) - 0.12); mix([238, 214, 150], smooth(0.515, 0.525, h)); mix(B, smooth(0.53, 0.54, h)); if (h > 0.53) { light(-0.3 * smooth(0.56, 0.68, h)); mix([190, 150, 96], 0.8 * smooth(0.62, 0.74, h + 0.12 * (0.4 - Math.abs(y)))); }
        mix(C, smooth(0.8, 0.86, Math.abs(y) + (h - 0.5) * 0.35)); const cl = fbm(x * 2.6 + 40, y * 4.6 + 40, z * 2.6 + 40); mix(C, smooth(0.55, 0.66, cl) * 0.88); break;
      }
      case 'lava': {
        const w = fbm(x * 3 + 5, y * 3 + 5, z * 3 + 5) - 0.5, w2 = fbm(x * 3 + 15, y * 3 + 9, z * 3 + 2) - 0.5; cell(CRACKS, x + w * 0.6, y + w2 * 0.6, z - w * 0.5); set(A); light((noise(x * 9 + 3, y * 9 + 3, z * 9 + 3) - 0.35) * 0.35);
        mix(B, 0.55 * smooth(0.17, 0.05, edge)); mix(B, smooth(0.085, 0.055, edge)); mix(C, smooth(0.045, 0.012, edge)); break;
      }
      case 'disco': {
        const la = Math.asin(y), rows = 13, j = Math.min(rows - 1, Math.floor((la / Math.PI + 0.5) * rows)), mid = ((j + 0.5) / rows - 0.5) * Math.PI, m = Math.max(3, Math.round(26 * Math.cos(mid))), t = (Math.atan2(z, x) / (2 * Math.PI) + 0.5) * m, i = Math.floor(t) % m, q = lattice(i + 5, j + 3, 7);
        set(A); if (q > 0.82) mix(B, 0.75); else if (q < 0.2) mix(C, 0.75); light(lattice(i, j, 21) * 0.95 - 0.5); const e = Math.min(Math.abs(t - Math.round(t)) * ((2 * Math.PI) / m) * Math.cos(la), Math.abs((la / Math.PI + 0.5) * rows - Math.round((la / Math.PI + 0.5) * rows)) * (Math.PI / rows)); mix([44, 48, 66], cov(e - 0.013)); break;
      }
      default: more(pen, x, y, z); r = pen.r; g = pen.g; b = pen.b;
    }
    switch (L.finish) {
      case 'frosted': light(0.22); break;
      case 'glitter': { const q = lattice(Math.floor(x * 24 + 60), Math.floor(y * 24 + 60), Math.floor(z * 24 + 60)); if (q > 0.8) light(0.35 + (q - 0.8) * 3); else light(-0.12 - 0.2 * q); break; }
      case 'pearl': { const w = x * 1.3 + y * 1.9 + noise(x * 1.5 + 3, y * 1.5 + 3, z * 1.5 + 3) * 2.2; light(0.28); mix([190 + 65 * Math.cos(w * 3), 200 + 45 * Math.cos(w * 3 + 2.1), 215 + 40 * Math.cos(w * 3 + 4.2)], 0.36); break; }
      case 'crackle': { const k2 = fbm(x * 3 + 5, y * 3 + 5, z * 3 + 5) - 0.5; cell(CELLS, x + k2 * 0.25, y - k2 * 0.25, z + k2 * 0.2); light(((near * 7) % 11) * 0.02); mix([255, 255, 255], smooth(0.03, 0.004, edge) * 0.8); break; }
      case 'chrome': { const m = (r + g + b) / 3; mix([m * 0.5 + 128, m * 0.5 + 133, m * 0.5 + 142], 0.6); break; }
      case 'holo': { const w = (x + 0.7 * y + 0.4 * z) * 7 + noise(x * 2 + 3, y * 2 + 3, z * 2 + 3) * 4; light(0.12); mix([140 + 115 * Math.cos(w), 140 + 115 * Math.cos(w + 2.09), 140 + 115 * Math.cos(w + 4.19)], 0.5); break; }
      case 'gold': { const m = (r * 0.35 + g * 0.5 + b * 0.15) / 255; set([110 + 145 * Math.min(1, m * 1.25), 58 + 160 * m, 8 + 100 * m * m]); break; }
      case 'satin': light(0.16 * Math.sin((x * 0.6 + y * 1.2 + noise(x * 2 + 3, y * 2 + 3, z * 2 + 3)) * 5)); break;
      case 'stone': { const m = r * 0.35 + g * 0.5 + b * 0.15; mix([m, m, m * 0.97], 0.35); light((fbm(x * 4 + 5, y * 4 + 5, z * 4 + 5) - 0.55) * 0.6); const q = lattice(Math.floor(x * 30 + 60), Math.floor(y * 30 + 60), Math.floor(z * 30 + 60)); light(q > 0.88 ? 0.3 : q < 0.14 ? -0.35 : 0); break; }
      case 'sepia': { const m = r * 0.35 + g * 0.5 + b * 0.15; set([40 + m * 0.82, 22 + m * 0.76, 8 + m * 0.6]); light((lattice(Math.floor(x * 44 + 60), Math.floor(y * 44 + 60), Math.floor(z * 44 + 60)) - 0.5) * 0.14); mix([240, 226, 196], smooth(0.72, 0.8, noise(x * 5 + 9, y * 22 + 30, z * 5 + 9)) * 0.5); break; }
      case 'wood': { const m = (r * 0.35 + g * 0.5 + b * 0.15) / 255; mix([84 + 150 * m, 44 + 122 * m, 20 + 78 * m], 0.72); const q = Math.hypot(x + 0.5, (z - 0.2) * 1.2) * 15 + noise(x * 2.2 + 4, y * 1.1 + 4, z * 2.2 + 4) * 7, f = q - Math.floor(q); light(-0.3 * f * f); light((noise(x * 26 + 40, y * 3 + 9, z * 26 + 40) - 0.5) * 0.2); break; }
      case 'brushed': { const m = r * 0.35 + g * 0.5 + b * 0.15; mix([m * 0.5 + 100, m * 0.5 + 104, m * 0.5 + 112], 0.5); light((noise(x * 2 + 9, y * 46 + 60, z * 2 + 9) - 0.5) * 0.5); break; }
      case 'negative': set([255 - r, 255 - g, 255 - b]); break;
      case 'neon': { const m = r * 0.35 + g * 0.5 + b * 0.15, k3 = (v: number) => Math.max(0, Math.min(255, m + (v - m) * 1.9 + (m > 70 ? 34 : -12))); set([k3(r), k3(g), k3(b)]); break; }
      case 'ice': { const k2 = fbm(x * 2.5 + 5, y * 2.5 + 5, z * 2.5 + 5); mix([196, 232, 255], 0.42 + 0.3 * k2); cell(CRACKS, x + (k2 - 0.5) * 0.9, y - (k2 - 0.5) * 0.7, z); mix([255, 255, 255], smooth(0.05, 0, edge) * 0.75); mix([110, 170, 225], smooth(0.62, 0.72, noise(x * 8 + 9, y * 8 + 9, z * 8 + 9)) * 0.3); break; }
      case 'pixel': light(lattice(Math.round(x * 40 + 60), Math.round(y * 40 + 60), Math.round(z * 40 + 60)) * 0.16 - 0.08); break;
      case 'copper': { const m = (r * 0.35 + g * 0.5 + b * 0.15) / 255; set([70 + 185 * Math.min(1, m * 1.2), 28 + 122 * m, 18 + 82 * m]); mix([84, 178, 150], smooth(0.6, 0.72, fbm(x * 2.6 + 7, y * 2.6 + 7, z * 2.6 + 7)) * 0.75); break; }
      case 'oil': { const w = noise(x * 1.8 + 4, y * 1.8 + 4, z * 1.8 + 4) * 13 + noise(x * 4 + 4, y * 4 + 4, z * 4 + 4) * 3 + y * 2; light(-0.55); mix([110 + 110 * Math.cos(w), 90 + 90 * Math.cos(w + 2.3), 130 + 110 * Math.cos(w + 4.1)], 0.45); break; }
      case 'diamond': { cell(CELLS, x, y, z); const q = lattice(near, 3, 5); mix([190, 226, 255], 0.5); if (q > 0.5) light(q * 1.3 - 0.6); else mix([70, 120, 200], 0.55 - q); mix([255, 255, 255], smooth(0.022, 0.004, edge) * 0.7); break; }
    }
    px[o] = r + 0.5; px[o + 1] = g + 0.5; px[o + 2] = b + 0.5; px[o + 3] = 255;
  }
  return { size, pixels: px, ...FINISH[L.finish] };
}
