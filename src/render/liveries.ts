import type { SceneTheme, Track, Vec3 } from '../types.ts';
import { PALETTES, THEMES } from './themes.ts';
import type { Palette, RGB } from './themes.ts';

/**
 * What sets a track apart from the others in its world: its own road, rails and weather. Tracks that are not listed look like their world.
 * Colours are hex, several of them separated by spaces.
 */
interface Livery {
  /** surface colours, one per stretch of `run` bands (a band is about 4 m), over and over */ road: string;
  /** the same for ribbons of style 'alt'; left out: like the road */ alt?: string;
  /** rail and its cap */ rail: string; post?: string;
  run?: number;
  /** the road goes through its colours once, from start to finish, instead */ trip?: true;
  /** how the bands lie: pointing downhill (left out), uphill, straight across or aslant */ lay?: 'back' | 'straight' | 'slant';
  /** blends in towards both edges */ edge?: string;
  /** dashes along the middle */ line?: string;
  /** top, horizon, below; the fog is the colour of the horizon */ sky?: string;
  /** what is left of the light on the scenery, per colour in percent */ light?: string;
}
export const LIVERIES: Record<string, Livery> = {
  // toybox
  skittles: { road: 'efc383 e2ae66', alt: 'f6f1e6 e3dac6', rail: 'a81c2b d8485a', post: 'f6f1e6 a81c2b', lay: 'straight', run: 2, line: '7a3f1d', sky: '3c2a63 c98fa8 6b4a78', light: '78 68 82' },
  yoyo: { road: '00b8a4 d2f25a', alt: 'd2f25a 00b8a4', rail: 'ff4fa0 ffa3cd', post: 'ff4fa0 00b8a4', lay: 'slant' },
  jigsaw: { road: '9b5de5 f15bb5 fee440 00a8e8', rail: '34345a 5a5a8c', post: '34345a fee440', lay: 'straight', run: 2 },
  blocks: { road: 'd8262f c21d26', alt: 'f7c600 e5b400', rail: '1f56c4 5b8af0', post: 'f7c600 1f9d55', lay: 'straight', run: 3, sky: '6ec3f4 e8f6ff b6d9a0' },
  slotcars: { road: '3b404d 434957', alt: '596173 646d80', rail: 'f4f4f4 ffffff', post: 'e8343c f4f4f4', line: 'ffd21f', sky: 'c7e8c0 f2f7d8 9ac07a' },
  // candy
  doughnut: { road: '6d3a28 6d3a28 6d3a28 ff9ac2', rail: 'efbf7a ffdba6', post: 'efbf7a 6d3a28' },
  toffee: { road: 'e0921f efab3c', edge: '8d4a12', rail: '7a3d12 b56a28', post: '7a3d12 ffe1a0', sky: 'ff9d4d ffe9bd f2b96a', light: '100 88 72' },
  sherbet: { road: 'fff05c b9ee4f ffffff', rail: 'ff6f26 ffb184', post: 'ff6f26 fff05c', lay: 'straight', sky: '49cfa8 effbd0 bff0b0' },
  biscuits: { road: 'fbf1da f3e4c4 cf2f42', rail: 'bd7c3c e0a667', post: 'bd7c3c fbf1da', lay: 'back', run: 2 },
  sundae: { road: 'ff7fa3 ffd9b8 fff3cf 8a5238 5a3022 7fe0b8', trip: true, rail: 'ffffff ffe08a', post: 'ffe08a cf2f42', sky: '8f7bea ffd8ee e3b8f0' },
  // volcano
  pumice: { road: 'e4ded4 c9c1b5', rail: 'ff5f2e ff9a6e', post: '8d857a e4ded4', lay: 'straight', sky: 'b8705a f7d7b4 e0a888', light: '100 90 84' },
  furnace: { road: '46424e 3a3641', edge: 'ff6a13', rail: 'ffc928 fff0a8', post: '2c2a33 ffc928', sky: '4a1622 f0703a 8a2a22', light: '84 62 60' },
  basalt: { road: '5667a0 7385c2', rail: 'f1f5ff ffffff', post: '343d5c 5667a0', lay: 'straight', run: 2 },
  pompeii: { road: 'c9523a f4e4c4', alt: 'f4e4c4 c9523a', rail: '7d2a20 b25040', post: 'f4e4c4 7d2a20', lay: 'straight', sky: '5d5a74 eab596 a98a86', light: '88 78 80' },
  tectonic: { road: 'ffd23c ff7a1f d3261a 7a1f5c 3a2a8c 1f6fc4', trip: true, rail: 'f5e6c8 ffffff', post: '4a3040 7a4a50', sky: '1a1238 a83c4c 40203c', light: '66 56 74' },
  // sky
  trapeze: { road: 'dc1f38 fff3dc', rail: 'f5bf3a ffe39a', post: 'f5bf3a dc1f38', lay: 'slant', sky: '2b1560 ff9270 a04a80', light: '82 70 92' },
  tightrope: { road: 'ffffff e4ecfb', rail: '2a3f8f 5a72c8', post: '2a3f8f ffffff', line: '2a3f8f', sky: 'f2789a ffe3c8 ffc4b8', light: '100 90 92' },
  zeppelin: { road: 'aebccd c9d4e1', rail: 'bf1424 ea5a64', post: '6d7c90 bf1424', lay: 'straight', run: 2, sky: '44597a b9c6d4 8fa2b8', light: '86 90 96' },
  runway: { road: '484e5a 505764', rail: 'ffd000 fff0a0', post: '6b7484 ffd000', lay: 'straight', line: 'ffffff', sky: '0b1738 4660a8 1c2c5c', light: '56 62 88' },
  migration: { road: 'ff8d6b ffd460 86d9c4 3f86de 5a3da6', trip: true, rail: 'fff6e6 ffffff', post: 'ff8d6b fff6e6', sky: 'ff7a5c ffe0a0 ffb98a', light: '100 88 82' },
  // neon
  laser: { road: '20173c 2a1f4e', edge: 'ff1f55', rail: 'ff1f55 ffa0b8', post: '20173c ff1f55', sky: '14031c 6a1040 24062c' },
  nightclub: { road: 'ff2e9a 22d8f5 ffe22e 8a35ff', rail: '1c1436 4a3a80', post: '1c1436 ff2e9a', lay: 'straight', sky: '1a0638 8a2a9c 2c0c50' },
  highscore: { road: '12331f 1b5230', alt: '1b5230 2a7a48', rail: '3dff70 c4ffd4', post: '12331f 3dff70', lay: 'straight', sky: '02140c 146a48 052418' },
  motorway: { road: '3c4352 454d5d', alt: '5a6375 667085', rail: 'ff8c1a ffc78a', post: '6b7280 ff8c1a', line: 'ffffff', sky: '16121e b8642a 3a2420' },
  password: { road: 'ffb20f e08f00', alt: 'ffd45e ffb20f', rail: '4a3206 8a6418', post: '4a3206 ffb20f', lay: 'back', run: 2, sky: '081a1c 2a6a6c 0c2c30' },
  // snow
  toboggan: { road: 'c4392a e4694c', rail: 'f0cd94 fff0d0', post: '7a4526 f0cd94', lay: 'slant', run: 2 },
  snowplough: { road: '66717f 717d8c', rail: 'ff7a00 ffb566', post: '4a525e ff7a00', lay: 'straight', line: 'ffd400', sky: '8a9eb4 dbe3ea c4d0dc', light: '88 93 100' },
  crevasse: { road: '155fc0 2f7fe0', edge: 'b4efff', rail: 'e2f8ff ffffff', post: '0e3f86 b4efff' },
  glacier: { road: 'f2fdff a5e8f2 35b4d0 14709c 0d3f6c', trip: true, rail: '0d3f6c 35b4d0', post: 'ffffff 0d3f6c', sky: '58c8dc eafcf4 c4eef0' },
  aurora: { road: '36f59a 27cdf5 8f58f8 f562cf', run: 3, rail: 'ded2ff ffffff', post: '2c2a5e ded2ff', sky: '050a2c 1f8a74 0c2a48', light: '48 56 86' },
  // beach
  donkeys: { road: 'e63946 fdf6e6 1d8fe0 ffcf2e', rail: '9a6236 cf9560', post: '9a6236 fdf6e6', lay: 'straight' },
  sandcastle: { road: 'f3cc78 e6b75c', rail: 'c93f55 f07f8e', post: 'e6b75c c93f55', lay: 'straight', run: 2, sky: 'f2684a ffdca2 e88a6a', light: '100 84 76' },
  jetski: { road: 'ffffff 12cfc0', rail: 'ff2482 ff94c2', post: 'ff2482 ffffff', lay: 'back' },
  coral: { road: 'ff705c ff8a72', edge: 'ffe189', rail: '7326b8 b27ae6', post: '7326b8 ff705c', sky: '064a78 2fb9c6 0a5c80', light: '68 92 100' },
  regatta: { road: '17703f 1f8650', alt: 'f4efdc e2dbc0', rail: 'cda228 f3d676', post: 'f4efdc 17703f', lay: 'straight', line: 'ffffff', sky: '7fa8d8 eef2f6 9cc4d8' },
  // castle
  joust: { road: '0a7050 f5e8c6', rail: 'd6a015 ffe07a', post: 'f5e8c6 0a7050', lay: 'slant', run: 2 },
  armoury: { road: 'b3becc 95a2b3', edge: '8f2020', rail: '7a1c1c b84a40', post: '4a5362 b3becc', run: 1, sky: '6f8296 dfe2e0 98a498', light: '90 91 95' },
  belfry: { road: 'b56a2a d58d48', edge: 'fbdc92', rail: '3d2a5c 7a5ca4', post: 'd9c8a4 b56a2a', sky: '3c2458 f3a27c 8a5a78', light: '88 74 84' },
  crypt: { road: '35443a 2a372f', edge: '7df55c', rail: 'b2a993 dcd4c0', post: '6c6658 b2a993', lay: 'straight', sky: '0a1120 2f5650 142a2c', light: '50 60 62' },
  crusade: { road: 'd32b2b f3ae2c 35854a 2a5cb0 6d3fa4 d32b2b', trip: true, rail: 'fbf0d8 ffffff', post: 'fbf0d8 d32b2b', sky: '5ab4f0 fff2c8 b8d48a' },
  // space
  comet: { road: 'ffffff 94ecff 3c84ff 4a2cc0 22105e', trip: true, rail: 'c4f6ff ffffff', post: '4a2cc0 c4f6ff', sky: '070a28 2c3f9c 10164a', light: '70 74 100' },
  moonbase: { road: 'd3d7de b8bdc8', rail: 'ff5530 ffa08a', post: '80869a ffffff', lay: 'straight', run: 2, sky: '04050e 2a3056 0c0f22', light: '72 74 84' },
  wormhole: { road: 'b21cff 14dccb', rail: '260a48 6a38a0', post: '260a48 14dccb', lay: 'slant', sky: '2c0a4c d23c98 5c1468', light: '88 68 96' },
  launchpad: { road: 'ffca08 2f3138', rail: 'd9dfe7 ffffff', post: 'c43a2c d9dfe7', lay: 'slant', sky: '4a9ce0 ffe0b8 88b4cc' },
  saturn: { road: 'edd5a8 cda872 a57d50 cda872 f8ecd2', rail: '7a55ee b8a0ff', post: 'a57d50 7a55ee', lay: 'straight', sky: '1c1030 b07a4c 4a2c3c', light: '92 80 84' },
  // jungle
  quicksand: { road: 'bb8e58 cfa56c', edge: '6d4b28', rail: '1f9a78 6ad4b4', post: '6d4b28 bb8e58', sky: 'dc9a3c fdebbc d8b06a', light: '100 88 66' },
  bamboo: { road: '8ed04c 8ed04c 4f8c28', rail: 'efdc94 fff4c8', post: '4f8c28 8ed04c', lay: 'straight' },
  swamp: { road: '4d6a38 5f7f47', rail: 'a56cd6 d4b0f2', post: '3a3226 5f7f47', sky: '4a6a5c bdd2a2 6c8a5c', light: '72 82 74' },
  treehouse: { road: 'e2522a ffe0ac', rail: '2a80a8 78c0de', post: '7a4a28 e2522a' },
  riverboat: { road: 'd8f8ff 4cc4ee 1f74c8 143f86 1f8c74', trip: true, rail: 'fffaf0 ffffff', post: 'd8303a fffaf0', sky: 'ec7a58 ffe4a8 c89868', light: '100 86 78' },
};

const list = (s: string): RGB[] => s.split(' ').map((c) => [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]);
export interface Paint { pal: Palette; /** colour of a band of a ribbon of this style, at u = 0..1 of the course */ band(style: string, nr: number, u: number): RGB; edge: RGB | null; line: RGB | null; /** how far a band is moved along the road, `x` = -1..1 across it, 1.9 = as far as it goes */ lay(x: number): number }
const STYLES = ['main', 'alt', 'wood', 'metal', 'glass'];
/** The colours of a track. */
export function paintOf(t: Track): Paint {
  const l = LIVERIES[t.id], base = PALETTES[t.theme], own = (style: string) => (base as unknown as Record<string, [RGB, RGB]>)[STYLES.includes(style) ? style : 'main'];
  if (!l) return { pal: base, band: (style, nr) => own(style)[nr & 1], edge: null, line: null, lay: (x) => 1 - Math.abs(x) };
  const road = list(l.road), alt = l.alt ? list(l.alt) : road, rail = list(l.rail), post = l.post ? list(l.post) : null, run = l.run ?? 1, n = road.length;
  const pal: Palette = { ...base, main: [road[0], road[1]], alt: [alt[0], alt[1]], under: road[0].map((c) => c * 0.6) as RGB, rail: rail[0], railCap: rail[1], post: post ? [post[0], post[1]] : base.post };
  const plain = (style: string) => style === 'wood' || style === 'metal' || style === 'glass';
  const through = (c: RGB[], nr: number, u: number): RGB => {
    if (!l.trip) return c[Math.floor(nr / run) % c.length];
    const at = Math.max(0, Math.min(0.9999, u)) * (n - 1), i = Math.floor(at), f = at - i, m = nr & 1 ? 1.07 : 0.95; return [0, 1, 2].map((k) => Math.min(255, (c[i][k] * (1 - f) + c[i + 1][k] * f) * m)) as RGB;
  };
  return {
    pal, edge: l.edge ? list(l.edge)[0] : null, line: l.line ? list(l.line)[0] : null,
    band(style, nr, u) { // wood, metal and glass keep something of what they are
      const c = through(style === 'alt' ? alt : road, nr, u); return plain(style) ? (own(style)[nr & 1].map((x, k) => x * 0.5 + c[k] * 0.5) as RGB) : c;
    },
    lay: l.lay === 'straight' ? () => 0 : l.lay === 'slant' ? (x) => x : l.lay === 'back' ? (x) => Math.abs(x) - 1 : (x) => 1 - Math.abs(x),
  };
}
/** Sky, fog and light of a track. */
export function sceneOf(t: Track): SceneTheme {
  const s = LIVERIES[t.id]?.sky; if (!s) return THEMES[t.theme]; const [skyTop, skyHorizon, skyBottom] = list(s).map((c) => c.map((x) => x / 255) as Vec3); return { ...THEMES[t.theme], skyTop, skyHorizon, skyBottom, fog: skyHorizon };
}
/** Dims finished scenery to the light of the track, in place. */
export function dimmed<T extends { col: Uint8Array }>(t: Track, chunks: T[]): T[] {
  const l = LIVERIES[t.id]?.light?.split(' ').map((x) => +x / 100); if (l) for (const { col } of chunks) for (let i = 0; i < col.length; i += 4) for (let k = 0; k < 3; k++) col[i + k] *= l[k]; return chunks;
}
