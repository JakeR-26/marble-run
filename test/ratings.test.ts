import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Ratings, packRatings, unpackRatings } from '../src/game/ratings.ts';
import type { Sheet } from '../src/game/ratings.ts';

const store = () => { let v = 'null'; return { load: () => JSON.parse(v), save: (x: unknown) => { v = JSON.stringify(x); } }; };
const sheet = (k: number, stars: Record<string, number>, n = 1): Sheet => ({ id: String(k).padStart(12, 'a'), n, stars });

test('one vote each, the last one counts, and it is still there after a reload', () => {
  const box = store(), a = new Ratings(box); assert.equal(a.mine('toybox'), 0); assert.deepEqual(a.of('toybox'), { mean: 0, count: 0 });
  a.rate('toybox', 2); a.rate('toybox', 5); assert.equal(a.rate('toybox', 5), null); for (const bad of [0, 6, 2.5, NaN]) assert.equal(a.rate('toybox', bad), null);
  a.merge([sheet(1, { toybox: 2 })]); const b = new Ratings(box); assert.equal(b.mine('toybox'), 5); assert.deepEqual(b.of('toybox'), { mean: 3.5, count: 2 });
  b.rate('candy', 4); a.rate('volcano', 1); assert.equal(a.mine('candy'), 4, 'sees what the other tab saved');
});

test('newer sheets replace older ones, never the other way round, and nobody else can change mine', () => {
  const a = new Ratings(), mine = a.rate('toybox', 4)!; a.merge([sheet(1, { toybox: 1 }, 3)]);
  assert.equal(a.merge([sheet(1, { toybox: 5 }, 2)]).length, 0); assert.equal(a.merge([{ ...mine, n: 99, stars: { toybox: 1 } }]).length, 0); assert.equal(a.of('toybox').mean, 2.5);
  assert.equal(a.missing(a.have()).length, 0); assert.equal(a.missing({ [mine.id]: 1 }).length, 1);
});

test('a single five does not outrank many good marks', () => {
  const a = new Ratings(); a.merge(Array.from({ length: 12 }, (_, i) => sheet(i, { good: i % 3 ? 5 : 4, poor: 1 }))); a.rate('once', 5);
  assert.ok(a.rank('good') > a.rank('once')); assert.ok(a.rank('once') > a.rank('poor')); assert.ok(a.rank('poor') > a.rank('never')); });

test('a full book fits into messages, and rubbish is dropped', () => {
  const stars = Object.fromEntries(Array.from({ length: 150 }, (_, i) => ['track' + i, (i % 5) + 1])), a = new Ratings(); a.merge(Array.from({ length: 320 }, (_, i) => sheet(i, stars))); assert.equal(Object.keys(a.have()).length, 300);
  const msgs = packRatings(7, a.missing({}), a.have()), b = new Ratings(); assert.ok(msgs.length < 40); for (const m of msgs) { assert.ok(m.length < 60000); b.merge(unpackRatings(m)!.sheets); } assert.deepEqual(b.of('track3'), { mean: 4, count: 300 }); assert.deepEqual(unpackRatings(msgs[0])!.have, Object.assign(Object.create(null), a.have()));
  const enc = (v: unknown) => new Uint8Array([7, ...new TextEncoder().encode(typeof v === 'string' ? v : JSON.stringify(v))]);
  for (const v of ['x', '[]', 'null']) assert.equal(unpackRatings(enc(v)), null);
  assert.deepEqual(unpackRatings(enc({ have: { bad: 1, aaaaaaaaaaaa: -1 }, sheets: [null, 4, sheet(1, { a: 6 }), sheet(1, { a: 1 }, 0), { id: 'x', n: 1, stars: { a: 1 } }, sheet(2, { a: 3, 'b c': 2 })] }))!.sheets.map((s) => [s.id, { ...s.stars }]), [[sheet(2, {}).id, { a: 3 }]]);
});
