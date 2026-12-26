import { MAX_PLAYERS } from '../types.ts';
import { countVotes } from '../game/protocol.ts';
import type { Ctx } from './ctx.ts';
import { h, text } from './dom.ts';
import { drawMap } from './map.ts';
import { thumb, thumbCanvas } from './marble.ts';
import { card, cardName, meta } from './match.ts';
import { cleanName } from './store.ts';

/** The tracks on offer for the next race, with the marbles of the people who want each. Used in the lobby and between races. */
export function ballot(ctx: Ctx) {
  const S = () => ctx.hooks.session(), title = h('h3'), turnout = h('span', { attr: { role: 'status' } }), dbl = h('small.dbl', { hidden: true }, 'Double points');
  /** One little marble per seat; it moves to the track its owner votes for. */
  const heads = Array.from({ length: MAX_PLAYERS }, () => thumbCanvas(96));
  const rows = [0, 1, 2].map((k) => {
    const cv = h('canvas', { width: 264, height: 176, attr: { 'aria-hidden': 'true' } }), name = h('b'), sub = h('small'), blurb = h('small.blurb'), fans = h('span.fans'), n = h('b.n');
    return { cv, name, sub, blurb, fans, n, el: h('button.choice', { type: 'button', attr: { 'data-snd': 'pick' }, on: { click: () => { const s = S(), id = s?.state.ballot[k]; if (id) s!.vote(id); } } }, cv, h('span.tx', null, name, sub, blurb, fans), n) };
  });
  const root = h('div.ballot', { hidden: true }, h('header', null, title, dbl, turnout), ...rows.map((r) => r.el));
  function sync(label: string, double: boolean) {
    const s = S(); if (!s) return; const st = s.state, people = st.players.filter((p) => !p.bot && p.connected), count = countVotes(st), voted = people.filter((p) => st.votes[p.slot] >= 0).length;
    text(title, label); dbl.hidden = !double; text(turnout, people.length < 2 ? '' : voted === people.length ? 'Everyone has voted' : voted + ' of ' + people.length + ' voted');
    rows.forEach((r, k) => {
      const id = st.ballot[k], c = card(id); r.el.hidden = !id; if (!id) return; drawMap(r.cv, c); text(r.name, cardName(id)); text(r.sub, meta(c)); text(r.blurb, c?.blurb ?? '');
      const mine = st.votes[s.mySlot] === k, fans = people.filter((p) => st.votes[p.slot] === k), want = fans.map((p) => heads[p.slot]); for (const p of fans) { thumb(heads[p.slot], p.look); heads[p.slot].title = cleanName(p.name); }
      if (want.length !== r.fans.children.length || want.some((e, i) => r.fans.children[i] !== e)) r.fans.replaceChildren(...want);
      text(r.n, count[k] ? String(count[k]) : ''); r.el.classList.toggle('on', mine); r.el.setAttribute('aria-pressed', String(mine));
      r.el.setAttribute('aria-label', `${cardName(id)}, ${meta(c)}. ${c?.blurb ?? ''} ${count[k]} ${count[k] === 1 ? 'vote' : 'votes'}${fans.length ? ': ' + fans.map((p) => cleanName(p.name)).join(', ') : ''}`);
    });
  }
  return { root, sync };
}
