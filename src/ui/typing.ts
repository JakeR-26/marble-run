import { button, h, text } from './dom.ts';

/** Letters on the screen, for typing a name or a room code with a controller. */
export function typing(close: () => void) {
  let to: HTMLInputElement | null = null; const out = h('output.typed'), title = h('h2');
  const put = (v: string) => { if (!to) return; to.value = v.slice(0, to.maxLength > 0 ? to.maxLength : 60); to.dispatchEvent(new Event('input', { bubbles: true })); text(out, to.value || '\u00a0'); };
  const add = (c: string) => put((to?.value ?? '') + (to?.classList.contains('code') || !/[a-z ]$/i.test(to?.value ?? '') || / $/.test(to?.value ?? '') ? c : c.toLowerCase()));
  const keys = h('div.letters', null, ...'1234567890QWERTYUIOPASDFGHJKL-ZXCVBNM'.split('').map((c) => h('button', { type: 'button', on: { click: () => add(c) } }, c)), h('button.wide', { type: 'button', on: { click: () => add(' ') } }, 'Space'));
  const finish = () => { const t = to; to = null; t?.dispatchEvent(new Event('change', { bubbles: true })); root.hidden = true; close(); t?.focus({ preventScroll: true }); };
  const root = h('div.cover', { hidden: true }, h('div.box.typing', { attr: { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Letters' } }, title, out, keys, h('div.acts', null, button('Delete', 'white', () => put((to?.value ?? '').slice(0, -1)), { 'data-snd': 'back' }), button('Done', 'yellow', finish))));
  return { root, finish, back() { if (to?.value) put(to.value.slice(0, -1)); else finish(); }, open(el: HTMLInputElement) { to = el; text(title, el.getAttribute('aria-label') ?? el.closest('label')?.querySelector('span')?.textContent ?? 'Name'); text(out, el.value || '\u00a0'); root.hidden = false; (keys.children[10] as HTMLElement).focus(); } };
}
