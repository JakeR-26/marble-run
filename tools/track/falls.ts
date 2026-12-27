/** node tools/track/falls.ts <id>...: goes over every open edge of a track from many places at racing speed and says where marbles end up: how many land (doing nothing, or holding A or D all the way), the biggest skips, and drops that pass close to lower track without landing. */
import { World, STRIDE, F } from '../../src/sim/world.ts'; import { TrackIndex } from '../../src/track/query.ts'; import { botInput } from '../../src/sim/bot.ts';
for (const id of process.argv.slice(2)) {
  const track = (await import(`../../src/track/tracks/${id}.ts`))[id](), ix = new TrackIndex(track), seen = new Map<number, number[]>();
  { const w = new World(track, 12, ix); w.startTick = 1; for (let k = 0; k < 120 * 240; k++) { if (k % 4 === 0) for (let i = 0; i < 12; i++) w.inputs[i] = botInput(w, i, 0.35 + 0.05 * i); w.step(); w.events.length = 0; if (k % 12 === 0) for (let i = 0; i < 12; i++) if (w.grounded[i]) { const g = w.s[i * STRIDE + F.SEG] >> 4; let l = seen.get(g); if (!l) seen.set(g, (l = [])); l.push(w.speed(i)); } } }
  const w = new World(track, 1, ix), all: { from: string; gain: number; to: string; land: boolean }[] = [];
  for (const r of track.ribbons) for (const side of [-1, 1]) for (let e = 2; e < r.n - 3; e += 4) {
    if ((side < 0 ? r.railL : r.railR)[e] > 0.6 || (side < 0 ? r.aL : r.aR)[e] > 1.9 || r.U[3 * e + 1] < 0.5 || r.prog[e] > track.length) continue; const l = seen.get((ix.base[r.id] + e) >> 4); if (!l || l.length < 4) continue; l.sort((a, b) => a - b);
    for (const v of [l[l.length >> 2], l[l.length >> 1], l[Math.floor(l.length * 0.9)]]) for (const out of [2, 5, 9]) { // just past the edge, leaving at `out` m/s sideways
      const a = 3 * e, ph = side * (side < 0 ? r.aL : r.aR)[e], R = r.R[e]; const s = w.s; s.fill(0); w.events.length = 0; w.tick = 1000; w.startTick = 0; const h = R - 0.6;
      for (let k = 0; k < 3; k++) { s[k] = r.P[a + k] + r.U[a + k] * (R - h * Math.cos(ph)) + r.N[a + k] * (h * Math.sin(ph) + side * 0.9); s[3 + k] = r.T[a + k] * v + r.N[a + k] * side * out; } s[1] += 0.7; s[F.STATUS] = 1; s[F.SEG] = s[F.SAFE] = ix.base[r.id] + e; s[F.PROG] = s[F.HIGH] = r.prog[e]; s[F.AIR] = 0.2;
      const s0 = s.slice(); let land = -1; for (const keys of [0, 4, 8]) { w.load(s0, 1000); w.startTick = 0; w.inputs[0] = keys; for (let k = 0; k < 900; k++) { w.step(); if (w.grounded[0]) { land = s[F.SEG]; break; } if (s[F.FALLS]) break; } if (land >= 0) break; }
      const to = land < 0 ? null : track.ribbons[ix.segRibbon[land]]; all.push({ from: `${r.name}@${r.S[e] | 0}${side < 0 ? 'L' : 'R'}`, gain: to ? to.prog[ix.segI[land]] - r.prog[e] : 0, to: to?.name ?? '', land: land >= 0 });
    }
  }
  if (process.env.JSON) { console.log(JSON.stringify(all)); continue; }
  const ok = all.filter((x) => x.land), big = ok.filter((x) => x.gain > 30).sort((a, b) => b.gain - a.gain), n = (q: number) => `${((100 * q) / Math.max(1, all.length)).toFixed(0)}%`;
  if (process.env.BIG) { const m = new Map<string, [number, number, number]>(); for (const x of all) { const g = x.gain / track.length; if (g < +process.env.BIG) continue; const [, r, at, sd] = x.from.match(/(.*)@(\d+)(.)$/)!, k = `${r} ${sd} to ${x.to}`, q = m.get(k); if (q) { q[0] = Math.min(q[0], +at); q[1] = Math.max(q[1], +at); q[2]++; } else m.set(k, [+at, +at, 1]); } for (const [k, q] of m) console.log(`  ${id} ${k}: from ${q[0]} to ${q[1]} m, ${q[2]} exits`); }
  if (process.env.V) { const m = new Map<string, number[]>(); for (const x of all) { const k = x.from.replace(/@.*(.)$/, "$1"); let l = m.get(k); if (!l) m.set(k, (l = [])); l.push(x.gain > track.length * 0.35 ? 1 : 0); } for (const [k, l] of m) { const q = l.reduce((a, b) => a + b, 0) / l.length; if (q > 0.05) console.log(`  ${id} ${k}: ${(100 * q).toFixed(0)}% of ${l.length} exits skip over 35%`); } }
  console.log(`${id}: ${all.length} exits, land ${n(ok.length)}, skip>30m ${n(big.length)}, over 30% of the track ${n(big.filter((x) => x.gain > track.length * 0.3).length)}, over half ${n(big.filter((x) => x.gain > track.length * 0.5).length)}; biggest ${big[0] ? `${big[0].gain | 0} m = ${((100 * big[0].gain) / track.length) | 0}% ${big[0].from} to ${big[0].to}` : 'none'}`);
}
