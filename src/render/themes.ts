import type { SceneTheme, ThemeId, Vec3 } from '../types.ts';

export type RGB = [number, number, number]; // 0..255
export interface Palette {
  main: [RGB, RGB]; alt: [RGB, RGB]; wood: [RGB, RGB]; metal: [RGB, RGB]; glass: [RGB, RGB]; // surface bands
  under: RGB; rail: RGB; railCap: RGB;
  danger: [RGB, RGB]; // dashed lip of an open edge
  turn: [RGB, RGB]; pad: [RGB, RGB]; post: [RGB, RGB];
  peg: RGB; pegCap: RGB; bumper: RGB; bumperCap: RGB; arm: RGB; armTip: RGB; ball: RGB; ballBand: RGB;
  sunTint: Vec3; skyTint: Vec3; // light colours baked into everything
}
const h = (s: string): RGB => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
const f = (s: string): Vec3 => h(s).map((c) => c / 255) as Vec3;
const unit = (x: number, y: number, z: number): Vec3 => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };

export const THEMES: Record<ThemeId, SceneTheme> = {
  toybox: { skyTop: f('ffe9c4'), skyHorizon: f('ffdba6'), skyBottom: f('d9a066'), fog: f('ffdba6'), fogNear: 120, fogFar: 300, sun: unit(0.5, 0.75, -0.38), ambient: 0.62 },
  candy: { skyTop: f('7fd0f5'), skyHorizon: f('ffe3ee'), skyBottom: f('ffd0e0'), fog: f('ffe3ee'), fogNear: 110, fogFar: 270, sun: unit(-0.45, 0.8, 0.35), ambient: 0.68 },
  volcano: { skyTop: f('2f93e6'), skyHorizon: f('d3eef2'), skyBottom: f('b6e4ea'), fog: f('d3eef2'), fogNear: 150, fogFar: 380, sun: unit(0.62, 0.66, 0.3), ambient: 0.6 },
  sky: { skyTop: f('2b86e6'), skyHorizon: f('c4ecff'), skyBottom: f('eefaff'), fog: f('c4ecff'), fogNear: 120, fogFar: 310, sun: unit(0.4, 0.8, 0.42), ambient: 0.78 },
  neon: { skyTop: f('0b1030'), skyHorizon: f('2c3a78'), skyBottom: f('0d1330'), fog: f('222e63'), fogNear: 90, fogFar: 280, sun: unit(-0.35, 0.86, -0.36), ambient: 0.66 },
  snow: { skyTop: f('1c6fe6'), skyHorizon: f('ffe4d6'), skyBottom: f('dfe8ff'), fog: f('f3e6ea'), fogNear: 140, fogFar: 330, sun: unit(-0.55, 0.68, 0.4), ambient: 0.74 },
  beach: { skyTop: f('0c8fee'), skyHorizon: f('fff6de'), skyBottom: f('22aee0'), fog: f('b9e6e6'), fogNear: 130, fogFar: 330, sun: unit(0.5, 0.78, 0.36), ambient: 0.66 },
  castle: { skyTop: f('3a98f2'), skyHorizon: f('ffeccf'), skyBottom: f('86c97c'), fog: f('dfe8c0'), fogNear: 155, fogFar: 340, sun: unit(0.55, 0.62, -0.5), ambient: 0.66 },
  space: { skyTop: f('0d5a8c'), skyHorizon: f('35bfb4'), skyBottom: f('0e6a94'), fog: f('27a3ab'), fogNear: 190, fogFar: 380, sun: unit(0.42, 0.66, -0.55), ambient: 0.74 },
  jungle: { skyTop: f('35a595'), skyHorizon: f('e4f3b4'), skyBottom: f('8cc56a'), fog: f('d6ecaa'), fogNear: 85, fogFar: 280, sun: unit(0.42, 0.72, -0.45), ambient: 0.7 },
};

const base = {
  wood: [h('e2ab68'), h('cf9450')] as [RGB, RGB], metal: [h('c3ccd6'), h('a9b5c2')] as [RGB, RGB], glass: [h('9fe3f5'), h('72cbe8')] as [RGB, RGB],
  danger: [h('ee2d36'), h('fff8ee')] as [RGB, RGB], turn: [h('ffd21f'), h('2b2f3a')] as [RGB, RGB], pad: [h('ff7a14'), h('fff27a')] as [RGB, RGB],
  sunTint: [1.1, 1.04, 0.94] as Vec3, skyTint: [0.92, 0.97, 1.08] as Vec3,
};
export const PALETTES: Record<ThemeId, Palette> = {
  toybox: { ...base, main: [h('2f97e3'), h('56b4f2')], alt: [h('43b85c'), h('6cd07d')], turn: [h('ffd21f'), h('2456a8')], under: h('1f63a8'), rail: h('ffc52e'), railCap: h('ffe07a'), post: [h('e9483f'), h('ffc52e')],
    peg: h('e9483f'), pegCap: h('ff8076'), bumper: h('ff9d1c'), bumperCap: h('fff1cf'), arm: h('43b85c'), armTip: h('ffd447'), ball: h('e9483f'), ballBand: h('fff1cf'), skyTint: [1.0, 0.97, 0.95] },
  candy: { ...base, main: [h('ff8fb6'), h('ffb3cd')], alt: [h('a585e8'), h('c2a8f5')], under: h('c25a86'), rail: h('fff3e2'), railCap: h('ffffff'), post: [h('fff6f0'), h('f0465e')], turn: [h('fff2a8'), h('8b3d2c')],
    peg: h('56cfb0'), pegCap: h('b9f5e3'), bumper: h('8b5cf0'), bumperCap: h('ffe27a'), arm: h('f0465e'), armTip: h('fff6f0'), ball: h('8a4a2f'), ballBand: h('ff9fc4'), skyTint: [1.02, 0.94, 1.04] },
  volcano: { ...base, main: [h('16b3ab'), h('45cfc4')], alt: [h('f0a326'), h('ffc255')], turn: [h('ffd21f'), h('9c3d1c')], under: h('0c6f74'), rail: h('f3d9a2'), railCap: h('fff0cc'), post: [h('a96b38'), h('8a5229')],
    peg: h('f3d9a2'), pegCap: h('fff4d8'), bumper: h('ee5a24'), bumperCap: h('ffd447'), arm: h('a96b38'), armTip: h('ee5a24'), ball: h('6b5a55'), ballBand: h('ff8a2a'), sunTint: [1.14, 1.02, 0.86] },
  sky: { ...base, main: [h('ffb91f'), h('ffd257')], alt: [h('f2704f'), h('ff9478')], under: h('cc7a12'), rail: h('ffffff'), railCap: h('ffffff'), post: [h('ffffff'), h('f2704f')], turn: [h('ffffff'), h('2456a8')], pad: [h('1f6fe0'), h('9ff4ff')],
    peg: h('2f86ea'), pegCap: h('a5d4ff'), bumper: h('f2504f'), bumperCap: h('ffffff'), arm: h('f2704f'), armTip: h('ffffff'), ball: h('2f86ea'), ballBand: h('ffffff') },
  neon: { ...base, main: [h('d5e1fb'), h('a9bdec')], alt: [h('a8f0d8'), h('74d9bd')], under: h('27336e'), rail: h('19c8ee'), railCap: h('a8f6ff'), post: [h('3a478f'), h('5668c0')], danger: [h('ff2e74'), h('ffe3ee')], turn: [h('ffd21f'), h('3a2a6b')],
    peg: h('ffc52e'), pegCap: h('fff0b0'), bumper: h('ff4a86'), bumperCap: h('ffe3ee'), arm: h('19c8ee'), armTip: h('ffffff'), ball: h('ffb02e'), ballBand: h('ff4a86'), sunTint: [1.0, 1.0, 1.04], skyTint: [0.94, 0.97, 1.1] },
  snow: { ...base, main: [h('0c9f5c'), h('3cc07f')], alt: [h('ff7a1c'), h('ff9d4a')], glass: [h('a8e4f7'), h('7fcdec')], under: h('0a6440'), rail: h('ffffff'), railCap: h('ffffff'), post: [h('8f5530'), h('ffffff')], turn: [h('ffffff'), h('1d3c8f')], pad: [h('1f6fe0'), h('b8fff4')],
    peg: h('2b5fd6'), pegCap: h('ffffff'), bumper: h('e2363f'), bumperCap: h('ffffff'), arm: h('2b5fd6'), armTip: h('ffd447'), ball: h('ffffff'), ballBand: h('e2363f'), sunTint: [1.12, 1.02, 0.94], skyTint: [0.9, 0.97, 1.14] },
  beach: { ...base, main: [h('22459c'), h('3a63c4')], alt: [h('f0527f'), h('ff7ea0')], wood: [h('d9b48a'), h('c79c70')], under: h('16296b'), rail: h('ffffff'), railCap: h('ffffff'), post: [h('ffffff'), h('e8404a')], turn: [h('ffd21f'), h('16296b')],
    peg: h('ffc72e'), pegCap: h('fff4cf'), bumper: h('ff7a3d'), bumperCap: h('fff4e0'), arm: h('18a7b5'), armTip: h('ffffff'), ball: h('e8404a'), ballBand: h('ffffff'), sunTint: [1.14, 1.06, 0.92], skyTint: [0.96, 0.98, 1.04] },
  castle: { ...base, main: [h('7038c4'), h('9059e0')], alt: [h('e98a17'), h('f8ab45')], under: h('3f1f78'), rail: h('fdeecb'), railCap: h('ffcb3d'), post: [h('e9dcc3'), h('c9b697')], turn: [h('ffe58a'), h('3f1f78')], pad: [h('17a2c4'), h('d9fbff')],
    peg: h('e9dcc3'), pegCap: h('d23a4a'), bumper: h('d23a4a'), bumperCap: h('ffe58a'), arm: h('8a5a33'), armTip: h('d3dae2'), ball: h('5a6274'), ballBand: h('f3c63a'), sunTint: [1.16, 1.05, 0.9], skyTint: [1.02, 0.99, 1.0] },
  space: { ...base, main: [h('ff8a2b'), h('ffa95a')], alt: [h('ffeaa2'), h('ffcf52')], under: h('b8501a'), rail: h('fff3d9'), railCap: h('ffffff'), post: [h('fff3d9'), h('f0504a')], turn: [h('ffd21f'), h('123f5e')], pad: [h('2456d8'), h('9ff4ff')],
    peg: h('fff3d9'), pegCap: h('f0504a'), bumper: h('ec3f6c'), bumperCap: h('fff3d9'), arm: h('d8dee6'), armTip: h('f0504a'), ball: h('8f86a8'), ballBand: h('ffd24a'), sunTint: [1.5, 1.4, 1.2], skyTint: [1.0, 1.0, 1.02] },
  jungle: { ...base, main: [h('ffba18'), h('ffd84a')], wood: [h('f4c46c'), h('e3a748')], alt: [h('2b8fea'), h('58adf5')], under: h('b87410'), rail: h('ee4436'), railCap: h('ff8a74'), post: [h('8a5a34'), h('a97444')], turn: [h('ffffff'), h('1d4fa0')], pad: [h('e83fa0'), h('ffd9f0')],
    peg: h('ee4436'), pegCap: h('ffd9a0'), bumper: h('e83fa0'), bumperCap: h('fff1cf'), arm: h('8a5a34'), armTip: h('ee4436'), ball: h('a8a08c'), ballBand: h('5cae3c'), sunTint: [1.7, 1.45, 1.05], skyTint: [1.03, 1.0, 0.95] },
};
