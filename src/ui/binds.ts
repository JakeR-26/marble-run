import { ACTIONS, reserved } from './controls.ts';
import type { Action, Device } from './controls.ts';
import type { Ctx } from './ctx.ts';
import { button, h, radios, text } from './dom.ts';
import { EMOTES } from './emotes.ts';

const NAMES: Partial<Record<Action, string>> = { left: 'Lean left', right: 'Lean right', slow: 'Slow a touch', boost: 'Boost after a reset', hop: 'Hop', dashLeft: 'Dash left', dashRight: 'Dash right', reset: 'Reset', menu: 'Menu', shouts: 'Pick a shout' };
export const actionName = (a: Action) => NAMES[a] ?? 'Shout: ' + EMOTES[+a.slice(5) - 1].word;

/** The sheet where every key and every controller button can be changed. `changed` runs after each change. */
export function binds(ctx: Ctx, close: () => void, changed: () => void) {
  const C = ctx.controls; let dev: Device = 'keys', wait: { a: Action; k: 0 | 1 } | null = null, waitT = 0, said = '';
  const tabs = radios('Controls for', 'seg two', [{ id: 'keys', label: 'Keyboard' }, { id: 'pad', label: 'Controller' }], (id) => { stop(); dev = id as Device; said = ''; sync(); });
  const note = h('p.how', { attr: { role: 'status' } });
  const rows = ACTIONS.map((a) => { const cells = ([0, 1] as const).map((k) => h('button.bind', { type: 'button', attr: { 'data-snd': 'pick' }, on: { click: () => listen(a, k) } })); return { a, cells, el: h('li', null, h('span', null, actionName(a)), ...cells) }; });
  const list = h('ul.binds', null, ...rows.map((r) => r.el)), done = button('Done', 'yellow big', () => { stop(); close(); }, { 'data-snd': 'back' });
  const reset = button('Back to normal', 'blue', () => { stop(); C.reset(dev); said = 'All back to how they were.'; sync(); changed(); });
  const root = h('div.cover', { hidden: true }, h('div.box.controls', { attr: { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Controls' } }, h('h2', null, 'Controls'), tabs.root, note, list, h('div.acts', null, done, reset)));

  function sync() {
    tabs.set(dev); reset.disabled = C.isDefault(dev);
    for (const r of rows) r.cells.forEach((b, k) => { const on = wait?.a === r.a && wait.k === k, n = C.name(dev, C[dev][r.a][k]); text(b, on ? (dev === 'keys' ? 'Press a key' : 'Press a button') : n || '\u2013'); b.classList.toggle('on', on); b.classList.toggle('unset', !n && !on); b.setAttribute('aria-label', `${actionName(r.a)}, ${k ? 'second' : 'first'} ${dev === 'keys' ? 'key' : 'button'}: ${on ? 'waiting' : n || 'none'}`); });
    text(note, said || (wait ? (dev === 'keys' ? 'Escape to keep it as it was, Backspace to clear it.' : 'Press the new button, or push a stick. Escape or a few seconds\u2019 wait keeps it as it was.') : dev === 'keys' ? 'Pick a box, then press the new key. Escape always opens the menu too.' : `Pick a box, then press the new button. ${C.name('pad', 'b2')} clears a box. In menus: d-pad or left stick to move, ${C.name('pad', 'b0')} to pick, ${C.name('pad', 'b1')} to go back.`));
  }
  function listen(a: Action, k: 0 | 1) { wait = { a, k }; said = ''; clearTimeout(waitT); waitT = window.setTimeout(() => { stop(); sync(); }, 8000); sync(); }
  function stop() { wait = null; clearTimeout(waitT); }
  function put(a: Action, k: 0 | 1, token: string) {
    const old = C[dev][a][k], hit = C.set(dev, a, k, token); stop(); said = hit ? `${C.name(dev, token)} was ${actionName(hit)}. ${old ? 'That is on ' + C.name(dev, old) + ' now.' : C[dev][hit].some(Boolean) ? 'That has its other ' + (dev === 'keys' ? 'key' : 'button') + ' left.' : 'That has nothing now.'}` : ''; sync(); changed();
  }
  return {
    root, sync, stop() { stop(); sync(); },
    /** The box waits for a key or for a controller button, and nothing else should get them. */
    get waiting(): Device | null { return wait ? dev : null; },
    key(code: string) { if (!wait) return; if (code === 'Escape') { stop(); said = ''; return sync(); } if (code === 'Backspace' || code === 'Delete') return put(wait.a, wait.k, ''); if (dev === 'pad') return; if (reserved(code)) { said = 'The browser needs that one. Try another.'; return sync(); } put(wait.a, wait.k, code); },
    button(token: string) { if (wait && dev === 'pad') put(wait.a, wait.k, token); },
    /** Empties the box that has the focus. */
    clear() { const r = rows.find((e) => e.cells.includes(document.activeElement as HTMLButtonElement)); if (r) put(r.a, r.cells.indexOf(document.activeElement as HTMLButtonElement) as 0 | 1, ''); },
    show() { dev = C.via; said = ''; stop(); root.hidden = false; list.scrollTop = 0; sync(); tabs.els[dev === 'keys' ? 0 : 1].focus({ preventScroll: true }); },
  };
}
