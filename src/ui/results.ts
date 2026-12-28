import type { PlayerInfo } from '../types.ts';
import { isDouble, matchOf, standing } from '../game/protocol.ts';
import { ballot } from './ballot.ts';
import { browser } from './browser.ts';
import type { Ctx } from './ctx.ts';
import { button, clock, h, ordinal, radios, text } from './dom.ts';
import { MAP, drawMap } from './map.ts';
import { thumb, thumbCanvas } from './marble.ts';
import { card, cardName, meta } from './match.ts';
import { podium } from './podium.ts';
import { mark, rater } from './stars.ts';
import { cleanName } from './store.ts';

const LINE: Record<number, string> = { 1: 'Gravity\u2019s favourite', 2: 'So close it stings', 3: 'Still counts as a medal' };
const plus = (n: number) => (n ? '+' + n : '0');
const TURN = 6000, STAGE = 8000; // ms on "This race" before the overall table, and on the last race before the podium
export function results(ctx: Ctx) {
  const S = () => ctx.hooks.session();
  const pos = h('b'), suf = h('sup'), line = h('h2'), sub = h('p'), paid = h('p.purse'), list = h('ol.board'), note = h('p.note'), heads = ['', '', '', ''].map((_, i) => h(i === 1 ? 'span.fh' : 'span'));
  let overall = false, touched = false, onPodium = false, picking = false, turnT = 0, stageT = 0, last = '';
  const views = radios('Table', 'seg2', [{ id: 'race', label: 'This race' }, { id: 'all', label: 'Overall' }], (id) => { touched = true; overall = id === 'all'; sync(); });
  const next = button('Next race', 'yellow big', () => { const s = S(); if (!s) return; if (s.state.round < s.state.rounds) s.next(); else if (s.state.rounds > 1) toPodium(); else again(); }, { 'data-snd': 'start' }), back = button('Back to the lobby', 'white', () => S()?.toLobby(), { 'data-snd': 'back' }), leave = button('Leave', 'white', () => ctx.leave(), { 'data-snd': 'back' });
  const cards = h('div.card', null, h('header', null, h('div.placed', null, pos, suf), h('div', null, line, sub, paid)), h('div.above', null, views.root, h('div.head', { attr: { 'aria-hidden': 'true' } }, ...heads)), list, h('div.foot', null, note, next, back, leave));
  const pips = h('ol.pips'), where = h('h3'), map = h('canvas.map', { width: 640, height: 300, attr: { 'aria-hidden': 'true' } }), nName = h('h2'), nMeta = h('p.meta'), nMark = mark(ctx), nBlurb = h('p.blurb'), dbl = h('p.dbl', null, 'Last race. Double points.'), change = button('Change track', 'white small', () => pick(true));
  const nextUp = h('div.nextup', null, h('div.pic', null, map, h('span.lab', null, 'Next up')), h('div.info', null, nName, h('div.sub', null, nMeta, nMark.el), nBlurb, dbl, change)), V = ballot(ctx), RT = rater(ctx), prog = h('div.prog', null, where, pips), side = h('aside.side', null, RT.root, prog, nextUp, V.root);
  const B = browser(ctx, { title: () => 'Pick race ' + ((S()?.state.round ?? 0) + 1), current: () => { const st = S()?.state; return st?.playlist[st.round] ?? null; }, used: (id) => (S()?.state.playlist ?? []).flatMap((x, i) => (x === id ? [i + 1] : [])), close: () => pick(false),
    pick(id) { const s = S(); if (s) { const l = s.state.playlist.slice(); l[s.state.round] = id; s.setPlaylist(l); } pick(false); } });
  const again = () => { const s = S(); if (!s) return; const vote = s.state.voting; s.toLobby(); if (!vote) s.start(); }, P = podium(ctx, again);
  const root = h('section.screen.results', { attr: { 'aria-label': 'Results' } }, cards, side, B.root, P.root);

  function pick(on: boolean) { const s = S(); if (on === picking || (on && !s?.isHost)) return; picking = on; cards.inert = side.inert = on; if (on) B.show(); else { B.hide(); if (!root.hidden) change.focus({ preventScroll: true }); } sync(); }
  function toPodium() { const s = S(); if (onPodium || !s || s.state.round < s.state.rounds || s.state.rounds < 2) return; onPodium = true; clearTimeout(stageT); cards.hidden = side.hidden = true; P.show(); }

  type Row = { slot: number; n: number; name: string; p?: PlayerInfo; cells: string[]; cls: string };
  /** One element per marble, so that the rows can slide to their new places. */
  const lis = new Map<number, { el: HTMLLIElement; cv: HTMLCanvasElement; n: HTMLElement; who: HTMLElement; cells: HTMLElement[] }>();
  function draw(rows: Row[], slide: boolean) {
    const was = new Map<number, number>(); if (slide) for (const [k, e] of lis) if (e.el.isConnected) was.set(k, e.el.offsetTop);
    list.replaceChildren(...rows.map((r) => {
      let e = lis.get(r.slot); if (!e) { const cv = thumbCanvas(96), n = h('b.n'), who = h('span.who'), cells = ['t', 'f', 'pt', 'c'].map((c) => h(`span.${c}` as 'span')); e = { el: h('li', null, n, cv, who, ...cells), cv, n, who, cells }; lis.set(r.slot, e); }
      if (r.p) thumb(e.cv, r.p.look); text(e.n, String(r.n)); text(e.who, cleanName(r.name) || 'Mystery marble'); r.cells.forEach((c, i) => text(e!.cells[i], c)); e.el.className = (r.slot === S()?.mySlot ? 'mine ' : '') + r.cls; return e.el;
    }));
    if (slide && !matchMedia('(prefers-reduced-motion:reduce)').matches) for (const r of rows) { const e = lis.get(r.slot)!.el, y = was.get(r.slot); if (y !== undefined && y !== e.offsetTop) e.animate([{ transform: `translateY(${y - e.offsetTop}px)` }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.3,0,.2,1)' }); }
  }

  function sync() {
    const s = S(); if (!s) return; const st = s.state, over = st.round >= st.rounds, cup = st.rounds > 1, dub = isDouble(st), me = st.results.find((r) => r.slot === s.mySlot), of = (slot: number) => st.players.find((p) => p.slot === slot), won = matchOf(st).won, ko = st.knockout && cup, gone = (slot: number) => (ko ? st.out[slot] : 0), fell = !!me && gone(me.slot) > 0, finalNext = ko && st.round + 1 === st.rounds;
    if (picking && (!s.isHost || over)) return pick(false); if (onPodium) return P.sync();
    const big = me && me.time >= 0 ? me.place : 0;
    pos.parentElement!.hidden = !me; text(pos, big ? String(big) : 'DNF'); text(suf, big ? ordinal(big) : ''); pos.classList.toggle('dnf', !big);
    if (ko && !over && (me || gone(s.mySlot))) text(line, fell ? 'You\u2019re knocked out' : me ? (finalNext ? 'You\u2019re in the final' : 'You\u2019re still in') : 'You\u2019re out, but you can heckle'); else text(line, LINE[big] ?? (big ? (me && me.falls > 3 ? 'The scenic route' : 'Room to roll') : me ? 'The track won this one' : gone(s.mySlot) ? 'That was the final' : 'You\u2019re in the next one'));
    text(sub, cardName(st.trackId) + (dub ? ', double points' : ko && over ? ', the final' : '')); text(paid, ctx.earned ? `+${ctx.earned} to spend on your marble, ${ctx.wallet.points} saved` : ''); paid.hidden = !ctx.earned; root.classList.toggle('cup', cup); root.classList.toggle('many', st.rounds > 11); views.root.hidden = !cup; views.set(overall ? 'all' : 'race');
    const sig = JSON.stringify([overall, dub, st.out, st.results, st.players.map((p) => [p.slot, p.points, p.look])]);
    if (sig !== last) {
      const slide = last !== '' && list.childElementCount > 0; last = sig;
      const gain = (slot: number) => st.results.find((r) => r.slot === slot)?.points ?? 0, table = standing(st), raced = (slot: number) => st.results.some((r) => r.slot === slot), old = (p: PlayerInfo) => (raced(p.slot) ? 0 : gone(p.slot));
      if (!overall) draw(st.results.map((r) => ({ slot: r.slot, n: r.place, name: r.name, p: of(r.slot), cls: 'p' + r.place + (dub ? ' dub' : '') + (gone(r.slot) ? ' out' : ''), cells: [r.time >= 0 ? clock(r.time / 1000, 2) : 'DNF', String(r.falls), plus(r.points), gone(r.slot) ? 'Out' : String(of(r.slot)?.points ?? 0)] })).sort((a, b) => a.n - b.n), slide);
      else {
        const before = [...st.players].sort((a, b) => old(a) - old(b) || b.points - gain(b.slot) - (a.points - gain(a.slot)) || a.slot - b.slot).map((p) => p.slot);
        draw(table.map((p, i) => { const d = before.indexOf(p.slot) - i; return { slot: p.slot, n: i + 1, name: p.name, p, cls: 'p' + (i + 1) + (d > 0 ? ' rose' : d < 0 ? ' sank' : '') + (gone(p.slot) ? ' out' : ''), cells: [st.round < 2 || !d || (ko && over) ? '' : (d > 0 ? 'Up ' : 'Down ') + Math.abs(d), '', raced(p.slot) ? plus(gain(p.slot)) : '', gone(p.slot) ? 'Out' : String(p.points)] }; }), slide);
      }
      (overall ? ['Moved', '', 'Points', 'Total'] : ['Time', 'Falls', dub ? 'Double' : 'Points', 'Total']).forEach((t, i) => text(heads[i], t));
    }
    RT.sync(); prog.hidden = !cup; if (!cup) nextUp.hidden = V.root.hidden = true; else {
      text(where, over ? (ko ? 'That was the final' : 'That was the last race') : 'Race ' + st.round + ' of ' + st.rounds + (ko ? ', ' + st.players.filter((p) => !st.out[p.slot]).length + ' still in' : ''));
      while (pips.children.length < st.rounds) pips.append(h('li', null, h('span'))); while (pips.children.length > st.rounds) pips.lastChild!.remove();
      [...pips.children].forEach((e, i) => { const w = i < st.round ? won[i] : null, p = w && of(w.slot); e.className = (i < st.round ? 'done' : i === st.round ? 'next' : '') + (isDouble(st, i + 1) ? ' x2' : ko && i + 1 === st.rounds ? ' fin' : ''); text(e.firstChild!, String(i + 1)); (e as HTMLElement).title = 'Race ' + (i + 1) + ': ' + (i < st.playlist.length ? cardName(st.playlist[i]) : 'up to the vote') + (w ? ', won by ' + (cleanName(w.name) || 'a mystery marble') : ''); (e as HTMLElement).style.background = p ? p.look.a : ''; });
      const c = card(st.playlist[st.round]); nextUp.hidden = over || st.voting; V.root.hidden = over || !st.voting; root.classList.toggle('poll', !V.root.hidden); if (!V.root.hidden) V.sync(finalNext ? 'Vote for the final' : 'Vote for race ' + (st.round + 1), isDouble(st, st.round + 1)); if (!nextUp.hidden) { drawMap(map, c); map.parentElement!.style.background = c ? MAP[c.theme].bg : ''; text(nName, cardName(st.playlist[st.round])); text(nMeta, meta(c)); nMark.set(st.playlist[st.round]); text(nBlurb, c?.blurb ?? ''); dbl.hidden = !isDouble(st, st.round + 1); change.hidden = !s.isHost; }
    }
    B.sync();
    const hst = s.isHost; next.hidden = !hst && !(over && cup); next.disabled = !over && st.drawn >= 0; back.hidden = !hst || (over && (cup || st.voting)); leave.hidden = hst && !ctx.solo; text(next.firstChild!, over ? (cup ? 'To the podium' : st.voting ? 'New match' : 'Race again') : finalNext ? 'Start the final' : isDouble(st, st.round + 1) ? 'Last race' : 'Next race');
    text(note, 'Waiting for the host'); note.hidden = hst || (over && cup);
  }
  function hide() { clearTimeout(turnT); clearTimeout(stageT); picking = onPodium = false; B.hide(); P.hide(); cards.inert = side.inert = false; cards.hidden = side.hidden = false; }
  return {
    root, sync, hide, get covers() { return onPodium; }, closeBrowser() { if (!picking) return false; pick(false); return true; },
    show() {
      hide(); last = ''; overall = touched = false; list.replaceChildren(); sync(); list.scrollTop = root.scrollTop = 0; if (!next.hidden) next.focus({ preventScroll: true }); else leave.focus({ preventScroll: true });
      const st = S()?.state; if (!st || st.rounds < 2) return;
      if (st.round >= st.rounds) stageT = window.setTimeout(toPodium, STAGE); else if (st.round > 1 || st.knockout) turnT = window.setTimeout(() => { if (!touched) { overall = true; sync(); } }, TURN);
    },
  };
}
