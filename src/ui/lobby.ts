import { MAX_PLAYERS, MAX_RACES } from '../types.ts';
import { CATALOG } from '../track/tracks/catalog.ts';
import type { Ctx } from './ctx.ts';
import { browser } from './browser.ts';
import { button, h, stepper, text } from './dom.ts';
import { lineup } from './lineup.ts';
import { thumb, thumbCanvas } from './marble.ts';
import { cardName } from './match.ts';
import { cleanName } from './store.ts';
import { rechargeTime } from '../sim/world.ts';

async function copy(s: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(s); return true; } catch { /* file:// or no permission */ }
  const t = h('textarea', { value: s }); t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* no */ } t.remove(); return ok;
}

export function lobby(ctx: Ctx) {
  const S = () => ctx.hooks.session();
  const web = /^https?:$/.test(location.protocol);
  const code = h('strong.roomcode'), codeWrap = h('div.ticket', null, h('div', null, h('span.lab', null, 'Room code'), code),
    h('div.copies', null, button('Copy code', 'white small', async () => { const c = S()?.state.code ?? ''; ctx.toast(await copy(c) ? 'Code copied. Go and pester someone.' : 'Couldn\u2019t copy. It\u2019s ' + c); }),
      web ? button('Copy invite link', 'blue small', async () => { const u = location.href.split('#')[0] + '#' + (S()?.state.code ?? ''); ctx.toast(await copy(u) ? 'Link copied. Go and pester someone.' : u, 5000); })
        : h('p.fileinfo', null, 'Send your friends this game file and the code.')));
  const soloHead = h('div.ticket.solo', null, h('h2', null, 'Practice'), h('p', null, 'Just you and some very average drivers.'));
  let kickArm = -1, kickT = 0;
  const seats = Array.from({ length: MAX_PLAYERS }, (_, i) => {
    const cv = thumbCanvas(144), name = h('b'), sub = h('small'), kick = h('button.kick', { type: 'button', hidden: true, on: { click: () => {
      if (kickArm === i) { S()?.kick(i); kickArm = -1; } else { kickArm = i; clearTimeout(kickT); kickT = window.setTimeout(() => { kickArm = -1; sync(); }, 2600); } sync(); } } }, h('span', null, '\u00d7'));
    const bubble = h('div.say', { hidden: true }), el = h('li.seat', null, h('div.well', null, cv), name, sub, kick, bubble); return { el, cv, name, sub, kick, bubble, t: 0 };
  });
  const count = h('span.count');
  let aim = -1; // which race the open track browser fills; length of the list = a new one
  const list = () => S()?.state.playlist ?? [], covers = () => !matchMedia('(min-width:761px)').matches; // on a phone the browser hides the line-up
  const B = browser(ctx, {
    title: () => (aim < list().length ? 'Pick race ' + (aim + 1) : 'Add a race'), current: () => list()[aim] ?? null, used: (id) => list().flatMap((x, i) => (x === id ? [i + 1] : [])), close: () => browse(-1), filtered: () => L.sync(),
    pick(id) { const l = list().slice(), fresh = aim >= l.length; l[aim] = id; S()?.setPlaylist(l); if (!fresh) { if (covers()) browse(-1); } else if (list().length > aim) { aim++; if (covers()) ctx.toast('Race ' + aim + ': ' + cardName(id)); if (aim >= MAX_RACES) browse(-1); else { sync(); L.reveal(aim); } } },
  });
  const L = lineup(ctx, { aim: () => aim, open: (i) => browse(i), pool: () => ({ cards: aim < 0 ? [...CATALOG] : B.pool(), filtered: aim >= 0 && B.filtered }) });
  function browse(i: number) { if (i >= 0 && !S()?.isHost) return; const was = aim; aim = i; left.hidden = i >= 0; root.classList.toggle('browsing', i >= 0); if (i < 0) { B.hide(); if (was >= 0) start.focus({ preventScroll: true }); } else if (was < 0) B.show(); sync(); if (i >= 0) L.reveal(i); }
  const bots = stepper('Bots up to', 0, MAX_PLAYERS, (n) => (n < 2 ? 'No bots' : String(n)), (n) => S()?.setBots(n === 1 ? (S()!.state.bots ? 0 : 2) : n)); // one racer is no race
  /** One of the host's sliders for how the marbles behave; everybody else sees only what it says. */
  const slide = (key: 'steer' | 'hop' | 'dash', label: string, says: (v: number) => string) => {
    const el = h('input', { id: 'mr-' + key, type: 'range', min: '0', max: '1', step: '0.05', on: { input: () => { say(+el.value); }, change: () => { S()?.setFeel({ [key]: +el.value }); ctx.hooks.sound?.('pick'); } } }), out = h('output');
    const say = (v: number) => { el.style.setProperty('--v', v * 100 + '%'); text(out, says(v)); };
    return { row: h('div.steer', null, h('label', { htmlFor: 'mr-' + key }, label), el, out), set(v: number, hst: boolean) { el.hidden = !hst; if (document.activeElement !== el || !hst || +el.value === v) { el.value = String(v); say(v); } } };
  };
  const amount = (v: number) => v.toFixed(2).replace(/0$/, '') + (v === 0 ? ', none' : v < 0.45 ? ', less' : v <= 0.55 ? ', normal' : v < 0.95 ? ', more' : ', most');
  const steer = slide('steer', 'Steering', amount), hop = slide('hop', 'Jump height', amount), dash = slide('dash', 'Dash recharge', (v) => (v === 0 ? 'No dashing' : 'Every ' + rechargeTime(v).toFixed(1).replace('.0', '') + ' s'));
  const start = button('Start the race', 'green big', () => S()?.start(), { 'data-snd': 'start' }), ready = button('I\u2019m ready', 'green big', () => { const s = S(), me = s?.state.players.find((p) => p.slot === s.mySlot); if (s) s.setReady(!me?.ready); }), note = h('p.note');
  const left = h('div.left', null, h('header', null, codeWrap, soloHead), h('ul.tray', null, ...seats.map((s) => s.el)),
      h('nav', null, button('Leave', 'white', () => ctx.leave(), { 'data-snd': 'back' }), button('Customise', 'blue', () => ctx.customise()), button('Settings', 'white', () => ctx.pause()), bots.root, count), h('div.feel', null, steer.row, hop.row, dash.row));
  const root = h('section.screen.lobby', { attr: { 'aria-label': 'Lobby' } }, left, B.root, h('div.panel', null, L.root, h('div.foot', null, note, ready, start)));

  function sync() {
    const s = S(); if (!s) return; const st = s.state, solo = ctx.solo, hst = s.isHost;
    codeWrap.hidden = solo; soloHead.hidden = !solo; text(code, st.code); code.classList.toggle('long', st.code.length > 7);
    const people = st.players.filter((p) => p.connected && !p.bot); let spare = Math.max(0, st.bots - st.players.length);
    seats.forEach((q, i) => {
      const p = st.players.find((e) => e.slot === i), bot = p ? p.bot : spare > 0; if (!p && bot) spare--;
      q.el.className = 'seat' + (p ? (p.connected ? '' : ' gone') : bot ? ' bot' : ' empty') + (p?.slot === s.mySlot ? ' mine' : '') + (p && !p.bot && (p.ready || solo) ? ' ready' : '');
      q.cv.hidden = !p; if (p) thumb(q.cv, p.look);
      text(q.name, p ? cleanName(p.name) || 'Mystery marble' : bot ? 'Bot' : 'Empty');
      text(q.sub, !p || p.bot || solo ? '' : !p.connected ? 'Lost signal' : p.host ? (p.ready ? 'Host, ready' : 'Host') : (p.ready ? 'Ready, ' : '') + (p.ping >= 0 ? Math.round(p.ping) + ' ms' : 'here'));
      const can = hst && !!p && !p.bot && i !== s.mySlot; q.kick.hidden = !can; if (can) { const arm = kickArm === i; q.kick.classList.toggle('arm', arm); text(q.kick.firstChild!, arm ? 'Kick?' : '\u00d7'); q.kick.setAttribute('aria-label', arm ? 'Really kick ' + p.name : 'Kick ' + p.name); }
    });
    text(count, solo ? '' : people.length + ' of ' + MAX_PLAYERS + ' here');
    if (!hst && aim >= 0) return browse(-1); if (aim > st.playlist.length) aim = st.playlist.length; L.sync(); B.sync();
    bots.set(st.bots, hst); root.classList.toggle('poll', st.voting); if (st.voting && aim >= 0) return browse(-1); steer.set(st.steer, hst); hop.set(st.hop, hst); dash.set(st.dash, hst); 
    const me = st.players.find((p) => p.slot === s.mySlot), set = people.filter((p) => p.ready).length, all = set === people.length, alone = people.length < 2, off = st.drawn >= 0;
    text(start.firstChild!, !alone ? 'Start now' : st.rounds > 1 ? 'Start the match' : 'Start the race'); start.hidden = !hst; start.disabled = off; start.classList.toggle('green', alone); start.classList.toggle('white', !alone); ready.hidden = hst && alone; ready.disabled = off;
    text(ready.firstChild!, me?.ready ? 'Undo ready' : 'I\u2019m ready'); ready.classList.toggle('green', !me?.ready); ready.classList.toggle('blue', !!me?.ready);
    text(note, solo || off ? '' : alone ? (hst ? 'Nobody else yet. You can still race.' : '') : all ? 'Everyone\u2019s ready' : hst || me?.ready ? set + ' of ' + people.length + ' ready' : st.voting ? 'Vote for a track, then say you\u2019re ready' : 'The host picks the tracks'); note.hidden = !note.textContent;
  }
  return {
    root, sync,
    show() { sync(); L.top(); (ready.hidden ? start : ready).focus({ preventScroll: true }); },
    hide() { browse(-1); clearTimeout(kickT); kickArm = -1; }, closeBrowser() { if (aim < 0) return false; browse(-1); return true; },
    say(slot: number, word: string) { const q = seats[slot]; if (!q) return; text(q.bubble, word); q.bubble.hidden = false; clearTimeout(q.t); q.t = window.setTimeout(() => { q.bubble.hidden = true; }, 2200); },
  };
}
