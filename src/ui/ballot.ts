import { MAX_PLAYERS } from '../types.ts';
import { chances, countVotes } from '../game/protocol.ts';
import type { Ctx } from './ctx.ts';
import { h, text } from './dom.ts';
import { drawMap } from './map.ts';
import { thumb, thumbCanvas } from './marble.ts';
import { card, cardName, meta } from './match.ts';
import { mark } from './stars.ts';
import { cleanName } from './store.ts';

/** The tracks on offer for the next race, with the marbles of the people who want each. Used in the lobby and between races. */
export function ballot(ctx: Ctx) {
  const S = () => ctx.hooks.session(), title = h('h3'), turnout = h('span', { attr: { role: 'status' } }), dbl = h('small.dbl', { hidden: true }, 'Double points');
  /** One little marble per seat; it moves to the track its owner votes for. */
  const heads = Array.from({ length: MAX_PLAYERS }, () => thumbCanvas(96));
  const rows = [0, 1, 2].map((k) => {
    const cv = h('canvas', { width: 264, height: 176, attr: { 'aria-hidden': 'true' } }), name = h('b'), sub = h('small'), blurb = h('small.blurb'), fans = h('span.fans'), n = h('b.n'), stars = mark(ctx);
    return { cv, name, stars, sub, blurb, fans, n, el: h('button.choice', { type: 'button', attr: { 'data-snd': 'pick' }, on: { click: () => { const s = S(), id = s?.state.ballot[k]; if (id) s!.vote(id); } } }, cv, h('span.tx', null, name, sub, blurb, fans), h('span.odds', null, n, stars.el)) };
  });
  const root = h('div.ballot', { hidden: true }, h('header', null, title, dbl, turnout), ...rows.map((r) => r.el));
  /** Runs a light over the tracks that got votes until it stops on the one drawn. */
  let key = '', timer = 0;
  function spin(drawn: number, odds: number[]) {
    const run = odds.flatMap((c, k) => (c > 0 ? [k] : [])), still = matchMedia('(prefers-reduced-motion:reduce)').matches, last = 13, at = run.indexOf(drawn); let i = still || run.length < 2 ? last : 0;
    const step = () => {
      const k = run[(((at + i - last) % run.length) + run.length) % run.length], end = i === last; rows.forEach((r, q) => { r.el.classList.toggle('hot', q === k); r.el.classList.toggle('lost', end && q !== k); });
      if (run.length > 1) ctx.hooks.sound?.(end ? 'pick' : 'tap'); if (end) { rows[drawn].el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); text(turnout, cardName(S()?.state.ballot[drawn] ?? '') + '!'); } else timer = window.setTimeout(step, 60 + i * i++ * 1.7);
    };
    step();
  }
  function sync(label: string, double: boolean) {
    const s = S(); if (!s) return; const st = s.state, people = st.players.filter((p) => !p.bot && p.connected), count = countVotes(st), odds = chances(st), voted = people.filter((p) => st.votes[p.slot] >= 0).length;
    const now = st.drawn < 0 ? '' : st.ballot.join() + st.drawn; text(title, label); dbl.hidden = !double; if (!now) text(turnout, people.length < 2 ? '' : voted === people.length ? 'Everyone has voted' : voted + ' of ' + people.length + ' voted');
    rows.forEach((r, k) => {
      const id = st.ballot[k], c = card(id); r.el.hidden = !id; if (!id) return; drawMap(r.cv, c); text(r.name, cardName(id)); text(r.sub, meta(c)); text(r.blurb, c?.blurb ?? '');
      const says = r.stars.set(id), mine = st.votes[s.mySlot] === k, fans = people.filter((p) => st.votes[p.slot] === k), want = fans.map((p) => heads[p.slot]); for (const p of fans) { thumb(heads[p.slot], p.look); heads[p.slot].title = cleanName(p.name); }
      if (want.length !== r.fans.children.length || want.some((e, i) => r.fans.children[i] !== e)) r.fans.replaceChildren(...want);
      text(r.n, Math.round(odds[k] * 100) + '%'); r.el.classList.toggle('none', !odds[k]); r.el.classList.toggle('on', mine); r.el.setAttribute('aria-pressed', String(mine));
      r.el.setAttribute('aria-label', `${cardName(id)}, ${meta(c)}${says}. ${c?.blurb ?? ''} ${count[k]} ${count[k] === 1 ? 'vote' : 'votes'}, ${Math.round(odds[k] * 100)}% chance${fans.length ? ': ' + fans.map((p) => cleanName(p.name)).join(', ') : ''}`);
    });
    if (now === key) return; key = now; clearTimeout(timer); for (const r of rows) r.el.classList.remove('hot', 'lost');
    if (now) { text(turnout, 'Drawing\u2026'); root.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); spin(st.drawn, odds); }
  }
  return { root, sync };
}
