import assert from 'node:assert/strict';
import test from 'node:test';
import { HOST_ID } from '../src/types.ts';
import type { NetConfig } from '../src/net/config.ts';
import { CODE_ALPHABET, makeCode } from '../src/net/codes.ts';
import { applyQuery, ICE_SERVERS } from '../src/net/config.ts';
import * as F from '../src/net/frame.ts';
import { createLoopback, createTransportClient, createTransportHost, MSG, normalizeCode } from '../src/net/index.ts';

const bytes = (...b: number[]): Uint8Array => new Uint8Array(b);
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

test('codes: shape, alphabet, tolerant input', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const c = makeCode();
    assert.equal(c.length, 5);
    for (const ch of c) assert.ok(CODE_ALPHABET.includes(ch));
    assert.equal(normalizeCode(c), c);
    seen.add(c);
  }
  assert.ok(seen.size > 1990);
  assert.equal(normalizeCode(' k7-r q2 '), 'K7RQ2');
  assert.equal(normalizeCode('k7rq'), null);
  assert.equal(normalizeCode('k7rq22'), null);
  assert.equal(normalizeCode('KORQ2'), null); // letter O is never used
  assert.equal(normalizeCode(''), null);
  assert.equal(normalizeCode(undefined as unknown as string), null);
});

test('framing: round trip, payload starts at byte 0, junk is refused', () => {
  const f = F.encode(F.K_DATA, bytes(1, 2, 3, 4))!;
  const wire = f.slice().buffer; // what a data channel would hand over
  assert.equal(F.kindOf(wire, F.MAX_RELIABLE), F.K_DATA);
  const p = F.payloadOf(wire);
  assert.deepEqual([...p], [1, 2, 3, 4]);
  assert.equal(p.byteOffset, 0);
  assert.equal(F.kindOf('text', 100), -1);
  assert.equal(F.kindOf(null, 100), -1);
  assert.equal(F.kindOf(new ArrayBuffer(0), 100), -1);
  assert.equal(F.kindOf(new ArrayBuffer(102), 100), -1);
  assert.equal(F.kindOf(new ArrayBuffer(101), 100), F.K_DATA);
  assert.equal(F.kindOf(bytes(1, 250).buffer, 100), -1);
  assert.equal(F.encode(F.K_DATA, new Uint8Array(F.MAX_UNRELIABLE + 1), F.MAX_UNRELIABLE), null);
  assert.ok(F.encode(F.K_DATA, new Uint8Array(F.MAX_RELIABLE)));
});

test('framing: ping stamps survive clock wrap and reject nonsense', () => {
  assert.equal(F.sinceStamp(F.encodeStamp(1000).slice(), 1042), 42);
  assert.equal(F.sinceStamp(F.encodeStamp(2 ** 32 - 10).slice(), 2 ** 32 + 15), 25);
  assert.equal(F.sinceStamp(F.encodeStamp(5000).slice(), 1000), -1);
  assert.equal(F.sinceStamp(bytes(1, 2), 1000), -1);
  assert.equal(F.smoothRtt(-1, 80), 80);
  assert.equal(F.smoothRtt(80, 180), 100);
});

test('query overrides, and the public default list', () => {
  const cfg = (): NetConfig => ({ peerjs: {}, nostr: null, ice: ICE_SERVERS, fallbackAfterMs: 1 });
  let c = cfg(); applyQuery('?signal=localhost:9123&relay=ws://localhost:7000', c);
  assert.deepEqual(c.peerjs, { host: 'localhost', port: 9123, path: '/', secure: false });
  assert.deepEqual(c.nostr, ['ws://localhost:7000']);
  c = cfg(); applyQuery('?signal=off&relay=off', c);
  assert.equal(c.peerjs, false); assert.equal(c.nostr, false);
  c = cfg(); applyQuery('?signal=bad host/&relay=javascript:1', c);
  assert.deepEqual(c, cfg());
  c = cfg(); applyQuery('?signal=peer.example.com', c);
  assert.deepEqual(c.peerjs, { host: 'peer.example.com', port: 443, path: '/', secure: true });
});

test('without WebRTC both factories reject with a sentence', async () => {
  await assert.rejects(createTransportHost(), { message: MSG.noWebRtc });
  await assert.rejects(createTransportClient('K7RQ2'), { message: MSG.noWebRtc });
  await assert.rejects(createTransportClient('nope'), { message: MSG.badCode });
});

test('loopback: manual clock, latency, both directions, copies', () => {
  const host = createLoopback({ latency: 50, manual: true });
  const log: string[] = [];
  host.onJoin = (p) => { log.push(`join ${p}`); host.send(p, bytes(9), true); };
  host.onMessage = (p, d) => log.push(`${p}:${[...d]}`);
  host.onLeave = (p) => log.push(`leave ${p}`);
  const c = host.connect();
  c.onMessage = (p, d) => log.push(`client<${p}:${[...d]}`);
  c.onClosed = (m) => log.push(m);
  const d = bytes(1, 2);
  c.send(null, d, true);
  d[0] = 77; // the sender reuses its buffer
  assert.deepEqual(log, []);
  host.advance(49); assert.deepEqual(log, []);
  host.advance(1); assert.deepEqual(log, ['join p1', 'p1:1,2']);
  host.advance(50); assert.equal(log.at(-1), `client<${HOST_ID}:9`);
  assert.equal(c.rtt(HOST_ID), 100); assert.equal(host.rtt('p1'), 100); assert.equal(host.rtt('x'), -1);
  c.close(); c.close();
  host.advance(50); assert.equal(log.at(-1), 'leave p1');
  assert.equal(log.length, 4); // closing yourself does not call your own onClosed
});

test('loopback: reliable stays ordered and complete, unreliable drops and reorders, seed decides', () => {
  const run = (seed: number): [number[], number[]] => {
    const host = createLoopback({ latency: 30, jitter: 40, loss: 0.2, seed, manual: true });
    const c = host.connect();
    const rel: number[] = [], fast: number[] = [];
    c.onMessage = (_, d) => (d[0] ? rel : fast).push(d[1]!);
    host.advance(200);
    for (let i = 0; i < 200; i++) { host.send(null, bytes(1, i), true); host.send(null, bytes(0, i), false); host.advance(5); }
    host.advance(1000);
    return [rel, fast];
  };
  const [rel, fast] = run(7);
  assert.deepEqual(rel, Array.from({ length: 200 }, (_, i) => i));
  assert.ok(fast.length > 130 && fast.length < 185, `${fast.length}`);
  assert.ok(fast.some((v, i) => i > 0 && v < fast[i - 1]!), 'some reordering');
  assert.deepEqual(run(7), [rel, fast]);
  assert.notDeepEqual(run(8)[1], fast);
});

test('loopback: 11 clients fit, the 12th client is told the room is full, a leaver frees the seat, kick, host close', () => {
  const host = createLoopback({ manual: true });
  const joined: string[] = [], left: string[] = [];
  host.onJoin = (p) => joined.push(p); host.onLeave = (p) => left.push(p);
  const said: string[] = [];
  const cs = Array.from({ length: 12 }, () => { const c = host.connect(); c.onClosed = (m) => said.push(m); return c; });
  host.advance(1);
  assert.equal(joined.length, 11); assert.equal(said.join(), MSG.full);
  cs[0]!.close(); host.advance(1);
  assert.deepEqual(left, ['p1']);
  const late = host.connect(); late.onClosed = (m) => said.push(m); host.advance(1);
  assert.equal(joined.length, 12);
  host.kick('p2'); host.advance(1);
  assert.deepEqual(left, ['p1', 'p2']); assert.equal(said.at(-1), MSG.kicked);
  host.close(); host.advance(1);
  assert.equal(said.filter((m) => m === MSG.hostLeft).length, 10);
});

test('events that arrive before callbacks are wired are replayed in order; throwing callbacks are contained', async () => {
  const host = createLoopback({ manual: true });
  const c = host.connect();
  c.send(null, bytes(1), true); c.send(null, bytes(2), true); c.send(null, bytes(3), true);
  host.advance(1);
  const log: string[] = [];
  host.onMessage = (_, d) => { log.push(`m${d[0]}`); };
  host.onJoin = () => { log.push('join'); };
  await sleep(0);
  assert.deepEqual(log, ['join', 'm1', 'm2', 'm3']);
  const err = console.error; let logged = 0; console.error = () => { logged++; };
  host.onMessage = () => { throw new Error('boom'); };
  c.send(null, bytes(4), true); host.advance(1);
  console.error = err;
  assert.equal(logged, 1);
});

test('loopback: real clock is asynchronous; oversized messages are dropped', async () => {
  const host = createLoopback({ latency: 5 });
  const got: number[] = [];
  host.onMessage = (_, d) => got.push(d.length);
  const c = host.connect();
  c.send(null, bytes(1), false);
  const warn = console.warn; console.warn = () => {};
  c.send(null, new Uint8Array(F.MAX_UNRELIABLE + 1), false);
  console.warn = warn;
  assert.deepEqual(got, []);
  await sleep(40);
  assert.deepEqual(got, [1]);
});
