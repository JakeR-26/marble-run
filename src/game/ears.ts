import type { Pad, Track } from '../types.ts';
import { flipperAngle, pistonUp, trapOpen } from '../sim/motion.ts';
import { F, STRIDE } from '../sim/world.ts';
import type { World } from '../sim/world.ts';
import type { Sound } from '../audio/sound.ts';

const NEAR = 24; // metres; further gadgets are never heard
/** Listens to the moving gadgets round one marble. They move by the clock, so this only has to notice when something slams. */
export class Ears {
  private track: Track | null = null; private at = new Float32Array(0); private was = new Float32Array(0); private hum = 0;

  private set(t: Track) {
    this.track = t; this.at = new Float32Array(t.pads.length * 3); this.was = new Float32Array(t.obstacles.length + t.pads.length).fill(NaN);
    t.pads.forEach((p, k) => { const r = t.ribbons[p.ribbon], m = (p.s0 + p.s1) / 2; let e = 0; while (e < r.n - 1 && r.S[e] < m) e++; for (let q = 0; q < 3; q++) this.at[k * 3 + q] = r.P[e * 3 + q]; });
  }
  /** time: the clock the gadgets run on. x,y,z and i: the marble we listen from. */
  update(w: World, i: number, time: number, x: number, y: number, z: number, dt: number, out: Sound) {
    const t = w.track; if (t !== this.track) this.set(t); const was = this.was, obs = t.obstacles;
    for (let k = 0; k < obs.length; k++) {
      const o = obs[k], dx = o.pos[0] - x, dy = o.pos[1] - y, dz = o.pos[2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > NEAR * NEAR) { was[k] = NaN; continue; }
      const an = o.phase + o.speed * time, b = was[k]; let v = 0;
      switch (o.kind) {
        case 'piston': v = pistonUp(an) > 0.5 ? 1 : 0; if (v > b) out.gadget('piston', Math.sqrt(d2)); break;
        case 'windmill': v = Math.floor(an / (Math.PI / 2)); if (v !== b && b === b) out.gadget('windmill', Math.sqrt(d2)); break;
        case 'hammer': v = Math.sin(an) > 0 ? 1 : 0; if (v !== b && b === b) out.gadget('hammer', Math.sqrt(d2)); break;
        case 'flipper': v = flipperAngle(0, o.speed, time) ? 1 : 0; if (v > b) out.gadget('flipper', Math.sqrt(d2)); break;
        default: continue;
      }
      was[k] = v;
    }
    let hum = 0; 
    for (let k = 0; k < t.pads.length; k++) {
      const p: Pad = t.pads[k], kind = p.kind; if (kind !== 'trap' && kind !== 'belt') continue;
      const dx = this.at[k * 3] - x, dy = this.at[k * 3 + 1] - y, dz = this.at[k * 3 + 2] - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), q = obs.length + k;
      if (kind === 'trap') { if (d > NEAR) { was[q] = NaN; continue; } const v = trapOpen(p, time) ? 1 : 0; if (v !== was[q] && was[q] === was[q]) out.gadget(v ? 'trapOpen' : 'trapShut', d); was[q] = v; }
      else if (kind === 'belt') { const l = Math.max(0, 1 - Math.max(0, d - (p.s1 - p.s0) / 2) / 14); if (l > hum) hum = l; }
    }
    if (hum !== this.hum) out.belt((this.hum = hum));
  }
}
