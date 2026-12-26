import type { Track, Ribbon } from '../types.ts';

/** Spatial index over all ribbon segments. Segment = (ribbon, sample i .. i+1), flattened to a global id. */
export class TrackIndex {
  readonly track: Track;
  readonly segRibbon: Uint16Array; readonly segI: Uint32Array; readonly segYMin: Float32Array; readonly segYMax: Float32Array;
  readonly base: number[] = []; // global id of ribbon r's segment 0
  private cells = new Map<number, Int32Array>(); private static empty = new Int32Array(0);
  static CELL = 6;
  constructor(track: Track) {
    this.track = track; let n = 0; for (const r of track.ribbons) { this.base.push(n); n += r.n - 1; }
    this.segRibbon = new Uint16Array(n); this.segI = new Uint32Array(n); this.segYMin = new Float32Array(n); this.segYMax = new Float32Array(n);
    const tmp = new Map<number, number[]>(), q = [0, 0, 0]; let g = 0;
    for (const r of track.ribbons) for (let i = 0; i < r.n - 1; i++, g++) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let e = i; e <= i + 1; e++) for (let k = 0; k <= 8; k++) for (let h = 0; h < 2; h++) {
        const ph = -r.aL[e] + ((r.aL[e] + r.aR[e]) * k) / 8, rail = h ? (k === 0 ? r.railL[e] : k === 8 ? r.railR[e] : 0) : 0;
        surfacePoint(r, e, ph, rail, q);
        x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]);
      }
      this.segRibbon[g] = r.id; this.segI[g] = i; this.segYMin[g] = y0 - 1; this.segYMax[g] = y1 + 1;
      const C = TrackIndex.CELL, m = 0.9;
      for (let cx = Math.floor((x0 - m) / C); cx <= Math.floor((x1 + m) / C); cx++) for (let cz = Math.floor((z0 - m) / C); cz <= Math.floor((z1 + m) / C); cz++) {
        const key = this.key(cx, cz); let l = tmp.get(key); if (!l) tmp.set(key, (l = [])); l.push(g);
      }
    }
    for (const [k, v] of tmp) this.cells.set(k, Int32Array.from(v));
  }
  private key(cx: number, cz: number) { return (cx + 4096) * 8192 + (cz + 4096); }
  /** Global segment ids whose footprint touches the column at (x,z). Filter with segYMin/segYMax. */
  column(x: number, z: number): Int32Array { return this.cells.get(this.key(Math.floor(x / TrackIndex.CELL), Math.floor(z / TrackIndex.CELL))) ?? TrackIndex.empty; }
  /** Is any ribbon below this point in the same column cell? */
  hasBelow(x: number, y: number, z: number): boolean { const c = this.column(x, z); for (let k = 0; k < c.length; k++) if (this.segYMin[c[k]] < y) return true; return false; }
}

/** Point on the cross-section at sample e, angle ph, `inset` metres in from the surface toward the arc's axis. */
export function surfacePoint(r: Ribbon, e: number, ph: number, inset: number, out: number[] | Float32Array) {
  const R = r.R[e], d = R - inset, up = R - d * Math.cos(ph), rt = d * Math.sin(ph);
  for (let k = 0; k < 3; k++) out[k] = r.P[3 * e + k] + r.U[3 * e + k] * up + r.N[3 * e + k] * rt;
}

/** Find a ribbon frame at race progress `prog` on the main line (first ribbon that covers it). */
export function atProgress(t: Track, prog: number): { ribbon: Ribbon; i: number } {
  for (const r of t.ribbons) if (prog >= r.prog[0] && prog <= r.prog[r.n - 1]) { let lo = 0, hi = r.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.prog[m] <= prog) lo = m; else hi = m; } return { ribbon: r, i: lo }; }
  const r = t.ribbons[0]; return { ribbon: r, i: 0 };
}

/** Highest ribbon surface at or below y in the column (x,z). Writes point, normal, height above it (7 numbers); false if there is none. */
export function surfaceBelow(ix: TrackIndex, x: number, y: number, z: number, out: Float32Array): boolean {
  const c = ix.column(x, z); let best = -1e9;
  for (let k = 0; k < c.length; k++) {
    const g = c[k]; if (ix.segYMin[g] > y || ix.segYMax[g] < best) continue;
    const r = ix.track.ribbons[ix.segRibbon[g]], e = ix.segI[g], a = 3 * e, { P, T, N, U } = r, R = r.R[e]; if (U[a + 1] < 0.3) continue;
    const hh = T[a] * T[a] + T[a + 2] * T[a + 2], nn = N[a] * N[a] + N[a + 2] * N[a + 2]; if (hh < 0.05 || nn < 0.05) continue;
    const dx = x - P[a], dz = z - P[a + 2], u = (dx * T[a] + dz * T[a + 2]) / hh, L = r.S[e + 1] - r.S[e]; if (u < -0.1 || u > L + 0.1) continue;
    const l = ((dx - T[a] * u) * N[a] + (dz - T[a + 2] * u) * N[a + 2]) / nn, wl = R * Math.sin(Math.min(r.aL[e], 1.5)), wr = R * Math.sin(Math.min(r.aR[e], 1.5)); if (l < -wl || l > wr) continue;
    const q = Math.sqrt(Math.max(1e-6, R * R - l * l)), sy = P[a + 1] + T[a + 1] * u + N[a + 1] * l + U[a + 1] * (R - q); if (sy > y || sy < best) continue;
    best = sy; out[0] = x; out[1] = sy; out[2] = z; for (let j = 0; j < 3; j++) out[3 + j] = (U[a + j] * q - N[a + j] * l) / R;
  }
  if (best < -1e8) return false; out[6] = y - best; return true;
}
