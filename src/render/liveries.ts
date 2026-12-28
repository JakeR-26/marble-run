import type { SceneTheme, Track, Vec3 } from '../types.ts';
import { PALETTES, THEMES } from './themes.ts';
import type { Palette, RGB } from './themes.ts';

/**
 * What sets a track apart from the others in its world: its own road, rails and weather. One track in each world is not listed: it wears the colours of the world itself (PALETTES).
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
  desktop: { road: 'ffffff dce7f6', lay: 'straight', rail: 'e23b3b ff9a9a' },
  pinball: { road: '5a1fb0 7434d0', edge: 'ff4fd8', rail: 'd9dde6 ffffff', post: 'ff4fd8 5a1fb0', sky: '1d1145 8a4fd0 3a2070', light: '74 68 92' },
  marathon: { road: 'e6304a ff9d1c ffe22e 3fbf5a 2f8fe6 8a4fe0', trip: true, rail: 'ffffff ffe07a', post: 'e6304a 2f8fe6' },
  dominoes: { road: 'f4f4ee 20222c', lay: 'straight', run: 2, rail: '8a2230 c85a68', post: '20222c f4f4ee' },
  trainset: { road: 'a9713f a9713f 6f4526', lay: 'straight', rail: 'aab4c0 e2e8ee', post: '6f4526 aab4c0', sky: '9ed0f0 f4f8e0 a0c880' },
  snakes: { road: '3fa648 fff1b8', lay: 'straight', rail: 'e87722 ffb070', post: 'e87722 3fa648' },
  spinningtop: { road: 'ff5a3c ffd23c 4a5be8', lay: 'slant', run: 2, rail: 'ffffff ffe9a0', post: '4a5be8 ff5a3c' },
  jackbox: { road: '7d28cc ff3d7f', rail: 'ffd21f fff0a0', post: '7d28cc ffd21f', sky: '7a2a6a ffb0c8 a04a78', light: '90 76 88' },
  skittles: { road: 'efc383 e2ae66', alt: 'f6f1e6 e3dac6', rail: 'a81c2b d8485a', post: 'f6f1e6 a81c2b', lay: 'straight', run: 2, line: '7a3f1d', sky: '3c2a63 c98fa8 6b4a78', light: '78 68 82' },
  yoyo: { road: '00b8a4 d2f25a', alt: 'd2f25a 00b8a4', rail: 'ff4fa0 ffa3cd', post: 'ff4fa0 00b8a4', lay: 'slant' },
  jigsaw: { road: '9b5de5 f15bb5 fee440 00a8e8', rail: '34345a 5a5a8c', post: '34345a fee440', lay: 'straight', run: 2 },
  blocks: { road: 'd8262f c21d26', alt: 'f7c600 e5b400', rail: '1f56c4 5b8af0', post: 'f7c600 1f9d55', lay: 'straight', run: 3, sky: '6ec3f4 e8f6ff b6d9a0' },
  slotcars: { road: '3b404d 434957', alt: '596173 646d80', rail: 'f4f4f4 ffffff', post: 'e8343c f4f4f4', line: 'ffd21f', sky: 'c7e8c0 f2f7d8 9ac07a' },
  // candy
  jawbreaker: { road: 'ff4f6d ffffff 8f5bff ffffff 3cc8ff ffffff', lay: 'straight', rail: '8f5bff c6a8ff', post: 'ffffff ff4f6d' },
  fudge: { road: '8b5a34 9c6a42', edge: 'e8c08a', rail: 'cfd6de ffffff', post: '7a838e cfd6de', sky: 'a08878 f0dcc4 c8a890', light: '92 88 84' },
  gumball: { road: 'e01f3d ff5a70', rail: 'f4f7ff ffffff', post: '2f7fd0 f4f7ff', sky: '2fa8e8 d8f4ff a8e0f4' },
  popcorn: { road: 'fff2c4 ffdc78', run: 2, rail: 'd81f2a ff7078', post: 'fff6e0 d81f2a', sky: '3a1030 c04a50 601c3c', light: '82 64 70' },
  candyfloss: { road: 'ff9ed2 c8a2ff 8fd0ff ff9ed2', trip: true, rail: 'ffffff ffd8f0', post: 'ffffff c8a2ff', sky: 'b89cf0 ffe0f4 d8c0f8' },
  licorice: { road: '1f1b24 1f1b24 ff6fb0 1f1b24 1f1b24 ffd83a', lay: 'straight', rail: 'ff6fb0 ffb8dc', post: '1f1b24 ffd83a' },
  trifle: { road: 'e8465a ffe79a fff8ec', lay: 'back', run: 2, rail: '58c4aa a4ecd8', post: '58c4aa e8465a' },
  rockyroad: { road: '74d8ae a0ecce 4a2c20', lay: 'slant', rail: '4a2c20 8a5a44', post: '4a2c20 74d8ae' },
  doughnut: { road: '6d3a28 6d3a28 6d3a28 ff9ac2', rail: 'efbf7a ffdba6', post: 'efbf7a 6d3a28' },
  toffee: { road: 'e0921f efab3c', edge: '8d4a12', rail: '7a3d12 b56a28', post: '7a3d12 ffe1a0', sky: 'ff9d4d ffe9bd f2b96a', light: '100 88 72' },
  sherbet: { road: 'fff05c b9ee4f ffffff', rail: 'ff6f26 ffb184', post: 'ff6f26 fff05c', lay: 'straight', sky: '49cfa8 effbd0 bff0b0' },
  biscuits: { road: 'fbf1da f3e4c4 cf2f42', rail: 'bd7c3c e0a667', post: 'bd7c3c fbf1da', lay: 'back', run: 2 },
  sundae: { road: 'ff7fa3 ffd9b8 fff3cf 8a5238 5a3022 7fe0b8', trip: true, rail: 'ffffff ffe08a', post: 'ffe08a cf2f42', sky: '8f7bea ffd8ee e3b8f0' },
  // volcano
  eruption: { road: 'ff3b1f ff7a2a', rail: '2a2026 6a4a50', post: '2a2026 ff7a2a', sky: '7a1c3c ffae5c c85a3c', light: '96 78 72' },
  tikitemple: { road: '2f8f4e e9c46a', lay: 'straight', rail: '8a4b26 c8804a', post: '8a4b26 e9c46a' },
  caldera: { road: '6c3fb0 8a5ccc', rail: 'ffd23c fff0a0', post: '3a2a6a ffd23c', sky: '2b2a6a ff8fa0 6a4a8a', light: '80 72 92' },
  obsidian: { road: '17131f 261f33', edge: 'b44cff', rail: 'b44cff e0b0ff', post: '17131f b44cff', sky: '0e0a1c 5c2a7c 241440', light: '56 52 72' },
  geyserfield: { road: 'e8fbff 8fe6f2 ffd23c', lay: 'straight', rail: 'e06a2a ffa870', post: 'e8fbff e06a2a', sky: '7ac4dc f4fbff c8ecf0' },
  magma: { road: 'ffb000 ff5a00', lay: 'back', rail: '3a1a1a 7a3a30', post: '3a1a1a ff5a00', sky: '2a0a12 c8321e 5a1414', light: '72 50 50' },
  ashfall: { road: '5e5a66 706c78', edge: 'e8e4ea', rail: 'ff8a3c ffc090', post: '3a3840 ff8a3c', sky: '6a6670 b8b2b4 8a8488', light: '74 72 76' },
  ringoffire: { road: 'd6204a ffce3a 2a2a38', lay: 'slant', rail: 'ffce3a fff0a8', post: '2a2a38 d6204a', sky: '401030 ff6a4a 902a40', light: '82 64 72' },
  pumice: { road: 'e4ded4 c9c1b5', rail: 'ff5f2e ff9a6e', post: '8d857a e4ded4', lay: 'straight', sky: 'b8705a f7d7b4 e0a888', light: '100 90 84' },
  furnace: { road: '46424e 3a3641', edge: 'ff6a13', rail: 'ffc928 fff0a8', post: '2c2a33 ffc928', sky: '4a1622 f0703a 8a2a22', light: '84 62 60' },
  basalt: { road: '5667a0 7385c2', rail: 'f1f5ff ffffff', post: '343d5c 5667a0', lay: 'straight', run: 2 },
  pompeii: { road: 'c9523a f4e4c4', alt: 'f4e4c4 c9523a', rail: '7d2a20 b25040', post: 'f4e4c4 7d2a20', lay: 'straight', sky: '5d5a74 eab596 a98a86', light: '88 78 80' },
  tectonic: { road: 'ffd23c ff7a1f d3261a 7a1f5c 3a2a8c 1f6fc4', trip: true, rail: 'f5e6c8 ffffff', post: '4a3040 7a4a50', sky: '1a1238 a83c4c 40203c', light: '66 56 74' },
  // sky
  jetstream: { road: '0fb5c9 5adbe6', lay: 'slant', rail: 'ffffff e0fbff', post: '0f6ad8 ffffff', sky: '0f6ad8 b8f0ff e0fbff' },
  windfarm: { road: '4fae50 86d086', lay: 'straight', run: 2, rail: 'ffffff ffffff', post: 'ffffff 4fae50', sky: '6ab8e8 f6f8d8 d8ecb8' },
  stratosphere: { road: 'ffffff 6ac8ff 2b5fd0 1c2a7a 0c1038', trip: true, rail: 'ff5a4a ffb0a8', post: '1c2a7a ff5a4a', sky: '050a2a 3a7ad8 1c3c8c', light: '78 84 100' },
  kites: { road: 'ff4f6a ffd23c 3fc46a 3f8fe8', lay: 'slant', rail: 'ffffff ffffff', post: 'ff4f6a ffd23c' },
  balloon: { road: '9b3fd0 ff9a2e', run: 2, rail: 'b87a3c e8b478', post: 'b87a3c 9b3fd0', sky: 'ffb45c fff0c8 ffd8a0' },
  airmail: { road: 'f7efdc f7efdc 2f6ad0 f7efdc f7efdc e0404a', lay: 'slant', rail: 'a8824e dcb880', post: '2f6ad0 f7efdc' },
  thunder: { road: '3b4a78 4c5e94', edge: 'ffe23c', rail: 'ffe23c fff6b0', post: '2a3050 ffe23c', sky: '1c2238 5c6a88 343e58', light: '56 60 76' },
  headclouds: { road: 'c4d4ff e6eeff', run: 2, rail: 'ff8ac0 ffd0e8', post: 'ffffff ff8ac0', sky: '8a7ae8 ffd8f0 e8c8ff', light: '96 90 100' },
  trapeze: { road: 'dc1f38 fff3dc', rail: 'f5bf3a ffe39a', post: 'f5bf3a dc1f38', lay: 'slant', sky: '2b1560 ff9270 a04a80', light: '82 70 92' },
  tightrope: { road: 'ffffff e4ecfb', rail: '2a3f8f 5a72c8', post: '2a3f8f ffffff', line: '2a3f8f', sky: 'f2789a ffe3c8 ffc4b8', light: '100 90 92' },
  zeppelin: { road: 'aebccd c9d4e1', rail: 'bf1424 ea5a64', post: '6d7c90 bf1424', lay: 'straight', run: 2, sky: '44597a b9c6d4 8fa2b8', light: '86 90 96' },
  runway: { road: '484e5a 505764', rail: 'ffd000 fff0a0', post: '6b7484 ffd000', lay: 'straight', line: 'ffffff', sky: '0b1738 4660a8 1c2c5c', light: '56 62 88' },
  migration: { road: 'ff8d6b ffd460 86d9c4 3f86de 5a3da6', trip: true, rail: 'fff6e6 ffffff', post: 'ff8d6b fff6e6', sky: 'ff7a5c ffe0a0 ffb98a', light: '100 88 82' },
  // neon
  arcade: { road: '1a1f6a 2a35a0', line: 'ffe600', rail: 'ffe600 fff8a0', post: '1a1f6a ffe600', sky: '05051c 2a2aa8 10104a' },
  subway: { road: 'ece8dc d0cbbd', lay: 'straight', rail: 'd62839 ff8a90', post: '3a4450 d62839', sky: '101418 3a5a6a 1c2a34' },
  overclock: { road: 'f4f6fa f4f6fa ff5a1f', lay: 'straight', rail: '2a2a38 5a5a70', post: '2a2a38 ff5a1f', sky: '0a0c18 4a5a70 1a2230' },
  glowsticks: { road: 'c6ff1a ff2ee0 1ae0ff', lay: 'slant', rail: 'ffffff ffffff', post: '20203a c6ff1a', sky: '02020a 1c1c3c 08081a', light: '60 60 80' },
  vending: { road: 'e8304a f6f0f0', run: 2, rail: 'a8b6c8 e0e8f0', post: '2f6ad0 e8304a', sky: '0c2a5a 4a9ad8 1c4a88' },
  karaoke: { road: 'ffffff ffffff 16161e', lay: 'straight', rail: 'd8206a ff90b8', post: '16161e d8206a', sky: '2a0a2a e05a8a 701c50', light: '92 76 88' },
  synthwave: { road: 'ff2a8a ff8a3c ffd84a ff2a8a', trip: true, rail: '2ae0ff b0f6ff', post: '3a1a80 2ae0ff', sky: '1a0a4a ff5aa0 5a1a80', light: '84 60 96' },
  glitch: { road: 'ff0044 00ffcc 1a1a2a 1a1a2a f8f8f8', lay: 'back', rail: '00ffcc b0ffee', post: '1a1a2a ff0044', sky: '101010 5a5a5a 202024', light: '70 70 70' },
  laser: { road: '20173c 2a1f4e', edge: 'ff1f55', rail: 'ff1f55 ffa0b8', post: '20173c ff1f55', sky: '14031c 6a1040 24062c' },
  nightclub: { road: 'ff2e9a 22d8f5 ffe22e 8a35ff', rail: '1c1436 4a3a80', post: '1c1436 ff2e9a', lay: 'straight', sky: '1a0638 8a2a9c 2c0c50' },
  highscore: { road: '12331f 1b5230', alt: '1b5230 2a7a48', rail: '3dff70 c4ffd4', post: '12331f 3dff70', lay: 'straight', sky: '02140c 146a48 052418' },
  motorway: { road: '3c4352 454d5d', alt: '5a6375 667085', rail: 'ff8c1a ffc78a', post: '6b7280 ff8c1a', line: 'ffffff', sky: '16121e b8642a 3a2420' },
  password: { road: 'ffb20f e08f00', alt: 'ffd45e ffb20f', rail: '4a3206 8a6418', post: '4a3206 ffb20f', lay: 'back', run: 2, sky: '081a1c 2a6a6c 0c2c30' },
  // snow
  bobsleigh: { road: 'd8eefb b0daf4', lay: 'straight', rail: 'e02838 ff8890', post: 'e02838 ffffff' },
  icicle: { road: 'ffffff a8c8ff 6a7af0 5a3ac0', trip: true, rail: 'c8f0ff ffffff', post: '5a3ac0 c8f0ff', sky: '4a5ad8 d8d8ff a8b0f0', light: '90 90 100' },
  everest: { road: 'ffcf2e 1f4fa8 d8303a fdfdfd 2fa05a', lay: 'straight', rail: '6a4a34 a87c58', post: '6a4a34 ffcf2e', sky: '0a3a9a a8d4f8 d0e4f8' },
  blackice: { road: '0e1420 1a2434', edge: '4a7ab0', rail: '8ac8f0 d8f0ff', post: '1a2434 8ac8f0', sky: '0a1226 4a6a98 1c2a48', light: '58 64 84' },
  snowball: { road: 'f4bcd4 ffe4ee', run: 2, rail: 'd84a80 ffa0c0', post: 'd84a80 ffffff', sky: 'f0a0c0 fff0e8 f8d0dc', light: '100 90 94' },
  skilift: { road: 'ffd21f ffe36a', rail: '2050c0 80a8ff', post: '2050c0 ffd21f' },
  whiteout: { road: 'dfe6ec c6d1db', run: 2, rail: 'e8402a ffa090', post: 'e8402a dfe6ec', sky: 'c8d2da eef2f4 dde4e8', light: '96 97 98' },
  penguins: { road: '1c2230 f6f8fa ff9a1c', lay: 'straight', run: 2, rail: 'ff9a1c ffd090', post: '1c2230 f6f8fa' },
  toboggan: { road: 'c4392a e4694c', rail: 'f0cd94 fff0d0', post: '7a4526 f0cd94', lay: 'slant', run: 2 },
  snowplough: { road: '66717f 717d8c', rail: 'ff7a00 ffb566', post: '4a525e ff7a00', lay: 'straight', line: 'ffd400', sky: '8a9eb4 dbe3ea c4d0dc', light: '88 93 100' },
  crevasse: { road: '155fc0 2f7fe0', edge: 'b4efff', rail: 'e2f8ff ffffff', post: '0e3f86 b4efff' },
  glacier: { road: 'f2fdff a5e8f2 35b4d0 14709c 0d3f6c', trip: true, rail: '0d3f6c 35b4d0', post: 'ffffff 0d3f6c', sky: '58c8dc eafcf4 c4eef0' },
  aurora: { road: '36f59a 27cdf5 8f58f8 f562cf', run: 3, rail: 'ded2ff ffffff', post: '2c2a5e ded2ff', sky: '050a2c 1f8a74 0c2a48', light: '48 56 86' },
  // beach
  pier: { road: 'c89058 a87040', lay: 'straight', rail: 'e6f0f4 ffffff', post: 'ffffff 3a8ab0', sky: '1c2a5a e89a7a 5a5a8a', light: '76 72 86' },
  lighthouse: { road: 'e02838 ffffff', lay: 'straight', run: 2, rail: '20304a 5a708c', post: 'ffffff e02838', sky: '0a1838 4a7098 1c3458', light: '56 62 82' },
  rockpool: { road: '76888a 94a6a4', edge: '2aa090', rail: 'f07a3c ffb890', post: '5a6a6a f07a3c' },
  lilo: { road: 'ffd21f 1fb8e0 ff5aa8', lay: 'back', run: 2, rail: 'ffffff ffe0f0', post: 'ff5aa8 ffffff' },
  wipeout: { road: '0a4a9a 1a8ad0 4ad0e0 c8fbf4 ffffff', trip: true, rail: 'ff7a1c ffb880', post: '0a4a9a ff7a1c' },
  rockpools: { road: '6a4a9a 8464b4', edge: 'f0b0d8', rail: '3ac8b0 a8f0e0', post: '6a4a9a f0b0d8', sky: 'c88ad0 ffe0e8 d8a8d8', light: '92 82 96' },
  twopence: { road: 'd8a030 f0c050 8a2a1c', lay: 'straight', rail: 'b82a5a f080a8', post: 'b82a5a ffd860', sky: '4a1a5a ff8ab0 8a3a7a', light: '82 68 84' },
  shipwreck: { road: '5a4638 6e5746', edge: '2a8a8a', rail: 'a8b8a0 dce4d0', post: '3a2c24 a8b8a0', sky: '4a5a68 a8b8b8 6a8088', light: '72 78 82' },
  donkeys: { road: 'e63946 fdf6e6 1d8fe0 ffcf2e', rail: '9a6236 cf9560', post: '9a6236 fdf6e6', lay: 'straight' },
  sandcastle: { road: 'f3cc78 e6b75c', rail: 'c93f55 f07f8e', post: 'e6b75c c93f55', lay: 'straight', run: 2, sky: 'f2684a ffdca2 e88a6a', light: '100 84 76' },
  jetski: { road: 'ffffff 12cfc0', rail: 'ff2482 ff94c2', post: 'ff2482 ffffff', lay: 'back' },
  coral: { road: 'ff705c ff8a72', edge: 'ffe189', rail: '7326b8 b27ae6', post: '7326b8 ff705c', sky: '064a78 2fb9c6 0a5c80', light: '68 92 100' },
  regatta: { road: '17703f 1f8650', alt: 'f4efdc e2dbc0', rail: 'cda228 f3d676', post: 'f4efdc 17703f', lay: 'straight', line: 'ffffff', sky: '7fa8d8 eef2f6 9cc4d8' },
  // castle
  dungeon: { road: '585264 6a6478', edge: 'e87a2a', rail: 'c8402a ff9068', post: '3a3444 c8402a', sky: '100c18 4a3040 1c1424', light: '50 46 56' },
  jester: { road: 'e8206a ffd21f 20a0e0', lay: 'slant', rail: 'f8f0e0 ffffff', post: 'e8206a ffd21f' },
  dragon: { road: '1f8a3a 7ac82a ffd23c ff6a1c c81f2a', trip: true, rail: '1a4a2a 4a8a50', post: '1a4a2a ffd23c', sky: '8a3a2a ffc880 c87a50', light: '92 80 74' },
  badjoke: { road: 'ff7ab8 fff0f6', lay: 'straight', rail: '7a2ac8 b88aec', post: '7a2ac8 ff7ab8' },
  moat: { road: '2a7ab8 4a9ad4', lay: 'back', rail: 'c8bca0 ece4cc', post: 'c8bca0 2a7ab8' },
  banquet: { road: 'b01c34 c8304a', edge: 'f4e0a0', rail: 'ffd24a fff0b0', post: 'b01c34 ffd24a' },
  ghosts: { road: 'dcd4e6 bcb2ce', run: 2, rail: '4a3a6a 8a78b0', post: '4a3a6a dcd4e6', sky: '2a2a4a 9a8ab0 504a78', light: '64 62 80' },
  relay: { road: 'ecdcb4 d6c08c', line: 'a02020', rail: '2a5a3a 6a9a70', post: 'a02020 ecdcb4' },
  joust: { road: '0a7050 f5e8c6', rail: 'd6a015 ffe07a', post: 'f5e8c6 0a7050', lay: 'slant', run: 2 },
  armoury: { road: 'b3becc 95a2b3', edge: '8f2020', rail: '7a1c1c b84a40', post: '4a5362 b3becc', run: 1, sky: '6f8296 dfe2e0 98a498', light: '90 91 95' },
  belfry: { road: 'b56a2a d58d48', edge: 'fbdc92', rail: '3d2a5c 7a5ca4', post: 'd9c8a4 b56a2a', sky: '3c2458 f3a27c 8a5a78', light: '88 74 84' },
  crypt: { road: '35443a 2a372f', edge: '7df55c', rail: 'b2a993 dcd4c0', post: '6c6658 b2a993', lay: 'straight', sky: '0a1120 2f5650 142a2c', light: '50 60 62' },
  crusade: { road: 'd32b2b f3ae2c 35854a 2a5cb0 6d3fa4 d32b2b', trip: true, rail: 'fbf0d8 ffffff', post: 'fbf0d8 d32b2b', sky: '5ab4f0 fff2c8 b8d48a' },
  // space
  slingshot: { road: '3ad88a 1fb070', rail: 'ffe04a fff6b0', post: '1f6a5a ffe04a', sky: '041a2a 1c6a6a 0c3a44', light: '72 84 84' },
  blackhole: { road: 'ffe8a0 ff8a2a c8203a 4a1040 0a0814', trip: true, rail: 'ffb84a ffe8b8', post: '4a1040 ffb84a', sky: '020208 2a1030 0a0614', light: '62 56 68' },
  meteor: { road: '4a2a2a 5c3636', edge: 'ff5a1c', rail: 'ffb03a ffe0a0', post: '3a2020 ff5a1c', sky: '1a0408 8a2a1c 3a0c10', light: '78 60 58' },
  escapepod: { road: 'ffffff ffffff e02020', lay: 'straight', rail: '3a4050 7a849a', post: 'e02020 ffffff', sky: '0c1c3a 4a80b8 1c3c68', light: '78 84 96' },
  asteroids: { road: '1c1c28 2c2c3e', edge: 'c8d8f0', lay: 'straight', rail: 'e8f0ff ffffff', post: '1c1c28 e8f0ff', sky: '000004 1a1a2a 08080e', light: '68 68 74' },
  satellite: { road: '2a4ad0 4468ec', lay: 'straight', line: 'c8e0ff', rail: 'd8dee8 ffffff', post: '8a94a8 d8dee8', sky: '2a60c0 c8e8ff 88b8e8' },
  solarsystem: { road: 'ffd040 e87a30 4a90e0 c85030 e8c090 d8b060 80d0e0 3a60d0', lay: 'straight', run: 3, rail: 'ffffff ffffff', post: '3a2a80 ffd040', sky: '0a0830 3a2a80 181450', light: '76 74 94' },
  lightyears: { road: 'ff5ad0 ffb0e8', run: 2, rail: '5af0ff c8fbff', post: '4a1a7a 5af0ff', sky: '1a0a3a 4ab0d0 1c4a78', light: '78 80 96' },
  comet: { road: 'ffffff 94ecff 3c84ff 4a2cc0 22105e', trip: true, rail: 'c4f6ff ffffff', post: '4a2cc0 c4f6ff', sky: '070a28 2c3f9c 10164a', light: '70 74 100' },
  moonbase: { road: 'd3d7de b8bdc8', rail: 'ff5530 ffa08a', post: '80869a ffffff', lay: 'straight', run: 2, sky: '04050e 2a3056 0c0f22', light: '72 74 84' },
  wormhole: { road: 'b21cff 14dccb', rail: '260a48 6a38a0', post: '260a48 14dccb', lay: 'slant', sky: '2c0a4c d23c98 5c1468', light: '88 68 96' },
  launchpad: { road: 'ffca08 2f3138', rail: 'd9dfe7 ffffff', post: 'c43a2c d9dfe7', lay: 'slant', sky: '4a9ce0 ffe0b8 88b4cc' },
  saturn: { road: 'edd5a8 cda872 a57d50 cda872 f8ecd2', rail: '7a55ee b8a0ff', post: 'a57d50 7a55ee', lay: 'straight', sky: '1c1030 b07a4c 4a2c3c', light: '92 80 84' },
  // jungle
  ruins: { road: 'b8b090 cac4a8', lay: 'straight', run: 2, edge: '6a9a4a', rail: '2a8a6a 7ac8a8', post: '8a8468 2a8a6a' },
  rapids: { road: '1a9ad8 5ac4f0 d8f6ff', rail: 'f0e0b0 fff6d8', post: '8a6a3a f0e0b0' },
  expedition: { road: '2a9a3a c8d84a e8a02a 9a5a30 5a3a6a', trip: true, rail: 'f4e8c8 ffffff', post: '7a4a28 f4e8c8', sky: '1f8ad8 fff0bc 8ecdb0' },
  mudslide: { road: '5a3a22 70492c', rail: 'f0d23c fff0a0', post: '3a2616 f0d23c', sky: '7a8a80 d8dcc8 a0aa90', light: '82 82 78' },
  parrots: { road: 'e8202a ffd21f 1f6ae0 1fa84a', lay: 'slant', rail: 'f8f4e8 ffffff', post: '7a4a28 e8202a' },
  vines: { road: '1a6a4a 24845e', edge: 'c8f04a', rail: 'e85ab0 ffb0dc', post: '1a4a34 c8f04a', sky: '1c5a5a a8e0b0 4a9a80', light: '82 94 86' },
  anthill: { road: 'd86a2a e88a4a', edge: '5a2412', rail: '3a2218 7a5038', post: '3a2218 d86a2a', sky: 'd84a2a ffd0a0 e09060', light: '96 80 70' },
  explorers: { road: 'f8f0d0 e0b850 2a8a7a 1a4a6a 6a2a6a', trip: true, rail: 'c83a2a ff9a80', post: '7a4a28 c83a2a', sky: '4a2a6a f0a0a0 8a5a80', light: '82 74 86' },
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
