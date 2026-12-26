/**
 * Calls `cb(performance.now())` every ~16 ms, also while the tab is hidden: browsers throttle page timers and stop
 * animation frames in hidden tabs, but a worker's timer keeps its pace and its messages still get through.
 * Returns a stop function. Falls back to setInterval where workers or blob URLs are not allowed.
 */
export function startTicker(cb: (now: number) => void, ms = 16): () => void {
  let stopped = false, stopSource = () => {};
  const beat = () => { if (!stopped) cb(performance.now()); };
  const interval = () => { const t = setInterval(beat, ms); stopSource = () => clearInterval(t); };
  try {
    // One tick is answered before the next is sent, so a busy page never finds a queue of stale ticks.
    const src = `let n=0;const t=setInterval(()=>{if(n<2){n++;postMessage(0)}},${Math.max(4, ms | 0)});onmessage=()=>{n=0}`;
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), w = new Worker(url);
    let ok = false;
    const free = () => URL.revokeObjectURL(url);
    w.onmessage = () => { if (!ok) { ok = true; free(); } if (!stopped) { w.postMessage(0); beat(); } };
    w.onerror = () => { if (!ok && !stopped) { ok = true; free(); w.terminate(); interval(); } }; // e.g. blocked by a content policy
    stopSource = () => w.terminate();
  } catch { interval(); }
  return () => { stopped = true; stopSource(); };
}
