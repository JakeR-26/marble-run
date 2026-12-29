import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, Controls, DEFAULTS, PadReader, combine, familyOf, inputOf, keyName, padName, sanitizeBinds, tokenOf } from '../src/ui/controls.ts';
import { cost } from '../src/ui/navigate.ts';
import { IN_BOOST, IN_BRAKE, IN_DASH, IN_EASE, IN_HOP, IN_LEFT, IN_RESET, IN_RIGHT } from '../src/types.ts';

const open = (v?: unknown) => { const box = { v }; return { box, c: new Controls({ load: () => box.v, save: (x) => { box.v = JSON.parse(JSON.stringify(x)); } }) }; };
const pad = (down: Record<number, number> = {}, axes = [0, 0, 0, 0]) => ({ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: (down[i] ?? 0) > 0.1, touched: false, value: down[i] ?? 0 })) });
const SIDES = IN_LEFT | IN_RIGHT;

test('no key and no button has two jobs to begin with', () => { for (const d of ['keys', 'pad'] as const) { const l = ACTIONS.flatMap((a) => DEFAULTS[d][a]).filter(Boolean); assert.equal(new Set(l).size, l.length); assert.deepEqual(sanitizeBinds(d, DEFAULTS[d]), DEFAULTS[d]); } });

test('keys drive the marble as before; opposites cancel, a dash brings its direction', () => {
  const { c } = open(), k = (...l: string[]) => combine(c.keyBits(l), 0, 0);
  assert.equal(k('KeyA'), IN_LEFT); assert.equal(k('ArrowRight', 'Space'), IN_RIGHT | IN_HOP); assert.equal(k('KeyA', 'KeyD'), 0); assert.equal(k('KeyW', 'KeyS'), 0); assert.equal(k('KeyR'), IN_RESET);
  assert.equal(k('KeyQ', 'KeyD'), IN_DASH | IN_LEFT); assert.equal(k('KeyE'), IN_DASH | IN_RIGHT); assert.equal(k('KeyQ', 'KeyE'), 0); assert.equal(k('KeyA', 'ArrowLeft'), IN_LEFT); assert.equal(k('Digit1', 'KeyZ'), 0);
});

test('the usual controller buttons', () => {
  const { c } = open(), r = new PadReader(), now = (d: Record<number, number>, axes?: number[]) => { r.read([pad(d, axes)]); return combine(0, c.padBits(r), 0); }; now({});
  assert.equal(now({ 14: 1 }), IN_LEFT); assert.equal(now({ 15: 1 }), IN_RIGHT); assert.equal(now({ 13: 1 }), IN_BRAKE); assert.equal(now({ 12: 1 }), IN_BOOST); assert.equal(now({ 0: 1 }), IN_HOP); assert.equal(now({ 3: 1 }), IN_RESET);
  for (const b of [6, 2]) assert.equal(now({ [b]: 1 }), IN_DASH | IN_LEFT); for (const b of [7, 1]) assert.equal(now({ [b]: 1 }), IN_DASH | IN_RIGHT);
  assert.equal(now({ 6: 0.3 }), 0, 'a finger resting on a trigger'); assert.equal(now({}, [0.15, 0, 0, 0]), 0, 'a worn stick'); assert.equal(now({}, [1, 0, 0, 0]), IN_RIGHT);
  const half = now({}, [-0.5, 0, 0, 0]); assert.equal(half & SIDES, IN_LEFT); assert.ok(half >> IN_EASE > 0, 'gently'); assert.equal(now({ 6: 1 }, [0.5, 0, 0, 0]), IN_DASH | IN_LEFT, 'a dash is never held back');
});

test('two things steering at once never read as a reset', () => {
  const { c } = open(), r = new PadReader(); r.read([pad()]); r.read([pad({}, [0.5, 0, 0, 0])]); const p = c.padBits(r), ease = 3 << IN_EASE;
  assert.equal(combine(IN_LEFT, p, 0), IN_LEFT); assert.equal(combine(IN_LEFT, 0, IN_RIGHT | ease), IN_LEFT); assert.equal(combine(0, p, IN_LEFT | ease), p); assert.equal(combine(0, 0, IN_LEFT | ease), IN_LEFT | ease); assert.equal(combine(IN_LEFT, 0, IN_RESET) & SIDES, IN_RESET, 'the button on the screen still resets');
});

test('an axis stuck at one end does not steer, and a controller that goes away lets go', () => {
  const { c } = open(), r = new PadReader(); r.read([pad({}, [-1, 0, 0, 3.28])]); assert.equal(c.padBits(r), 0); r.read([pad({}, [-1, 0, 0, 3.28])]); assert.equal(c.padBits(r), 0);
  r.read([null, pad()]); r.read([null, pad({ 0: 1 })]); assert.equal(c.padBits(r), IN_HOP); assert.equal(r.read([null, null]), false); assert.equal(c.padBits(r), 0);
});

test('a new key is kept; one that was taken changes places', () => {
  const { box, c } = open(); assert.equal(c.set('keys', 'hop', 0, 'KeyJ'), null); assert.equal(c.action('KeyJ'), 'hop'); assert.equal(c.action('Space'), undefined);
  assert.equal(c.set('keys', 'hop', 0, 'KeyQ'), 'dashLeft'); assert.equal(c.action('KeyJ'), 'dashLeft'); assert.equal(c.set('keys', 'left', 0, 'ArrowLeft'), null); assert.deepEqual(c.keys.left, ['ArrowLeft', 'KeyA']);
  c.set('keys', 'boost', 0, ''); c.set('keys', 'reset', 0, 'Escape'); assert.equal(c.action('KeyR'), 'reset', 'Escape is taken'); c.set('pad', 'hop', 1, 'a3-');
  const again = open(box.v).c; assert.deepEqual(again.keys, c.keys); assert.deepEqual(again.pad, c.pad); assert.equal(again.keys.boost[0], ''); again.reset('keys'); assert.deepEqual(again.keys, DEFAULTS.keys); assert.equal(again.pad.hop[1], 'a3-');
});

test('damaged settings do no harm, and actions added later get their usual key if it is free', () => {
  for (const v of [null, 7, 'x', [], { left: 3, hop: [{}, 9] }]) assert.equal(Object.keys(sanitizeBinds('keys', v)).length, ACTIONS.length);
  const b = sanitizeBinds('keys', { left: ['KeyR', 'KeyR'], junk: ['KeyP', ''] }); assert.deepEqual(b.left, ['KeyR', '']); assert.equal(b.reset[0], ''); assert.equal(b.hop[0], 'Space'); assert.ok(!('junk' in b)); assert.deepEqual(sanitizeBinds('pad', { hop: ['b99', 'a0'] }).hop, ['', '']);
});

test('names', () => {
  for (const t of ['b0', 'b16', 'a0-', 'a3+']) assert.equal(tokenOf(inputOf(t)), t);
  assert.equal(keyName('KeyQ'), 'Q'); assert.equal(keyName('Digit4'), '4'); assert.equal(keyName('Numpad4'), 'Num 4'); assert.equal(keyName('KeyQ', new Map([['KeyQ', 'a']])), 'A'); assert.equal(keyName('ShiftLeft'), 'Left Shift'); assert.equal(keyName('PageUp'), 'Page Up');
  assert.equal(padName('b0', familyOf('Xbox 360 Controller (XInput STANDARD GAMEPAD)')), 'A'); assert.equal(padName('b0', familyOf('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)')), 'Cross'); assert.equal(padName('b0', familyOf('057e-2009-Pro Controller')), 'B'); assert.equal(padName('b14', 'xbox'), 'D-pad left'); assert.equal(padName('a0-', 'xbox'), 'Left stick left');
});

test('the focus goes to what lies that way', () => {
  const at = (x: number, y: number) => ({ left: x, right: x + 80, top: y, bottom: y + 30 }), a = at(0, 0); assert.equal(cost(a, at(0, 40), 'up'), -1); assert.equal(cost(a, at(100, 0), 'down'), -1);
  assert.ok(cost(a, at(0, 80), 'down') < cost(a, at(100, 40), 'down'), 'straight ahead first'); assert.ok(cost(a, at(0, 40), 'down') < cost(a, at(0, 80), 'down'));
});
