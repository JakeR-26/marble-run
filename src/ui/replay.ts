import type { Ctx } from './ctx.ts';
import { button, h, text } from './dom.ts';
import { cleanName } from './store.ts';

/** Over the replay of the biggest shortcut: whose it was, and the way past it. */
export function replay(ctx: Ctx) {
  const who = h('b'), what = h('span'), skip = button('Skip', 'white small', () => ctx.hooks.skipReplay(), { 'data-snd': 'back' });
  const root = h('section.screen.replay', { attr: { 'aria-label': 'Replay' } }, h('span.rec', null, 'Replay'), h('div.cap', { attr: { role: 'status' } }, who, what), skip);
  function sync() { const c = ctx.hooks.replay(); if (!c) return; const s = ctx.hooks.session(), name = cleanName(c.name) || 'A mystery marble'; text(who, s?.mySlot === c.slot ? 'You' : name); text(what, ` skipped ${c.metres} metres`); }
  return { root, sync, show() { sync(); skip.focus({ preventScroll: true }); } };
}
