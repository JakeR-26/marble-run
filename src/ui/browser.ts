import { CATALOG } from '../track/tracks/catalog.ts';
import type { TrackCard } from '../track/tracks/catalog.ts';
import { button, h, radios, text } from './dom.ts';
import type { Ctx } from './ctx.ts';
import { mark } from './stars.ts';
import { MAP, drawMap } from './map.ts';
import { SIZES, WORLDS, length, worldName } from './match.ts';

export interface BrowserHooks { title(): string; /** track in the slot being filled */ current(): string | null; /** race numbers that use this track */ used(id: string): number[]; pick(id: string): void; close(): void; /** the filters changed */ filtered?(): void }

/** Every track as a card with a little map, filtered by world, length and words. Used by the lobby and between races. */
export function browser(ctx: Ctx, o: BrowserHooks) {
  let world = 'any', size = 'any', words = '', sort = 'world', raf = 0;
  const title = h('h2'), found = h('p.found', { attr: { role: 'status' } });
  const worlds = radios('World', 'worlds', [{ id: 'any', label: 'All' }, ...WORLDS.filter((w) => CATALOG.some((c) => c.theme === w.id)).map((w) => ({ ...w, body: Object.assign(h('i.sw1'), { style: `background:${MAP[w.id].bg}` }) }))], (id) => { world = id; filter(); });
  const sizes = radios('Length', 'sizes', [{ id: 'any', label: 'Any length' }, ...SIZES], (id) => { size = id; filter(); });
  const sorts = radios('Order', 'sizes', [{ id: 'world', label: 'By world' }, { id: 'stars', label: 'Top rated' }], (id) => { sort = id; arrange(); filter(); });
  const search = h('input.find', { type: 'text', maxLength: 24, placeholder: 'Find a track', autocomplete: 'off', spellcheck: false, attr: { 'aria-label': 'Find a track' }, on: { input: () => { words = search.value.toLowerCase().trim(); filter(); } } });
  const cards = CATALOG.map((c, at) => {
    const cv = h('canvas', { width: 336, height: 176, attr: { 'aria-hidden': 'true' } }), tag = h('span.used', { hidden: true }), stars = mark(ctx);
    const el = h('button.tcard', { type: 'button', tabIndex: -1, attr: { 'data-snd': 'pick' }, on: { click: () => { focus(el); o.pick(c.id); } } }, cv, tag, h('b', null, c.name), stars.el, h('small.blurb', null, c.blurb), h('small.meta', null, worldName(c.theme), h('span', null, length(c.par))));
    return { c, at, el, cv, tag, stars, done: false };
  });
  const none = h('p.none', { hidden: true }, 'Nothing like that in the toy box.'), grid = h('div.cards', { attr: { role: 'group', 'aria-label': 'Tracks' } }, ...cards.map((e) => e.el), none);
  const done = button('Done', 'blue', () => o.close(), { 'data-snd': 'back' });
  const root = h('div.browse', { hidden: true }, h('header', null, title, search, done), h('div.filters', null, sizes.root, sorts.root, worlds.root, found), grid);

  const match = (c: TrackCard) => (world === 'any' || c.theme === world) && (size === 'any' || c.size === size) && (!words || (c.name + ' ' + c.blurb + ' ' + worldName(c.theme)).toLowerCase().includes(words));
  function focus(el: HTMLElement) { for (const e of cards) e.el.tabIndex = e.el === el ? 0 : -1; }
  /** Only when asked: cards must not move about while somebody is choosing. */
  function arrange() { const R = ctx.ratings, key = (c: TrackCard) => (sort === 'stars' ? R.rank(c.id) : 0); cards.sort((a, b) => key(b.c) - key(a.c) || a.at - b.at); grid.append(...cards.map((e) => e.el), none); }
  function filter() {
    let n = 0, first: HTMLElement | null = null; for (const e of cards) { const ok = match(e.c); e.el.hidden = !ok; if (ok) { n++; first ??= e.el; } }
    worlds.set(world); sizes.set(size); sorts.set(sort); none.hidden = n > 0; text(found, n + (n === 1 ? ' track' : ' tracks')); if (first && !cards.some((e) => !e.el.hidden && e.el.tabIndex === 0)) focus(first); grid.scrollTop = 0; paint(); o.filtered?.();
  }
  /** A few maps per frame, visible ones first. */
  function paint() { cancelAnimationFrame(raf); const go = () => { const t = performance.now(); for (const e of cards) if (!e.done && !e.el.hidden) { drawMap(e.cv, e.c); e.done = true; if (performance.now() - t > 6) { raf = requestAnimationFrame(go); return; } } }; raf = requestAnimationFrame(go); }
  grid.addEventListener('keydown', (e) => {
    const l = cards.filter((x) => !x.el.hidden).map((x) => x.el), i = l.indexOf(document.activeElement as HTMLButtonElement); if (i < 0) return;
    const cols = Math.max(1, l.filter((x) => x.offsetTop === l[0].offsetTop).length), d = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols, Home: -i, End: l.length - 1 - i } as Record<string, number>)[e.key]; if (d === undefined) return;
    e.preventDefault(); const j = Math.max(0, Math.min(l.length - 1, i + d)); if (j !== i) { focus(l[j]); l[j].focus(); }
  });
  function sync() {
    if (root.hidden) return; text(title, o.title()); const cur = o.current();
    for (const e of cards) { const u = o.used(e.c.id), says = e.stars.set(e.c.id), on = e.c.id === cur; e.el.classList.toggle('on', on); e.el.setAttribute('aria-pressed', String(on)); const t = u.length ? (u.length > 1 ? 'Races ' : 'Race ') + u.join(', ') : ''; e.tag.hidden = !t; text(e.tag, t); e.el.setAttribute('aria-label', `${e.c.name}, ${worldName(e.c.theme)}, ${length(e.c.par)}${says}. ${e.c.blurb}${t ? ' ' + t + '.' : ''}`); }
  }
  return {
    root, sync,
    /** Tracks that pass the filters. */
    pool: () => CATALOG.filter(match), get filtered() { return world !== 'any' || size !== 'any' || !!words; },
    show() { world = size = 'any'; words = search.value = ''; root.hidden = false; arrange(); const cur = cards.find((e) => e.c.id === o.current()); if (cur) focus(cur.el); filter(); sync(); const to = cur ?? cards[0]; if (cur) cur.el.scrollIntoView({ block: 'nearest' }); to?.el.focus({ preventScroll: true }); },
    hide() { root.hidden = true; cancelAnimationFrame(raf); },
  };
}
