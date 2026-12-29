/** Menus without a mouse: moving the focus towards what lies in a direction, and pressing what has it. Used by controllers. */
export type Way = 'left' | 'right' | 'up' | 'down';
const KEY: Record<Way, string> = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
type Box = { left: number; right: number; top: number; bottom: number };

const scroller = (el: Element, root: Element) => { for (let e = el.parentElement; e && root.contains(e); e = e.parentElement) if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return null; };
const usable = (el: HTMLElement) => el.getClientRects().length > 0 && !el.closest('[inert]') && getComputedStyle(el).visibility !== 'hidden';
/** Everything that can have the focus; a colour picker cannot be worked with a controller. */
const all = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled):not([type=color])')].filter(usable);
export const focused = (root: HTMLElement) => { const a = document.activeElement as HTMLElement | null; return a && root.contains(a) && usable(a) ? a : null; };
export function focusFirst(root: HTMLElement) { const l = all(root); (l.find((e) => e.matches('.btn.big')) ?? l[0])?.focus(); }
const sideways = (w: Way) => w === 'left' || w === 'right';

/** Cost of going from a to b in a direction, or -1 if b does not lie there. Straight ahead beats near but off to the side. */
export function cost(a: Box, b: Box, w: Way): number {
  const h = sideways(w), ahead = w === 'right' ? b.left - a.right : w === 'left' ? a.left - b.right : w === 'down' ? b.top - a.bottom : a.top - b.bottom;
  const mid = (h ? b.left + b.right - a.left - a.right : b.top + b.bottom - a.top - a.bottom) / 2 * (w === 'right' || w === 'down' ? 1 : -1); if (mid <= 1 || ahead < -0.5 * (h ? Math.min(a.right - a.left, b.right - b.left) : Math.min(a.bottom - a.top, b.bottom - b.top))) return -1;
  const off = h ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right), lean = Math.abs(h ? b.top + b.bottom - a.top - a.bottom : b.left + b.right - a.left - a.right) / 2;
  return Math.max(0, ahead) + off * 4 + (off > 0 ? 40 : 0) + lean * 0.15;
}

/** `held`: the direction is still held from before; then a slider stops at its end instead of letting the focus go on. */
export function move(root: HTMLElement, w: Way, held = false): void {
  const at = focused(root); if (!at) return focusFirst(root);
  if (at instanceof HTMLInputElement && at.type === 'range' && sideways(w)) { const was = at.value; if (w === 'right') at.stepUp(); else at.stepDown(); if (at.value !== was) { at.dispatchEvent(new Event('input', { bubbles: true })); at.dispatchEvent(new Event('change', { bubbles: true })); return; } if (held) return; }
  const mine = scroller(at, root), a = at.getBoundingClientRect(); let best: HTMLElement | null = null, low = Infinity;
  for (const e of all(root)) {
    if (e === at) continue; const r = e.getBoundingClientRect(); let b: Box = r; const s = scroller(e, root);
    if (s && s !== mine && !s.contains(at)) { const c = s.getBoundingClientRect(); b = { left: r.left, right: r.right, top: Math.max(r.top, c.top), bottom: Math.min(r.bottom, c.bottom) }; if (b.bottom - b.top < Math.min(12, r.height / 2)) continue; } // scrolled out of sight in another list
    const c = cost(a, b, w); if (c >= 0 && c < low) { low = c; best = e; }
  }
  if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  else (mine ?? root).scrollBy({ top: w === 'down' ? 80 : w === 'up' ? -80 : 0 });
}
/** Handles that are moved with the arrow keys take them from here while they are held. */
export const arrow = (w: Way) => { document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: KEY[w], bubbles: true, cancelable: true })); };
/** Previous or next tab of the screen, if it has tabs. */
export function tab(root: HTMLElement, d: number) { const l = [...root.querySelectorAll<HTMLElement>('.tabs [role=radio]')].filter(usable), i = l.findIndex((e) => e.getAttribute('aria-checked') === 'true'); if (i < 0) return; const e = l[(i + d + l.length) % l.length]; e.click(); e.focus(); }
