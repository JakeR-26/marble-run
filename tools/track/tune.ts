/**
 * node tools/track/tune.ts <id> [way]: for tracks laid with lib/run.ts. Finds directions for the bends that keep the decks apart (`way` = look for new ones even if they are),
 * how safe the open edges must be (`nerve`), then writes those, the par time and the shortcuts into the track's file.
 */
import { execFileSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs'; import type { Track } from '../../src/types.ts'; import { layout } from '../../src/track/tracks/lib/run.ts';
const [id, again] = process.argv.slice(2), file = new URL(`../../src/track/tracks/${id}.ts`, import.meta.url), make: () => Track = (await import(file.href))[id];
const put = (what: RegExp, to: string) => writeFileSync(file, readFileSync(file, 'utf8').replace(what, to));
/** How bad a layout is: places where decks come closer than 5 m, and metres beyond the largest footprint. */
function clash(t: Track): number {
  type Q = { x: number; y: number; z: number; w: number; r: number; p: number; s: number }; const cell = new Map<string, Q[]>(), qs: Q[] = []; let bad = 0;
  for (const r of t.ribbons) for (let i = 0; i < r.n; i += 3) { const q = { x: r.P[3 * i], y: r.P[3 * i + 1], z: r.P[3 * i + 2], w: r.R[i] * Math.sin(Math.min(1.57, Math.max(r.aL[i], r.aR[i]))), r: r.id, p: r.prog[i], s: r.S[i] }; qs.push(q); const k = `${Math.floor(q.x / 20)},${Math.floor(q.z / 20)}`; (cell.get(k) ?? cell.set(k, []).get(k)!).push(q); }
  for (const a of qs) for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const b of cell.get(`${Math.floor(a.x / 20) + u},${Math.floor(a.z / 20) + v}`) ?? []) if (b.p > a.p && b.p - a.p >= 40 && (a.r !== b.r || b.s - a.s >= 45) && Math.abs(a.y - b.y) < 5 && Math.hypot(a.x - b.x, a.z - b.z) < a.w + b.w + 1) bad++;
  for (const k of [0, 2]) bad += Math.max(0, t.max[k] - t.min[k] - 600); return bad;
}
let way = /way: '(\w+)'/.exec(readFileSync(file, 'utf8'))![1]; layout.way = way; let best = clash(make()); const bends = layout.bends;
if (best > 0 || again) { best = 1e9; let seed = +(process.env.SEED ?? 7); const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
  for (let i = 0; i < 1500 && best > 0; i++) { let w = ''; if (i > 300 && best < 1e9) { w = way; for (let k = 0; k < 1 + (i % 3); k++) { const q = Math.floor(rnd() * bends); w = w.slice(0, q) + 'LRlr'[Math.floor(rnd() * 4)] + w.slice(q + 1); } } else while (w.length < bends) w += 'LRLRlr'[Math.floor(rnd() * 6)]; layout.way = w; const c = clash(make()); if (c < best) { best = c; way = w; } } }
else way = way.repeat(Math.ceil(bends / way.length)).slice(0, bends);
put(/way: '\w+'/, `way: '${way}'`);
const run = (tool: string, env = {}) => { try { return execFileSync('node', [new URL(`../${tool}`, import.meta.url).pathname, id, ...(tool === 'checktrack.ts' ? ['5'] : [])], { env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 1 << 28 }); } catch (e) { return (e as { stdout: string }).stdout; } };
let keep = { nerve: 0, cost: 1e9, med: 0 };
for (const nerve of process.env.NERVE ? [+process.env.NERVE] : [0, 3, -3, 6, -8]) { put(/nerve: -?\d+/, `nerve: ${nerve}`); const out = run('checktrack.ts'), n = (r: RegExp) => +(r.exec(out)?.[1] ?? 0), f = n(/falls ([\d.]+)/), top = n(/catches ([\d.]+)/), cost = Math.max(0, f - 2.3) + Math.max(0, 0.6 - f) * 2 + (top ? top + 1 : 0) + n(/DNF (\d+)/) * 3; if (cost < keep.cost) keep = { nerve, cost, med: n(/median (\d+)/) }; if (cost === 0) break; }
put(/nerve: -?\d+/, `nerve: ${keep.nerve}`);
/** What is on the road at this many metres. */
const what = (p: number) => t.ribbons.filter((r) => r.prog[0] <= p && r.prog[r.n - 1] >= p).map((r) => r.name).slice(0, 2).join('/'), t = make();
const safe: Record<string, number> = {}; // higher walls where more than half of all marbles go, or everywhere they go if it is too many in all
for (let k = 0; k < 5; k++) { const out = run('checktrack.ts'), f = +/falls ([\d.]+)/.exec(out)![1], limit = f > 2.6 ? 0.35 : 0.62; keep.med = +/median (\d+)/.exec(out)![1]; const sum = new Map<string, number>(); for (const m of /falls at: (.*)/.exec(out)![1].matchAll(/(\d+):([\d.]+)/g)) { const n = what(+m[1]) || what(+m[1] - 12) || what(+m[1] + 15); for (const x of n.split('/')) sum.set(x, (sum.get(x) ?? 0) + +m[2]); } let more = 0; for (const [n, v] of sum) if (n && v > limit && (safe[n] ?? 0) < 1.6) { safe[n] = +((safe[n] ?? 0) + 0.4).toFixed(1); more++; } if (!more) break; put(/nerve: (-?\d+)(, safe: \{.*?\})?/, `nerve: ${keep.nerve}, safe: { ${Object.entries(safe).map(([a, b]) => `${a}: ${b}`).join(', ')} }`); }
put(/parTime: \d+/, `parTime: ${keep.med}`);
const all = JSON.parse(run('track/falls.ts', { JSON: '1' })) as { from: string; gain: number; land: boolean }[], at = new Map<string, Map<number, number[]>>();
for (const x of all) { const [, r, s, k] = /(.*)@(\d+)(.)$/.exec(x.from)!, m = at.get(r + k) ?? at.set(r + k, new Map()).get(r + k)!; (m.get(+s) ?? m.set(+s, []).get(+s)!).push(x.land ? x.gain : 0); }
const cuts: { ribbon: string; side: number; s0: number; s1: number; w: number }[] = [];
for (const min of [90, 60, 35]) if (!cuts.length) for (const [k, m] of at) { let a = -1, z = -1, w = 0; const end = () => { if (z - a >= 8) cuts.push({ ribbon: k.slice(0, -1), side: k.endsWith('L') ? -1 : 1, s0: a, s1: z, w }); a = -1; w = 0; }; for (const [s, g] of [...m].sort((p, q) => p[0] - q[0])) { if (g.filter((v) => v > min).length >= g.length * 0.5 && (a < 0 || s - z < 7)) { if (a < 0) a = s; z = s; w += g.reduce((p, q) => p + q, 0); } else if (a >= 0) end(); } end(); }
cuts.sort((p, q) => q.w - p.w); put(/\.finish\(\[.*\]/, `.finish([${cuts.slice(0, 4).map((c) => `{ ribbon: '${c.ribbon}', side: ${c.side}, s0: ${c.s0}, s1: ${c.s1} }`).join(', ')}]`);
const box = [0, 2].map((k) => (t.max[k] - t.min[k]).toFixed(0)).join(' x ');
console.log(`${id}: ${box}, clash ${best.toFixed(0)}, nerve ${keep.nerve}, par ${keep.med}, ${cuts.length} shortcuts, safe ${JSON.stringify(safe)}`); const out = run('checktrack.ts');
console.log(out.split('\n').filter((l) => /^(time|FAIL|falls at|stalls at)/.test(l)).map((l) => l.replace(/(\d+):(0\.[2-9]|[1-9])/g, (m, p) => `${what(+p) || what(+p + 15)}=${m}`).replace(/from (\d+) m/, (m, p) => `${m} ${what(+p)} to ${what(+p + 160)}`)).join('\n'));
