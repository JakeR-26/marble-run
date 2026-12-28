import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINISHES, HATS, PATTERNS, TRAILS, makeSkin, randomLook, sanitizeLook } from '../src/render/skins.ts';
import { hatModels } from '../src/render/hats.ts';

const box = new Map<string, string>(); (globalThis as any).localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); } };
const { loadProfile, openWallet } = await import('../src/ui/store.ts');

test('a race pays once, also after a reload; unlocking takes the price and sticks', () => {
  box.clear(); const w = openWallet(), hat = HATS.find((h) => h.cost === 30)!; assert.equal(w.points, 0); assert.ok(w.has(HATS[1])); assert.ok(!w.has(hat)); assert.equal(w.buy(hat), false);
  w.bank('A,1', 15); w.bank('A,1', 15); assert.equal(w.points, 15); const again = openWallet(); again.bank('A,1', 15); again.bank('A,2', 30); assert.equal(again.points, 45);
  assert.equal(w.buy(hat), true, 'sees what the other tab earned'); assert.equal(w.points, 15); assert.equal(w.buy(hat), true, 'already theirs'); assert.equal(w.points, 15); assert.ok(openWallet().has(hat));
  box.set('marble-run/wallet', '{"points":-5,"owned":7}'); assert.equal(openWallet().points, 0);
});

test('newcomers and Surprise me only get what they own', () => {
  const list = { pattern: PATTERNS, finish: FINISHES, trail: TRAILS, hat: HATS } as const;
  for (let i = 0; i < 300; i++) { box.clear(); const l = loadProfile().look; assert.equal(l.size, 'medium'); for (const k of ['pattern', 'finish', 'trail', 'hat'] as const) assert.ok(!list[k].find((e) => e.id === l[k])!.cost, k + ' ' + l[k]); }
});

test('no item is listed twice, and the free ones come first', () => {
  for (const l of [PATTERNS, FINISHES, TRAILS, HATS] as const) { assert.equal(new Set(l.map((e) => e.id)).size, l.length); assert.equal(new Set(l.map((e) => e.label)).size, l.length); for (let i = 1; i < l.length; i++) assert.ok((l[i - 1].cost ?? 0) <= (l[i].cost ?? 0), l[i].id); }
});

test('every item can be painted, modelled and sent; old looks still load', () => {
  for (const p of PATTERNS) for (const v of makeSkin({ ...randomLook(3), pattern: p.id }, 16).pixels) assert.ok(Number.isFinite(v));
  for (const f of FINISHES) makeSkin({ ...randomLook(3), finish: f.id }, 16);
  const m = hatModels(); for (const x of HATS) { assert.equal(sanitizeLook({ hat: x.id }).hat, x.id); if (x.id === 'none') continue; const g = m.models[m.index(x.id)]; assert.ok(g.idx.length > 0 && g.idx.length < 1500, x.id + ' ' + g.idx.length / 3); for (const v of g.pos) assert.ok(Number.isFinite(v)); }
  assert.equal(sanitizeLook({ a: '#ffffff', pattern: 'dots' }).size, 'medium');
});
