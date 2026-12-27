/**
 * node tools/checktrack.ts <id> [races=5]: does this track meet the bar? Prints numbers and FAIL lines; exit code 1 on any FAIL.
 * More detail: tools/simtrack.ts <id>:<id> 6 (where they fall and stall), tools/track/cuts.ts <id> (what leaving each open edge does),
 * tools/track/lap.ts <id> 5 5 (chase-camera pictures in tmp/laps).
 */
import { World, STRIDE, F, TUNE, secs } from '../src/sim/world.ts';
import { botInput } from '../src/sim/bot.ts';
import { TrackIndex } from '../src/track/query.ts';
import { STATUS } from '../src/types.ts';
import type { Track } from '../src/types.ts';
if (process.env.TUNE) Object.assign(TUNE, JSON.parse(process.env.TUNE)); // try other physics numbers
const [id, racesA = '5'] = process.argv.slice(2), track: Track = (await import(`../src/track/tracks/${id}.ts`))[id](), ix = new TrackIndex(track), N = 12, races = +racesA, RAD = 180 / Math.PI;
const fails: string[] = [], bar = (ok: boolean, m: string) => { if (!ok) fails.push(m); };

// ---- what is on the track, per 5 m of progress
const B = 5, kinds: Set<string>[] = Array.from({ length: Math.ceil(track.length / B) + 1 }, () => new Set()), mark = (p: number, k: string) => { const i = Math.floor(p / B); if (i >= 0 && i < kinds.length) kinds[i].add(k); };
for (const r of track.ribbons) {
  for (let i = 0; i < r.n; i++) { const p = r.prog[i], sl = -Math.asin(Math.max(-1, Math.min(1, r.T[3 * i + 1]))) * RAD, a = r.aL[i] + r.aR[i];
    if (r.U[3 * i + 1] < -0.2) mark(p, 'loop'); else if (a > 5.4) mark(p, 'tube'); else if (sl > 19) mark(p, 'drop');
    if (i > 8 && i < r.n - 8) { const q = (e: number) => Math.asin(Math.max(-1, Math.min(1, r.T[3 * e + 1]))) * RAD, d = (q(i + 8) - q(i)) * (q(i) - q(i - 8)); if (d < -9) mark(p, 'hump'); } }
  const e = r.n - 1, end = r.prog[e]; const nexts = track.ribbons.filter((o) => o !== r && o.prog[0] >= end - 0.5 && o.prog[0] < end + 45); // a real gap: nothing starts where this one ends
  if (end < track.length && nexts.length && !track.ribbons.some((o) => { if (o === r) return false; for (let i = 0; i < o.n; i++) if (Math.hypot(o.P[3 * i] - r.P[3 * e], o.P[3 * i + 1] - r.P[3 * e + 1], o.P[3 * i + 2] - r.P[3 * e + 2]) < 2.5) return true; return false; })) mark(end - 1, 'jump');
  for (const o of track.ribbons) if (o.id > r.id && Math.abs(o.prog[0] - r.prog[0]) < 6 && o.prog[o.n - 1] - o.prog[0] > 15 && r.prog[e] - r.prog[0] > 15) for (let p = r.prog[0]; p < Math.min(r.prog[e], r.prog[0] + 20); p += B) mark(p, 'fork');
}
for (const o of track.obstacles) { let b = 1e9, p = 0; for (const r of track.ribbons) for (let i = 0; i < r.n; i++) { const d = (r.P[3 * i] - o.pos[0]) ** 2 + (r.P[3 * i + 1] - o.pos[1]) ** 2 + (r.P[3 * i + 2] - o.pos[2]) ** 2; if (d < b) { b = d; p = r.prog[i]; } } mark(p, o.kind); }
for (const a of track.pads) { const r = track.ribbons[a.ribbon]; for (let i = 0; i < r.n; i++) if (r.S[i] >= a.s0 - 1 && r.S[i] <= a.s1) mark(r.prog[i], a.kind ?? 'boost'); }

// ---- races
const times: number[] = [], spread: number[] = [], atT = new Float64Array(kinds.length), atN = new Float64Array(kinds.length), falls = new Map<number, number>(), stuck = new Map<number, number>(); let dnf = 0, fallN = 0, lead = 0, hits = 0, stalls = 0, cuts = 0, vmax = 0, vs = 0, vn = 0, maxSkip = 0;
for (let r = 0; r < races; r++) {
  const w = new World(track, N, ix), sk = 0.3 + (0.65 * r) / Math.max(1, races - 1), ord: number[] = [], lost = new Uint8Array(N); w.startTick = 1; for (let i = 0; i < N; i++) w.place(i, (i + r * 5) % 12); let first = -1, k = 0; const done: number[] = [];
  for (; k < 120 * Math.max(200, track.parTime * 2.6); k++) {
    for (let i = 0; i < N; i++) if (k % 4 === 0) w.inputs[i] = botInput(w, i, Math.min(1, sk + i * 0.02)); w.step();
    if (k % 12 === 0) { for (let i = 0; i < N; i++) { const o = i * STRIDE; if (w.s[o + F.STATUS] !== STATUS.RACING) continue; const b = Math.floor(w.s[o + F.PROG] / B), v = w.speed(i); atT[b] += k / 120; atN[b]++; vmax = Math.max(vmax, v); vs += v; vn++; } if (k % 120 === 0 && k > 240 && !done.length) { const l = w.order(ord)[0]; if (l !== first) { if (first >= 0) lead++; first = l; } } }
    for (const e of w.events) { const o = e.i * STRIDE; if (e.type === 'fall') { fallN++; lost[e.i] = 1; const b = Math.round(w.s[o + F.PROG] / 30) * 30; falls.set(b, (falls.get(b) ?? 0) + 1); } else if (e.type === 'respawn') { if (!lost[e.i]) { stalls++; const b = Math.round(w.s[o + F.PROG] / 30) * 30; stuck.set(b, (stuck.get(b) ?? 0) + 1); } lost[e.i] = 0; } else if (e.type === 'hit') hits++; else if (e.type === 'shortcut') { if (e.strength > 35) cuts++; maxSkip = Math.max(maxSkip, e.strength); } else if (e.type === 'finish') done.push(secs(e.strength)); }
    w.events.length = 0; if (done.length === N) break;
  }
  dnf += N - done.length; times.push(...done); done.sort((a, b) => a - b); if (done.length > 7) spread.push(done[7] - done[0]);
  for (let q = 0; q < 1200; q++) w.step(); const R = track.ribbons.at(-1)!; for (let i = 0; i < N; i++) if (w.s[i * STRIDE + F.STATUS] === STATUS.FINISHED && w.s[i * STRIDE + 1] < R.P[3 * R.n - 2] - 2) { bar(false, 'a finished marble rolled off the run-out'); break; }
}
times.sort((a, b) => a - b); const med = times[times.length >> 1] ?? 1e9, per = (x: number) => x / races / N;
// longest quiet stretch, in seconds of an average marble
const when = (i: number) => { while (i < atN.length && atN[i] < N * races * 0.6) i++; return i < atN.length ? atT[i] / atN[i] : med; }; let quiet = 0, from = 0, quietAt = 0; for (let i = 0; i < kinds.length; i++) if (kinds[i].size) { const q = when(i) - when(from); if (q > quiet) { quiet = q; quietAt = from * B; } from = i; }
const all = new Map<string, number>(); kinds.forEach((s, i) => { for (const k of s) if (!kinds[i - 1]?.has(k)) all.set(k, (all.get(k) ?? 0) + 1); });
// clearance between decks: anything closer than 4.5 m that is not a neighbour along the course
const near = new Map<string, number>(); { type Q = { x: number; y: number; z: number; w: number; r: number; p: number; s: number }; const qs: Q[] = [], cell = new Map<string, Q[]>(); for (const r of track.ribbons) for (let i = 0; i < r.n; i += 3) { const q = { x: r.P[3 * i], y: r.P[3 * i + 1], z: r.P[3 * i + 2], w: r.R[i] * Math.sin(Math.min(1.57, Math.max(r.aL[i], r.aR[i]))), r: r.id, p: r.prog[i], s: r.S[i] }; qs.push(q); const k = `${Math.floor(q.x / 20)},${Math.floor(q.z / 20)}`; (cell.get(k) ?? cell.set(k, []).get(k)!).push(q); }
  for (const a of qs) for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const b of cell.get(`${Math.floor(a.x / 20) + u},${Math.floor(a.z / 20) + v}`) ?? []) { if (b.p <= a.p || b.p - a.p < 40 || (a.r === b.r && b.s - a.s < 45)) continue; const dy = Math.abs(a.y - b.y); if (dy < 4.5 && Math.hypot(a.x - b.x, a.z - b.z) < a.w + b.w) { const k = `${track.ribbons[a.r].name}@${Math.round(a.s / 10) * 10} / ${track.ribbons[b.r].name}@${Math.round(b.s / 10) * 10}`; near.set(k, Math.min(near.get(k) ?? 9, dy)); } } }
const topFall = Math.max(0, ...falls.values()) / races / N, skips = maxSkip / track.length, short = track.parTime < 65;
console.log(`${track.name} [${track.id}, ${track.theme}] ${track.length | 0} m, box ${[0, 1, 2].map((k) => Math.round(track.max[k] - track.min[k])).join('x')}, par ${track.parTime}`);
console.log(`time best ${times[0]?.toFixed(0)} median ${med.toFixed(0)} worst ${times.at(-1)?.toFixed(0)} | DNF ${dnf} | falls ${per(fallN).toFixed(2)} | stalls ${per(stalls).toFixed(2)} | speed avg ${(vs / vn).toFixed(1)} max ${vmax.toFixed(0)} | hits/race ${(hits / races).toFixed(0)} | lead changes/race ${(lead / races).toFixed(1)} | 1st to 8th ${(spread.reduce((a, b) => a + b, 0) / Math.max(1, spread.length)).toFixed(0)} s | bot shortcuts ${per(cuts).toFixed(2)}, biggest skip ${maxSkip | 0} m`);
console.log('features: ' + [...all].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') + ` | longest quiet stretch ${quiet.toFixed(1)} s from ${quietAt} m`);
if (stuck.size) console.log('stalls at: ' + [...stuck].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([p, n]) => `${p}:${per(n).toFixed(2)}`).join(' '));
console.log('falls at: ' + [...falls].sort((a, b) => a[0] - b[0]).filter((x) => x[1] / races / N > 0.04).map(([p, n]) => `${p}:${per(n).toFixed(2)}`).join(' '));
bar(dnf === 0, `${dnf} marbles did not finish`); bar(per(fallN) >= 0.4 && per(fallN) <= Math.max(2.8, med / 32), `falls per marble ${per(fallN).toFixed(2)} (want 0.4 to ${Math.max(2.8, med / 32).toFixed(1)})`);
bar(topFall < 0.75, `one spot catches ${topFall.toFixed(2)} of all marbles`); bar(per(stalls) < 0.15, `stalls ${per(stalls).toFixed(2)} per marble (want under 0.15)`); bar(Math.abs(med - track.parTime) < 0.08 * med, `parTime ${track.parTime} but the median is ${med.toFixed(0)}`);
bar(quiet < 8.5, `nothing happens for ${quiet.toFixed(1)} s from ${quietAt} m (want under 8.5)`); bar(all.size >= (short ? 7 : 10), `only ${all.size} kinds of feature (want ${short ? 7 : 10})`); bar(vs / vn >= 14, `average speed ${(vs / vn).toFixed(1)} (want 14+)`); bar(vmax > 27, `top speed ${vmax.toFixed(0)} (want 28+)`);
bar(lead / races >= (short ? 1.5 : 3), `lead changes ${(lead / races).toFixed(1)} per race`); bar(skips < 0.6, `a skip of ${(100 * skips) | 0}% of the track`); bar(near.size === 0, 'decks closer than 4.5 m: ' + [...near].slice(0, 6).map(([k, v]) => `${k} (${v.toFixed(1)})`).join('; '));
bar(((track as any).shortcuts ?? []).length >= 1, 'no shortcut declared with withShortcuts()'); bar(track.max[0] - track.min[0] < 620 && track.max[2] - track.min[2] < 620, 'footprint over 620 m');
for (const f of fails) console.log('FAIL ' + f); if (!fails.length) console.log('OK'); process.exit(fails.length ? 1 : 0);
