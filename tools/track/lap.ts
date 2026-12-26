/** node tools/track/lap.ts track [marble=5] [step=3.5] [start=0] [count=all]: chase-cam sheets + per-frame stats. tris-only with step=tri */
import { World, STRIDE, F } from '../../src/sim/world.ts'; import { botInput } from '../../src/sim/bot.ts'; import { ChaseCam } from '../../src/render/camera.ts'; import { SoftCore } from '../../src/render/softcore.ts';
import { mkdirSync } from "node:fs"; import { buildTrackMesh, obstacleModels } from '../../src/render/trackmesh.ts'; import { buildScenery } from '../../src/render/scenery.ts'; import { THEMES } from '../../src/render/themes.ts'; import { makeSkin, randomLook } from '../../src/render/skins.ts'; import { savePng } from './png.ts'; import { frustumPlanes } from '../../src/render/math.ts';
mkdirSync(new URL("../../tmp/laps", import.meta.url), { recursive: true }); const OUT = new URL("../../tmp/laps", import.meta.url).pathname;
const [id, who = '5', stepS = '3.5', start = '0', count = '99'] = process.argv.slice(2), track: import("../../src/types.ts").Track = (await import(`../../src/track/tracks/${id}.ts`))[id](), W = 480, H = 270, tri = stepS === 'tri';
buildTrackMesh((await import(`../../src/track/tracks/demo.ts`)).demo(), 'toybox');
const t0 = performance.now(), tm = buildTrackMesh(track, track.theme), t1 = performance.now(), sc = buildScenery(track, track.theme), t2 = performance.now(), sum = (c: any[]) => c.reduce((a, b) => a + b.idx.length / 3, 0);
console.log(id, 'mesh', (t1 - t0) | 0, 'ms', sum(tm), 'tris', tm.length, 'ch; scenery', (t2 - t1) | 0, 'ms', sum(sc), 'tris', sc.length, 'ch');
const core = new SoftCore(); core.setScene(THEMES[track.theme], [...tm, ...sc]); const ob = obstacleModels(track.theme); core.setModels(ob.models); core.setSkins(Array.from({ length: 12 }, (_, i) => makeSkin(randomLook(i + 3), 64))); core.resize(W, H); const px = new Int32Array(W * H); core.target(px);
const models: any[] = Array.from({ length: 300 }, () => ({ model: 0, m: new Float32Array(16), tint: 1 })), shots: { px: Int32Array; l: string }[] = [];
const w = new World(track, 12), cam = new ChaseCam(), pose = new Float32Array(10), i = +who; w.startTick = 1; const pl = new Float32Array(24), fogFar = THEMES[track.theme].fogFar;
const cnt = (cs: any[]) => { let n = 0; for (const c of cs) { const d = Math.hypot(c.cx - cam.eye[0], c.cy - cam.eye[1], c.cz - cam.eye[2]) - c.rad; if (d > c.far || d > fogFar) continue; let ok = true; for (let k = 0; k < 6; k++) if (pl[4 * k] * c.cx + pl[4 * k + 1] * c.cy + pl[4 * k + 2] * c.cz + pl[4 * k + 3] < -c.rad) ok = false; if (ok) n += c.idx.length / 3; } return n; };
const hist: number[] = []; let worst: any[] = []; let next = +start;
for (let k = 0; k < 120 * 330; k++) {
  for (let m = 0; m < 12; m++) if (k % 4 === 0) w.inputs[m] = botInput(w, m, .4 + m * .05); w.step(); w.events.length = 0; if (k % 4) continue;
  const s = w.s, o = i * STRIDE; pose.set([s[o], s[o + 1], s[o + 2], 0, 0, 0, 1, s[o + 3], s[o + 4], s[o + 5]]); cam.update(1 / 30, pose, w, i);
  if (k % 60 === 0) { frustumPlanes(pl, cam.viewProj); const a = cnt(tm), b = cnt(sc); hist.push(a + b); worst.push([a + b, a, b, k / 120 | 0, s[o + F.PROG] | 0]); }
  if (!tri && k / 120 >= next && shots.length < +count) { next += +stepS; const mc = ob.draw(track, k / 120, models, 0, cam.eye);
    const marbles = Array.from({ length: 12 }, (_, m) => { const q = m * STRIDE; return { x: s[q], y: s[q + 1], z: s[q + 2], qx: w.q[4 * m], qy: w.q[4 * m + 1], qz: w.q[4 * m + 2], qw: w.q[4 * m + 3], r: .5, skin: m, alpha: 1 }; });
    core.render({ eye: cam.eye, view: cam.view, proj: cam.proj, viewProj: cam.viewProj, time: k / 120, marbles, marbleCount: 12, models, modelCount: mc, particles: new Float32Array(8), particleCount: 0, shadows: new Float32Array(96), shadowCount: 0 } as any);
    const g = s[o + F.SEG]; shots.push({ px: px.slice(), l: `${k / 120 | 0}s ${w.track.ribbons[w.index.segRibbon[g]].name}@${w.index.segI[g]} v${w.speed(i) | 0} st${s[o + F.STATUS]}` }); }
  if (s[o + F.STATUS] === 3) break;
}
hist.sort((a, b) => a - b); worst.sort((a, b) => b[0] - a[0]); console.log('tris in view p50', hist[hist.length >> 1], 'p95', hist[Math.floor(hist.length * .95)], 'max', hist.at(-1)); console.log('worst (total,track,scenery,sec,prog):', worst.slice(0, 6).map((x) => x.join('/')).join('  '));
const per = 9; for (let p = 0; p * per < shots.length; p++) { const S = shots.slice(p * per, (p + 1) * per), C = 3, R = Math.ceil(S.length / C), out = new Int32Array(W * C * H * R); S.forEach((s, n) => { for (let y = 0; y < H; y++) out.set(s.px.subarray(y * W, (y + 1) * W), (Math.floor(n / C) * H + y) * W * C + (n % C) * W); }); savePng(`${OUT}/${id}-${p}.png`, W * C, H * R, out); console.log(`sheet ${p}:`, S.map((s) => s.l).join(' | ')); }
