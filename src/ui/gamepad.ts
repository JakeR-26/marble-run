import { INPUTS, PadReader, familyOf, inputOf, tokenOf } from './controls.ts';
import type { Controls } from './controls.ts';
import type { Way } from './navigate.ts';

/** While the shouts are up, these pick one: the d-pad for the top row, the four round buttons for the bottom row, laid out as on the controller. */
export const SHOUT_BUTTONS = ['b14', 'b12', 'b13', 'b15', 'b2', 'b3', 'b0', 'b1'] as const;
const PICK = SHOUT_BUTTONS.map(inputOf), STICK_X = inputOf('a0+'), STICK_Y = inputOf('a1+');
const WAYS: [Way, number, number][] = [['left', 14, STICK_X - 1], ['right', 15, STICK_X], ['up', 12, STICK_Y - 1], ['down', 13, STICK_Y]];
export interface PadHooks {
  /** What the controller works right now. */ mode(): 'race' | 'shouts' | 'menu' | 'listen';
  /** A button went down; `renamed`: on another make of controller than before. */ used(renamed: boolean): void; heard(token: string): void; shout(n: number): void; openShouts(): void; menu(): void;
  move(w: Way, held: boolean): void; press(): void; back(): void; clear(): void; tab(d: number): void;
}
/** Controllers, once a frame: driving bits during a race, focus moves and presses everywhere else. */
export function gamepad(C: Controls, on: PadHooks) {
  const r = new PadReader(), was = new Uint8Array(INPUTS), fresh = new Uint8Array(INPUTS), mute = new Uint8Array(INPUTS); let mode = '', since = 0, way: Way | null = null, again = 0, there = false;
  const seen = () => { there = true; }; addEventListener('gamepadconnected', seen);
  return {
    dispose() { removeEventListener('gamepadconnected', seen); },
    poll(now: number): number {
      if (!there || !navigator.getGamepads) return 0; const pads = navigator.getGamepads(); if (!r.read(pads)) { there = false; was.fill(0); return 0; }
      let any = false; for (let i = 0; i < INPUTS; i++) { const d = r.down(i) ? 1 : 0; fresh[i] = d && !was[i] ? 1 : 0; was[i] = d; if (!d) mute[i] = 0; if (fresh[i]) any = true; }
      if (any) { let renamed = false; for (let k = 0; k < pads.length; k++) { const p = pads[k]; if (p?.connected && (p.buttons.some((b) => b.pressed) || p.axes.some((a) => Math.abs(a) > 0.5 && Math.abs(a) <= 1.1))) { const f = familyOf(p.id); renamed = f !== C.family; C.family = f; break; } } on.used(renamed); }
      const m = on.mode(); if (m !== mode) { if (mode && !(mode === 'race' && m === 'shouts') && !(mode === 'shouts' && m === 'race')) for (let i = 0; i < 32; i++) mute[i] = was[i]; mode = m; since = now; way = null; } // a button still held from the last screen does nothing on the next one
      const hit = (i: number) => fresh[i] === 1 && !mute[i];
      if (m === 'listen') { for (let i = 0; i < INPUTS; i++) if (hit(i)) { mute[i] = 1; on.heard(tokenOf(i)); break; } return 0; }
      if (m === 'menu') { if (document.hasFocus()) menu(now, hit); return 0; } // another window's game may be using it
      if (m === 'shouts') { const n = PICK.findIndex((i) => hit(i)); if (n >= 0) { mute[PICK[n]] = 1; on.shout(n); } }
      for (let i = 0; i < INPUTS; i++) if (mute[i]) r.now[i] = 0;
      for (let i = 0; i < INPUTS; i++) if (hit(i)) { const a = C.padAction(i); if (a === 'menu') { on.menu(); return 0; } if (a === 'shouts') { if (m === 'race') on.openShouts(); } else if (a?.startsWith('shout')) on.shout(+a.slice(5) - 1); }
      return C.padBits(r);
    },
  };
  /** Always the same buttons, whatever is set for the race, so that nobody can lock themselves out. */
  function menu(now: number, hit: (i: number) => boolean) {
    let to: Way | null = null; for (const [w, button, stick] of WAYS) if ((was[button] && !mute[button]) || (r.now[stick] > 0.6 && !mute[stick])) { to = w; break; }
    if (to !== way) { way = to; again = now + 380; if (to) on.move(to, false); } else if (to && now >= again) { again = now + 95; on.move(to, true); }
    if (hit(4)) on.tab(-1); else if (hit(5)) on.tab(1); else if (hit(0)) { if (now - since > 350) on.press(); } else if (hit(1)) on.back(); else if (hit(2)) on.clear();
    else if (hit(9)) on.menu();
  }
}
