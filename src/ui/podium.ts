import type { PlayerInfo } from '../types.ts';
import { matchOf, standing } from '../game/protocol.ts';
import type { Award } from '../game/protocol.ts';
import type { Ctx } from './ctx.ts';
import { button, h, ordinal, text } from './dom.ts';
import { thumb, thumbCanvas } from './marble.ts';
import { cardName } from './match.ts';
import { rater } from './stars.ts';
import { cleanName } from './store.ts';

const sec = (ms: number) => (ms / 1000).toFixed(ms < 1000 ? 2 : 1) + ' s';
/** Title and small print of an award; `on` = name of the track it happened on. */
const AWARD: Record<Award['kind'], (v: number, on: string) => [string, string]> = {
  shortcut: (v, on) => ['Creative route', v + ' m skipped on ' + on],
  falls: (v) => ['Frequent flyer', v === 1 ? 'The only fall of the match' : v + ' falls in all'],
  photo: (v, on) => ['By a whisker', 'Won ' + on + ' by ' + (v < 10 ? 'nothing at all' : sec(v))],
  margin: (v, on) => ['Miles ahead', 'Won ' + on + ' by ' + sec(v)],
  clean: () => ['Glued on', 'Not one fall all match'],
  knocks: (v) => ['Dodgem driver', v + ' knocks given and taken'],
};

/** The end of a match: top three, everybody's points, awards. */
export function podium(ctx: Ctx, again: () => void) {
  const S = () => ctx.hooks.session(), title = h('h1'), sub = h('p.sub'), paid = h('p.purse'), list = h('tbody'), races = h('tr'), table = h('div.final', null, h('table', null, h('thead', null, races), list)), awards = h('ul.awards'), note = h('p.note', null, 'Waiting for the host'), heading = h('h2'), confetti = h('div.confetti', { attr: { 'aria-hidden': 'true' } });
  const steps = [2, 1, 3].map((n) => { const cv = thumbCanvas(n === 1 ? 300 : 240), name = h('b'), pts = h('small'); return { n, cv, name, pts, el: h('li', { className: 'step' + n }, h('div.hero', null, cv, name, pts), h('div.block', null, h('span', null, String(n)), h('sup', null, ordinal(n)))) }; });
  const replay = button('Play it again', 'yellow big', again, { 'data-snd': 'start' }), lobby = button('Back to the lobby', 'blue', () => S()?.toLobby(), { 'data-snd': 'back' }), leave = button('Leave', 'white', () => ctx.leave(), { 'data-snd': 'back' });
  const RT = rater(ctx), root = h('div.podium', { hidden: true }, h('div.show', null, h('div.rays', { attr: { 'aria-hidden': 'true' } }), h('header', null, title, sub), h('ul.steps', null, ...steps.map((s) => s.el)), awards), h('div.panel', null, heading, table, RT.root, h('div.foot', null, paid, note, replay, lobby, leave)), confetti);
  let last = '';
  function sync() {
    const s = S(); if (!s) return; const st = s.state, won = matchOf(st).won, wins = (p: PlayerInfo) => won.filter((w) => w.slot === p.slot && w.name === p.name).length, ko = st.knockout, score = (p: PlayerInfo) => (!ko ? p.points + ' points' : st.out[p.slot] ? 'Knocked out' : 'Finalist');
    RT.sync(); const all = standing(st), nm = (p?: { name: string }) => cleanName(p?.name) || 'Mystery marble', hst = s.isHost;
    replay.hidden = !hst; lobby.hidden = !hst || st.voting; text(replay.firstChild!, st.voting ? 'New match' : 'Play it again'); replay.title = st.voting ? 'Back to the lobby, to vote on the first track' : 'Same tracks, new match'; note.hidden = hst; text(paid, `You have ${ctx.wallet.points} points to spend on your marble`); paid.hidden = ctx.solo || !ctx.wallet.points; leave.hidden = hst && !ctx.solo;
    const sig = JSON.stringify([all.map((p) => [p.slot, p.name, p.points, p.look]), st.out, matchOf(st)]); if (sig === last) return; last = sig;
    text(title, all[0]?.slot === s.mySlot ? 'You won the match' : nm(all[0]) + ' wins the match'); title.classList.toggle('long', title.textContent!.length > 24);
    const w = all[0] ? wins(all[0]) : 0; text(heading, ko ? 'How it ended' : 'Final scores'); text(sub, ko ? 'Last marble standing out of ' + all.length : st.rounds + ' races, ' + all.length + ' marbles, ' + (w ? w + (w === 1 ? ' win' : ' wins') + ' for the champion' : 'and not a single win for the champion'));
    for (const q of steps) { const p = all[q.n - 1]; q.el.classList.toggle('nobody', !p); q.el.classList.toggle('mine', p?.slot === s.mySlot); if (!p) continue; thumb(q.cv, p.look); text(q.name, nm(p)); text(q.pts, score(p)); }
    const { places } = matchOf(st), fin = (i: number) => i === st.rounds - 1; root.style.setProperty('--n', String(places.length));
    races.replaceChildren(h('th.who', { colSpan: 3 }, 'Place in each race'), ...places.map((_, i) => h('th', { title: 'Race ' + (i + 1) + ': ' + cardName(st.playlist[i]) }, ko && fin(i) ? 'F' : String(i + 1))), h('th.c', null, ko ? '' : 'Total'));
    list.replaceChildren(...all.map((p, i) => { const cv = thumbCanvas(96); thumb(cv, p.look); return h('tr', { className: p.slot === s.mySlot ? 'mine' : '' }, h('td.n', null, String(i + 1)), h('td.mug', null, cv), h('td.who', null, nm(p)), ...places.map((r, k) => { const v = r[p.slot] ?? 0; return h('td', { className: 'at p' + (v < 0 ? 'x' : v), title: (v ? (v < 0 ? 'Didn\u2019t finish' : v + ordinal(v)) : 'Not in it') + ', ' + cardName(st.playlist[k]) }, h('i', null, v < 0 ? 'DNF' : v ? String(v) : '\u2013')); }), h('td.c', null, ko ? (st.out[p.slot] ? 'Out' : 'Final') : String(p.points))); }));
    awards.replaceChildren(...matchOf(st).awards.map((a) => { const [t, d] = AWARD[a.kind](a.value, a.race ? cardName(st.playlist[a.race - 1]) : ''), p = all.find((q) => q.slot === a.slot), cv = thumbCanvas(96); if (p) thumb(cv, p.look); return h('li', null, cv, h('div', null, h('small.t', null, t), h('b', null, nm(a)), h('small', null, d))); }));
  }
  function show() {
    last = ''; root.hidden = false; sync(); root.scrollTop = 0;
    const st = S()?.state, cols = (st ? standing(st) : []).slice(0, 3).flatMap((p) => [p.look.a, p.look.b]); if (!cols.length) cols.push('#ffc61a');
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) confetti.replaceChildren(...Array.from({ length: 44 }, (_, i) => { const e = h('i'), r = Math.random; e.style.cssText = `left:${(r() * 100).toFixed(1)}%;background:${cols[i % cols.length]};animation-delay:${(1.7 + r() * 2.2).toFixed(2)}s;animation-duration:${(2.4 + r() * 1.8).toFixed(2)}s;--x:${Math.round(r() * 16 - 8)}rem;--r:${Math.round(r() * 1400 - 700)}deg`; return e; }));
    (S()?.isHost ? replay : leave).focus({ preventScroll: true });
  }
  return { root, sync, show, hide() { root.hidden = true; confetti.replaceChildren(); } };
}
