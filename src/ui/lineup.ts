import { MAX_RACES } from '../types.ts';
import { isDouble, koPlan, koRounds, mixTracks } from '../game/protocol.ts';
import { CATALOG } from '../track/tracks/catalog.ts';
import type { TrackCard } from '../track/tracks/catalog.ts';
import { ballot } from './ballot.ts';
import type { Ctx } from './ctx.ts';
import { button, h, radios, stepper, svg, text } from './dom.ts';
import { drawMap } from './map.ts';
import { card, cardName, meta, total } from './match.ts';

const GRIP = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
/** The match, race by race. The host edits it, everybody else sees the same list. `aim`: the slot the track browser is filling (length of the list = a new one), or -1. */
export function lineup(ctx: Ctx, o: { aim(): number; open(slot: number): void; /** tracks "Surprise me" may draw from */ pool(): { cards: TrackCard[]; filtered: boolean } }) {
  const S = () => ctx.hooks.session(), ids = () => S()?.state.playlist ?? [], put = (l: string[]) => S()?.setPlaylist(l);
  const heading = h('h2'), rule = h('p.rule'), time = h('span.total'), list = h('ol.races');
  const count = stepper('Races', 1, MAX_RACES, String, (n) => { const l = ids(); if (S()?.state.voting) S()!.setRounds(n); else if (n < l.length) put(l.slice(0, n)); else { const rest = CATALOG.filter((c) => !l.includes(c.id)); put([...l, ...mixTracks(1, Math.random, rest.length ? rest : CATALOG, undefined, l)]); list.lastElementChild!.scrollIntoView({ block: 'nearest' }); } });
  /** No repeats, so a small choice can mean fewer races. */
  const mix = (n: number, pool: readonly TrackCard[]) => { if (!pool.length) { ctx.toast('No tracks like that. Loosen the filters a little.'); return; } const l = mixTracks(n, Math.random, pool); put(l); if (l.length < n) ctx.toast('Only ' + l.length + (l.length === 1 ? ' track fits' : ' tracks fit') + ', so that\u2019s the match.'); };
  const shorts = () => CATALOG.filter((c) => c.size === 'short');
  const surprise = button('Surprise me', 'yellow small', () => mix(ids().length, o.pool().cards)), short = button('All short', 'white small', () => mix(ids().length, shorts()), { title: 'As many races, all of them short' });
  const quick = h('div.quick', { attr: { role: 'group', 'aria-label': 'Quick picks' } }, surprise, short, button('Every world', 'white small', () => mix(Math.min(S()?.state.knockout ? ids().length : MAX_RACES, new Set(CATALOG.map((c) => c.theme)).size), CATALOG), { title: 'One race in each world' }), button('Clear', 'white small', () => { put(ids().slice(0, S()?.state.knockout ? koRounds(S()!.state.players.length)[0] : 1)); list.scrollTop = 0; }, { title: 'Keep only the first race' }));

  const rows = Array.from({ length: MAX_RACES }, (_, i) => {
    const num = h('b.num', null, String(i + 1)), cv = h('canvas', { width: 156, height: 104, attr: { 'aria-hidden': 'true' } }), name = h('b.nm'), sub = h('small'), dbl = h('small.dbl', { hidden: true }, '2\u00d7', h('i', null, ' points'));
    const slot = h('button.slot', { type: 'button', on: { click: () => o.open(i) } }, num, cv, h('span.tx', null, name, h('span.ln', null, sub, dbl)));
    const grip = h('button.grip', { type: 'button' }, svg(GRIP)), del = h('button.del', { type: 'button', on: { click: () => { const l = ids().slice(); l.splice(i, 1); if (l.length) put(l); } } }, h('span', null, '\u00d7'));
    grip.addEventListener('keydown', (e) => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!d) return; e.preventDefault(); if (move(i, i + d)) rows[i + d].grip.focus(); });
    grip.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); grip.focus({ preventScroll: true }); grip.setPointerCapture(e.pointerId); drag = { from: i, to: i, y: e.clientY, top: list.scrollTop }; el.classList.add('held'); });
    grip.addEventListener('pointermove', (e) => { if (drag?.from === i) dragTo(e.clientY); });
    const drop = () => { if (drag?.from !== i) return; const { from, to } = drag; drag = null; el.classList.remove('held'); for (const r of rows) r.el.style.transform = ''; if (move(from, to)) rows[to].grip.focus({ preventScroll: true }); };
    grip.addEventListener('pointerup', drop); grip.addEventListener('pointercancel', () => { if (drag?.from === i) { drag.to = i; drop(); } });
    const el = h('li.race', { hidden: true }, slot, grip, del); return { el, cv, name, sub, dbl, slot, grip, del };
  });
  const add = h('li.addrow', null, h('button.add', { type: 'button', on: { click: () => o.open(ids().length) } }, h('i.cross'), h('span', null, 'Add a race')));
  list.append(...rows.map((r) => r.el), add);
  let drag: { from: number; to: number; y: number; top: number } | null = null, shown = 0;
  function move(from: number, to: number) { const l = ids().slice(); if (to < 0 || to >= l.length || to === from) return false; l.splice(to, 0, l.splice(from, 1)[0]); put(l); return true; }
  /** The held row follows the finger, the others step aside; the list itself changes when it is dropped. */
  function dragTo(y: number) {
    if (!drag) return; const box = list.getBoundingClientRect(), H = rows.length > 1 && shown > 1 ? rows[1].el.offsetTop - rows[0].el.offsetTop : 60;
    if (y < box.top + 30) list.scrollTop -= 8; else if (y > box.bottom - 30) list.scrollTop += 8;
    const d = Math.max(-drag.from * H, Math.min((shown - 1 - drag.from) * H, y - drag.y + list.scrollTop - drag.top)); drag.to = drag.from + Math.round(d / H);
    for (let i = 0; i < shown; i++) rows[i].el.style.transform = i === drag.from ? `translateY(${d}px)` : i > drag.from && i <= drag.to ? `translateY(${-H}px)` : i < drag.from && i >= drag.to ? `translateY(${H}px)` : '';
  }
  const V = ballot(ctx), style = radios('Kind of match', 'who2', [{ id: 'points', label: 'Points' }, { id: 'knockout', label: 'Knockout' }], (id) => S()?.setKnockout(id === 'knockout')),
    mode = radios('Who picks the tracks', 'who2', [{ id: 'vote', label: 'Vote tracks' }, { id: 'list', label: 'I pick' }], (id) => S()?.setVoting(id === 'vote'));
  const root = h('div.lineup', null, h('header', null, heading, time, count.root), h('div.kinds', null, style.root, mode.root), rule, quick, V.root, list);

  function sync() {
    const s = S(); if (!s) return; const st = s.state, l = st.playlist, host = s.isHost, aim = o.aim(), n = st.rounds, vote = st.voting;
    const ko = st.knockout, field = st.players.length, [min, max] = ko ? koRounds(field) : [1, MAX_RACES], plan = koPlan(field, n), end = plan.pop()!, both = plan.includes(1) && plan.includes(2);
    text(heading, ko && !host ? 'Knockout' : 'The match'); style.root.hidden = !host; style.set(ko ? 'knockout' : 'points'); rule.hidden = !ko && (vote || !host); root.classList.toggle('ko', ko);
    const spell = !ko ? '' : plan.length ? `${both ? 'The lowest one or two' : plan[0] === 2 ? 'The lowest two' : 'The lowest'} on points ${both || plan[0] === 2 ? 'go' : 'goes'} out after each race. ${end} race the final, first home wins.` : 'Too few racers to knock anybody out. Add some bots.'; text(rule, [spell, vote || !host ? '' : total(l) + ' in all.'].filter(Boolean).join(' '));
    mode.root.hidden = !host || ctx.solo; mode.set(vote ? 'vote' : 'list'); V.root.hidden = !vote; list.hidden = vote; if (vote) V.sync('Vote for the first race', isDouble(st, 1));
    if (drag && n !== shown) { drag = null; for (const r of rows) { r.el.style.transform = ''; r.el.classList.remove('held'); } } shown = n;
    root.classList.toggle('ro', !host); text(time, [host ? '' : n + (n === 1 ? ' race' : ' races'), vote || host ? '' : total(l).toLowerCase()].filter(Boolean).join(', ')); count.set(n, host, min, max); count.root.hidden = !host; quick.hidden = !host || vote; add.hidden = !host || n >= max; add.classList.toggle('aim', aim === n);
    rows.forEach((r, i) => { const id = l[i]; r.el.hidden = !id; if (!id) return; const c = card(id), nm = cardName(id); drawMap(r.cv, c); text(r.name, nm); text(r.sub, meta(c)); r.dbl.hidden = !isDouble({ round: i + 1, rounds: n, knockout: ko }); r.el.classList.toggle('aim', i === aim);
      r.slot.disabled = !host; r.grip.hidden = r.del.hidden = !host; r.del.disabled = n <= min; r.grip.disabled = n < 2; if (host) { r.slot.setAttribute('aria-label', `Race ${i + 1}: ${nm}, ${meta(c)}. Change track`); r.grip.setAttribute('aria-label', `Move race ${i + 1}, ${nm}: up and down arrows`); r.grip.title = 'Drag to move'; r.del.setAttribute('aria-label', `Remove race ${i + 1}, ${nm}`); } else r.slot.removeAttribute('aria-label'); });
    short.disabled = !shorts().length; text(surprise.firstChild!, o.pool().filtered ? 'Mix these' : 'Surprise me');
  }
  return { root, sync, reveal(i: number) { (i < ids().length ? rows[i].el : add).scrollIntoView({ block: 'nearest' }); }, top() { list.scrollTop = 0; } };
}
