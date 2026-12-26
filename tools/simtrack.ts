/** node tools/simtrack.ts <module path under src/track/tracks>:<export> [races=5] — runs bot races and prints a report. */
import { World, STRIDE, F, secs } from '../src/sim/world.ts';
import { botInput } from '../src/sim/bot.ts';
import { TrackIndex } from '../src/track/query.ts';
import { STATUS } from '../src/types.ts';
const [spec = 'demo:demo', racesArg = '5'] = process.argv.slice(2), [mod, exp] = spec.split(':');
const track = (await import(`../src/track/tracks/${mod}.ts`))[exp ?? mod]();
const ix = new TrackIndex(track), races = +racesArg, N = 12, times: number[] = [], falls = new Map<string, number>(), cuts = new Map<string, number>(), stalls = new Map<string, number>(), lost = new Uint8Array(N); let dnf = 0, fallsN = 0, respawns = 0, steps = 0, ms = 0;
const prof: { n: number; v: number; vmax: number }[] = [];
const where = (w: World, seg: number) => `${w.track.ribbons[ix.segRibbon[seg]].name}@${Math.round(w.track.ribbons[ix.segRibbon[seg]].S[ix.segI[seg]] / 10) * 10}m`;
for (let r = 0; r < races; r++) {
  const w = new World(track, N, ix); w.startTick = 1; const skill = 0.3 + (0.7 * r) / Math.max(1, races - 1);
  for (let i = 0; i < N; i++) w.s[i * STRIDE + F.VX] += 0; w.tick = 0;
  for (let i = 0; i < N; i++) w.place(i, (i + r * 5) % 12);
  const t0 = performance.now(); let k = 0;
  for (; k < 120 * 300; k++) {
    for (let i = 0; i < N; i++) if (k % 4 === 0) w.inputs[i] = botInput(w, i, Math.min(1, skill + i * 0.02));
    w.step();
    if (k % 30 === 0) for (let i = 0; i < N; i++) { const o = i * STRIDE; if (w.s[o + F.STATUS] === STATUS.RACING && w.grounded[i]) { const b = Math.floor(w.s[o + F.PROG] / 50), p = (prof[b] ??= { n: 0, v: 0, vmax: 0 }), v = w.speed(i); p.n++; p.v += v; p.vmax = Math.max(p.vmax, v); } }
    for (const e of w.events) { if (e.type === 'fall') { const h = where(w, w.s[e.i * STRIDE + F.SEG]); falls.set(h, (falls.get(h) ?? 0) + 1); fallsN++; } if (e.type === 'fall') lost[e.i] = 1; if (e.type === 'respawn') { respawns++; if (!lost[e.i]) { const h = where(w, w.s[e.i * STRIDE + F.SEG]); stalls.set(h, (stalls.get(h) ?? 0) + 1); } lost[e.i] = 0; } if (e.type === 'shortcut') { const h = where(w, w.s[e.i * STRIDE + F.SEG]) + ` (+${Math.round(e.strength)}m)`; cuts.set(h, (cuts.get(h) ?? 0) + 1); } if (e.type === 'finish') times.push(secs(e.strength)); } w.events.length = 0;
    let done = true; for (let i = 0; i < N; i++) if (w.s[i * STRIDE + F.STATUS] !== STATUS.FINISHED) done = false; if (done) break;
  }
  ms += performance.now() - t0; steps += k; for (let i = 0; i < N; i++) if (w.s[i * STRIDE + F.STATUS] !== STATUS.FINISHED) { dnf++; console.log('  DNF at', where(w, w.s[i * STRIDE + F.SEG]), 'prog', w.s[i * STRIDE + F.PROG] | 0); }
}
times.sort((a, b) => a - b); const top = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `    ${v} x ${k}`).join('\n');
// geometry checks
let tight = 0; for (const r of track.ribbons) for (let i = 1; i < r.n - 1; i++) { const d = Math.acos(Math.min(1, r.T[3 * i] * r.T[3 * i + 3] + r.T[3 * i + 1] * r.T[3 * i + 4] + r.T[3 * i + 2] * r.T[3 * i + 5])), rad = (r.S[i + 1] - r.S[i]) / Math.max(1e-6, d); if (rad < Math.max(Math.min(r.aL[i], 1.57), Math.min(r.aR[i], 1.57)) * r.R[i] * 0.8 && r.R[i] > 8) tight++; }
// Is anything solid standing in a channel? Set a resting marble on three lanes of every sample and see if something pushes it aside.
const blocked: string[] = []; { const w = new World(track, 1, ix), v = w as unknown as { ribbons(i: number): void; prev: Float64Array }; w.emitEvents = false;
  for (const r of track.ribbons) { let from = -1, worst = 0; for (let i = 1; i < r.n; i++) { let push = 0;
    if (i < r.n - 1) for (const f of [-0.45, 0, 0.45]) { const ph = f * Math.min(f < 0 ? r.aL[i] : r.aR[i], 1.4), h = r.R[i] - 0.5, p = [0, 0, 0];
      for (let k = 0; k < 3; k++) p[k] = r.P[3 * i + k] + r.U[3 * i + k] * (r.R[i] - h * Math.cos(ph)) + r.N[3 * i + k] * h * Math.sin(ph) + r.T[3 * i + k] * 0.01;
      w.s.fill(0); w.s[F.STATUS] = STATUS.RACING; w.s[F.SEG] = w.s[F.SAFE] = ix.base[r.id] + i; w.s[F.PROG] = r.prog[i]; for (let k = 0; k < 3; k++) w.s[k] = v.prev[k] = p[k];
      v.ribbons(0); push = Math.max(push, Math.hypot(w.s[0] - p[0], w.s[1] - p[1], w.s[2] - p[2])); }
    if (push > 0.2) { if (from < 0) from = i; worst = Math.max(worst, push); } else if (from >= 0) { blocked.push(`${r.name}@${Math.round(r.S[from])}-${Math.round(r.S[i])}m (pushes ${worst.toFixed(1)}m)`); from = -1; worst = 0; } } } }
console.log(`${track.name}: finish at ${track.length | 0}m, drop ${(track.max[1] - track.min[1]) | 0}m, ${track.ribbons.length} ribbons, ${track.obstacles.length} obstacles`);
console.log(`finish times s: best ${times[0]?.toFixed(1)} median ${times[times.length >> 1]?.toFixed(1)} worst ${times.at(-1)?.toFixed(1)}  DNF ${dnf}/${races * N}`);
console.log(`falls per marble per race ${(fallsN / races / N).toFixed(2)}, respawns ${(respawns / races / N).toFixed(2)}, segments too tight for their width: ${tight}`);
console.log('something solid from another ribbon stands in the channel at: ' + (blocked.join(', ') || 'nowhere'));
console.log('falls at:\n' + top(falls)); console.log('stuck or going nowhere, put back at:\n' + top(stalls)); console.log('shortcut landings:\n' + top(cuts));
console.log('speed by 50 m: ' + prof.map((p, i) => `${i * 50}:${p ? (p.v / p.n).toFixed(0) + '/' + p.vmax.toFixed(0) : '-'}`).join(' '));
console.log(`sim cost ${((ms / steps) * 1000).toFixed(1)} us per tick with bots (12 marbles)`);
