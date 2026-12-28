import type { Ctx } from './ctx.ts';
import { button, h, text } from './dom.ts';
import { cleanName } from './store.ts';

/** Over the replays of the biggest shortcuts: whose this one was, and the way past it. */
export function replay(ctx: Ctx) {
  const who = h('b'), what = h('span'), skip = button('Skip', 'white small', () => ctx.hooks.skipReplay(), { 'data-snd': 'back' }), next = button('Next', 'yellow small', () => ctx.hooks.nextReplay(), { 'data-snd': 'tap' }), rec = h('span.rec', null, 'Replay');
  const root = h('section.screen.replay', { attr: { 'aria-label': 'Replay' } }, rec, h('div.cap', { attr: { role: 'status' } }, who, what), h('div.on', null, next, skip));
  function sync() { const c = ctx.hooks.replay(); if (!c) return; const s = ctx.hooks.session(), name = cleanName(c.name) || 'A mystery marble'; text(who, s?.mySlot === c.slot ? 'You' : name); text(what, ` skipped ${c.metres} metres`); text(rec, c.of > 1 ? `Replay ${c.nr} of ${c.of}` : 'Replay'); next.hidden = c.nr >= c.of; text(skip.firstChild!, c.nr < c.of ? 'Skip all' : 'Skip'); }
  return { root, sync, show() { sync(); (next.hidden ? skip : next).focus({ preventScroll: true }); } };
}
