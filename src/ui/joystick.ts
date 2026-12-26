import { EASE_STEPS, IN_BOOST, IN_BRAKE, IN_EASE, IN_LEFT, IN_RIGHT } from '../types.ts';
import { h } from './dom.ts';

const DEAD = 0.15, FULL = 0.9; // of the radius: below nothing, above all of the steering
/** Input bits for a stick at x (right), y (down), each -1..1. */
export function stickBits(x: number, y: number): number {
  let b = y > 0.55 ? IN_BRAKE : y < -0.35 ? IN_BOOST : 0; const a = Math.abs(x);
  if (a > DEAD) b |= (x < 0 ? IN_LEFT : IN_RIGHT) | ((EASE_STEPS - Math.min(EASE_STEPS, Math.ceil(((a - DEAD) / (FULL - DEAD)) * EASE_STEPS))) << IN_EASE);
  return b;
}

/** Thumb stick. A touch anywhere in its zone brings the ring to the thumb; letting go sends it home. */
export function joystick(change: () => void) {
  const knob = h('div.knob'), ring = h('div.ring', null, h('i.l'), h('i.r'), h('i.u'), h('i.d'), knob), root = h('div.stick', { attr: { 'aria-hidden': 'true' } }, ring);
  let id = -1, cx = 0, cy = 0, R = 1, bits = 0;
  const set = (b: number) => { if (b !== bits) { bits = b; change(); } };
  function move(e: PointerEvent) {
    let x = (e.clientX - cx) / R, y = (e.clientY - cy) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    knob.style.transform = `translate(${(x * R).toFixed(1)}px,${(y * R).toFixed(1)}px)`; set(stickBits(x, y));
  }
  function reset() { id = -1; root.classList.remove('held'); knob.style.transform = ring.style.transform = ''; set(0); }
  root.addEventListener('pointerdown', (e) => {
    if (id >= 0) return; e.preventDefault(); id = e.pointerId; root.setPointerCapture(id); root.classList.add('held');
    const r = ring.getBoundingClientRect(), half = r.width / 2, hx = r.left + half, hy = r.top + half; R = half * 0.72;
    cx = e.clientX; cy = e.clientY; // wherever the thumb lands is the middle, also when that puts part of the ring off the screen
    ring.style.transform = `translate(${cx - hx}px,${cy - hy}px)`; move(e);
  });
  root.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) root.addEventListener(t, (e) => { if (e.pointerId === id) reset(); });
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  return { root, reset, get bits() { return bits; } };
}
