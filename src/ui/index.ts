import type { SimEvent } from '../types.ts';
import css from './ui.css';
import matchCss from './match.css';
import display from './fonts/titan-one-latin-400-normal.woff2';
import body from './fonts/rubik-latin-600-normal.woff2';
import type { Ctx } from './ctx.ts';
import { customise } from './customise.ts';
import { h } from './dom.ts';
import { EMOTES } from './emotes.ts';
import { cardName } from './match.ts';
import { chances, countVotes } from '../game/protocol.ts';
import { hud } from './hud.ts';
import { lobby } from './lobby.ts';
import { menu } from './menu.ts';
import { notice, pause } from './overlay.ts';
import { replay } from './replay.ts';
import { results } from './results.ts';
import { cleanName, loadProfile, loadSettings, openRatings, openWallet, saveProfile, saveSettings } from './store.ts';
import type { FlashKind, HudData, Screen, UI, UIHooks } from './types.ts';
export type { FlashKind, HudData, Quality, Screen, Settings, UI, UIHooks } from './types.ts';

export function createUI(root: HTMLElement, hooks: UIHooks): UI {
  const style = h('style', { textContent: `@font-face{font-family:MRDisplay;src:url(${display}) format("woff2")}@font-face{font-family:MRBody;src:url(${body}) format("woff2")}\n${css}\n${matchCss}` }); document.head.append(style); root.classList.add('mr');
  const prof = loadProfile(); let screen: Screen = 'none', before: 'menu' | 'lobby' = 'menu', connecting = false, failed = false, refocus: HTMLElement | null = null, dead = false;
  const toasts = h('div.toasts', { attr: { role: 'status', 'aria-live': 'polite' } });
  const ctx: Ctx = {
    hooks, name: prof.name, look: prof.look, settings: loadSettings(), solo: false, wallet: openWallet(), ratings: openRatings(), earned: 0, touch: matchMedia('(pointer: coarse)').matches,
    setProfile(name, look) { ctx.name = cleanName(name) || ctx.name; ctx.look = look; saveProfile({ name: ctx.name, look }); hooks.profile(ctx.name, look); },
    setSettings(s) { ctx.settings = { ...ctx.settings, ...s }; saveSettings(ctx.settings); H.settings(); hooks.settings(ctx.settings); },
    toast(t, ms = 3200) { const e = h('div', null, t); toasts.append(e); while (toasts.children.length > 3) toasts.firstChild!.remove(); setTimeout(() => e.remove(), ms); },
    customise() { before = screen === 'lobby' ? 'lobby' : 'menu'; go('customise'); }, pause() { ui.setPaused(true); },
    host() { ctx.solo = false; ui.setConnecting('Setting up your room'); hooks.host(); }, join(code) { ctx.solo = false; ui.setConnecting('Looking for room ' + code); hooks.join(code); }, playSolo() { ctx.solo = true; hooks.playSolo(); },
    leave() { hooks.leave(); },
  };
  const shout = (n: number) => { const s = hooks.session(); if (s && (screen === 'lobby' || screen === 'race' || screen === 'results')) s.emote(n); };
  const M = menu(ctx), C = customise(ctx, () => { go(before === 'lobby' && hooks.session() ? 'lobby' : 'menu'); if (screen === 'lobby') ui.sync(); }), L = lobby(ctx), H = hud(ctx, shout), R = results(ctx), A = replay(ctx);
  const P = pause(ctx, () => ui.setPaused(false), () => !!hooks.session(), () => screen === 'race'), N = notice(ctx, () => { ui.setConnecting(null); hooks.cancelConnect(); }, () => { failed = false; N.set(null); block(); if (hooks.session()) hooks.leave(); else ui.showMenu(); });
  const views = { menu: M, customise: C, lobby: L, race: H, results: R, replay: A } as const, all = Object.values(views); for (const v of all) v.root.hidden = true;
  const layer = h('div.layer', null, ...all.map((v) => v.root)); root.append(layer, toasts, P.root, N.root);

  const block = () => { layer.inert = !P.root.hidden || !N.root.hidden; P.root.inert = !N.root.hidden; };
  function go(to: Exclude<Screen, 'connecting' | 'none'>) {
    if (screen === to) { if (to === 'race') H.show(); else if (to === 'menu') M.show(); else if (to !== 'customise') views[to].sync(); return; }
    const from = screen === 'none' ? null : views[screen as keyof typeof views]; if (from) { from.root.hidden = true; if ('hide' in from) from.hide(); }
    screen = to; root.dataset.s = to; const v = views[to]; v.root.hidden = false; v.show(); if (to === 'race') (document.activeElement as HTMLElement | null)?.blur?.();
  }
  /** Race points become points to spend, but only out of races against at least one other person. */
  function pay() {
    const s = hooks.session()!, st = s.state, me = st.players.find((p) => p.slot === s.mySlot), r = me && st.results.find((e) => e.slot === me.slot && e.name === me.name);
    ctx.earned = !ctx.solo && r && st.players.some((p) => !p.bot && p.slot !== me.slot) ? r.points : 0;
    if (ctx.earned) ctx.wallet.bank([st.code, st.round, ...st.results.map((e) => e.time)].join(), ctx.earned);
  }
  /** At the start of a race: what is at stake, and how the vote went. */
  function verdict() {
    const st = hooks.session()!.state; if (st.phase === 'countdown' && st.knockout && st.rounds > 1) ctx.toast(st.round === st.rounds ? 'The final. First across the line wins the match.' : st.cuts ? (st.cuts > 1 ? 'Lowest two on points go' : 'Lowest on points goes') + ' out after this race' : 'Nobody goes out this time', 4500);
    const k = st.ballot.indexOf(st.trackId); if (st.phase !== 'countdown' || k < 0 || st.players.filter((p) => !p.bot && p.connected).length < 2) return;
    const n = countVotes(st), name = cardName(st.trackId), c = Math.round(chances(st)[k] * 100); ctx.toast(!n[k] ? 'Nobody voted, so it\u2019s a lucky dip: ' + name : c === 100 ? name + ' got every vote' : name + ' came up, on a ' + c + '% chance', 3500);
  }
  const typing = () => { const a = document.activeElement as HTMLInputElement | null; return !!a && a.tagName === 'INPUT' && (a.type === 'text'); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) root.classList.add('kb'); // focus rings are for keyboard players
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (connecting) { ui.setConnecting(null); hooks.cancelConnect(); } else if (failed) return; else if (screen === 'replay' && P.root.hidden) hooks.skipReplay(); else if (!P.root.hidden) ui.setPaused(false); else if (typing()) (document.activeElement as HTMLElement).blur(); else if (screen === 'customise') (C.root.querySelector('.foot .btn') as HTMLElement).click(); else if (!(screen === 'lobby' && L.closeBrowser()) && !(screen === 'results' && R.closeBrowser()) && !H.closeShouts() && screen !== 'none') ui.setPaused(true);
      e.preventDefault(); return;
    }
    if (e.repeat || typing() || !P.root.hidden || failed) return;
    const n = /^(?:Digit|Numpad)([1-8])$/.exec(e.code); if (n) shout(+n[1] - 1);
  };
  const onClick = (e: Event) => { const b = (e.target as Element).closest?.('button'); if (b && !b.disabled) hooks.sound?.((b.dataset.snd as 'tap') ?? (b.getAttribute('role') === 'radio' ? 'pick' : 'tap')); };
  const onTouch = (e: PointerEvent) => { root.classList.remove('kb'); if (e.pointerType !== 'touch' || ctx.touch) return; ctx.touch = true; if (screen === 'race') H.touchMode(); };
  const onSeen = () => { const s = hooks.session(); if (!document.hidden && s?.isHost && !ctx.solo && screen === 'race' && s.state.players.some((p) => !p.host && !p.bot && p.connected)) ctx.toast('Keep this tab in front. Everyone\u2019s race runs on it.', 5000); };
  const onHash = () => { if (screen === 'menu') M.show(); };
  addEventListener('keydown', onKey); root.addEventListener('click', onClick, true); root.addEventListener('pointerdown', onTouch, true); document.addEventListener('visibilitychange', onSeen); addEventListener('hashchange', onHash);

  const ui: UI = {
    get screen() { return connecting ? 'connecting' : screen; },
    get opaque() { return screen === 'lobby' || screen === 'customise' || (screen === 'results' && R.covers); },
    get capturing() { return screen !== 'race' || !P.root.hidden || !N.root.hidden || typing(); },
    get name() { return ctx.name; }, get look() { return ctx.look; }, get settings() { return ctx.settings; }, get ratings() { return ctx.ratings; },
    showMenu() { connecting = false; ctx.solo = false; ui.setPaused(false); if (!failed) N.set(null); block(); go('menu'); },
    setConnecting(m) { connecting = m !== null; if (failed) return; N.set(m === null ? null : 'wait', m ?? ''); block(); },
    showLobby() { ui.setConnecting(null); go('lobby'); },
    showRace() { ui.setConnecting(null); go('race'); },
    showResults() { ui.setConnecting(null); go('results'); },
    refresh() { if (screen === 'lobby') L.sync(); else if (screen === 'results') R.sync(); else if (screen === 'race') H.identity(); else if (screen === 'replay') A.sync(); },
    sync() {
      const s = hooks.session(); if (!s) return; const p = s.state.phase, want = p === 'lobby' ? 'lobby' : p === 'results' ? (hooks.replay() ? 'replay' : 'results') : 'race'; if (want === 'results' && screen !== 'results') pay();
      if (want === screen || (screen === 'customise' && want === 'lobby')) ui.refresh(); else if (want === 'lobby') ui.showLobby(); else if (want === 'results') ui.showResults(); else if (want === 'replay') { ui.setConnecting(null); go('replay'); } else { ui.showRace(); verdict(); }
    },
    frame(d: HudData) { if (screen === 'race') H.frame(d); }, countdown(n) { H.setBig(n); }, event(e: SimEvent) { if (screen === 'race') H.event(e); }, flash(k: FlashKind, t) { H.flash(k, t); },
    emote(slot, n) { const s = hooks.session(), p = s?.state.players.find((e) => e.slot === slot); if (!s || !p || !EMOTES[n]) return; if (screen === 'lobby') L.say(slot, EMOTES[n].word); else if (screen === 'race') H.shout(cleanName(p.name), p.look.a, n, slot === s.mySlot); else if (screen === 'results') ctx.toast(cleanName(p.name) + ': ' + EMOTES[n].word, 2200); },
    toast: ctx.toast, warn(t) { H.warn(t); },
    showError(m) { const was = connecting; connecting = false; failed = true; P.root.hidden = true; N.set(was || screen === 'menu' ? 'error' : 'over', m); block(); },
    setPaused(open) { if (open === !P.root.hidden) return; if (open) { refocus = document.activeElement as HTMLElement | null; hooks.touchInput(0); P.show(); block(); P.focus(); } else { P.root.hidden = true; block(); if (refocus?.isConnected && screen !== 'race') refocus.focus({ preventScroll: true }); else (document.activeElement as HTMLElement | null)?.blur?.(); } },
    dispose() { if (dead) return; dead = true; M.hide(); C.hide(); R.hide(); H.hide(); H.dispose(); removeEventListener('keydown', onKey); root.removeEventListener('click', onClick, true); root.removeEventListener('pointerdown', onTouch, true); document.removeEventListener('visibilitychange', onSeen); removeEventListener('hashchange', onHash); layer.remove(); toasts.remove(); P.root.remove(); N.root.remove(); style.remove(); root.classList.remove('mr', 'kb'); },
  };
  H.settings(); hooks.settings(ctx.settings);
  return ui;
}
