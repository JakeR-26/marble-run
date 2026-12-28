import { STARS } from '../game/ratings.ts';
import type { Ctx } from './ctx.ts';
import { h, radios, svg, text } from './dom.ts';
import { cardName } from './match.ts';

const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const people = (n: number) => n + (n === 1 ? ' player' : ' players');

/** A track's average, small, next to its name. Nothing while nobody has rated it. */
export function mark(ctx: Ctx) {
  const mean = h('span'), count = h('span.of'), el = h('span.mark', { hidden: true }, svg(STAR), mean, count);
  return { el, set(id: string | null | undefined) { const m = ctx.ratings.of(id ?? ''); el.hidden = !m.count; if (!m.count) return ''; text(mean, m.mean.toFixed(1)); text(count, '(' + m.count + ')'); el.title = 'Rated by ' + people(m.count); return `, ${m.mean.toFixed(1)} of ${STARS} stars from ${people(m.count)}`; } };
}

/** One to five stars for the track just raced. What the others think shows once you have had your say. */
export function rater(ctx: Ctx) {
  const title = h('b'), sub = h('small', { attr: { role: 'status' } });
  const track = () => ctx.hooks.session()?.state.trackId ?? '';
  const stars = radios('Stars', 'stars', Array.from({ length: STARS }, (_, i) => ({ id: String(i + 1), label: i ? i + 1 + ' stars' : '1 star', body: svg(STAR), showLabel: false })), (id) => { ctx.hooks.session()?.rate(track(), +id); sync(); });
  const root = h('div.rate', null, h('div', null, title, sub), stars.root);
  function sync() {
    const id = track(), mine = ctx.ratings.mine(id), m = ctx.ratings.of(id); root.hidden = !id; stars.root.setAttribute('aria-label', 'Stars for ' + cardName(id));
    text(title, cardName(id)); text(sub, mine ? `${m.mean.toFixed(1)} from ${people(m.count)}` : 'Rate this map');
    stars.set(String(mine)); if (!mine) stars.els[0].tabIndex = 0; stars.els.forEach((e, i) => e.classList.toggle('lit', i < mine));
  }
  return { root, sync };
}
