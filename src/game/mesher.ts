import type { MeshChunk } from '../types.ts';
import { buildScenery } from '../render/scenery.ts';
import { buildTrackMesh } from '../render/trackmesh.ts';
import { getTrack } from '../track/tracks/index.ts';

/**
 * Builds a track's meshes in a worker, so that not even a slow machine stutters over a 4 km course. The game is a single inline script, so the
 * worker runs a second copy of that same script: it gets as far as this module (app.ts must import it before anything else), sets up the handler
 * below and then trips over the missing page, which is expected and ignored.
 */
const NAME = 'marble-mesher', page = typeof document !== 'undefined', code = page ? document.currentScript?.textContent ?? '' : '';
interface Reply { id: string; mesh: MeshChunk[]; scenery: MeshChunk[] }
if (!page && (globalThis as { name?: string }).name === NAME) {
  const port = globalThis as unknown as { onmessage: (e: MessageEvent) => void; postMessage(m: unknown, t?: Transferable[]): void };
  port.onmessage = (e) => {
    const id = e.data as string; try {
      const t = getTrack(id), mesh = buildTrackMesh(t, t.theme), scenery = buildScenery(t, t.theme), own = new Set<ArrayBuffer>(); for (const c of [...mesh, ...scenery]) { own.add(c.pos.buffer as ArrayBuffer); own.add(c.col.buffer as ArrayBuffer); own.add(c.idx.buffer as ArrayBuffer); }
      port.postMessage({ id, mesh, scenery } satisfies Reply, [...own]);
    } catch { port.postMessage({ id }); }
  };
  port.postMessage('ready');
}

let worker: Worker | null = null, broken = !code, waiting: { id: string; done: (r: Reply | null) => void } | null = null;
function fail() { broken = true; worker?.terminate(); worker = null; const w = waiting; waiting = null; w?.done(null); }
/** done(null): no worker to be had here, build it yourself. A newer call replaces an older one, whose done() then never comes. */
export function buildAway(id: string, done: (r: Reply | null) => void) {
  waiting = { id, done }; if (broken) { fail(); return; }
  if (!worker) try {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), w = (worker = new Worker(url, { name: NAME })); let ready = false;
    w.onmessage = (e) => { if (e.data === 'ready') { ready = true; URL.revokeObjectURL(url); return; } const r = e.data as Partial<Reply>; if (!waiting || r.id !== waiting.id) return; const q = waiting; waiting = null; q.done(r.mesh ? (r as Reply) : null); };
    w.onerror = (e) => { e.preventDefault(); if (!ready) fail(); };
  } catch { fail(); return; }
  worker.postMessage(id);
}
