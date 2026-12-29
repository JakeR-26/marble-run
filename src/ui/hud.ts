import type { SimEvent, Track } from '../types.ts';
import { IN_DASH, IN_HOP, IN_RESET, MAX_PLAYERS, STATUS } from '../types.ts';
import type { Callout, Drama } from '../game/drama.ts';
import { F, STRIDE, TUNE } from '../sim/world.ts';
import { isActive } from '../game/session.ts';
import type { World } from '../sim/world.ts';
import type { Action } from './controls.ts';
import { padName } from './controls.ts';
import type { Ctx } from './ctx.ts';
import { clock, h, ordinal, text } from './dom.ts';
import { EMOTES, emoteFace, emoteTile } from './emotes.ts';
import { joystick } from './joystick.ts';
import { card, cardName, meta } from './match.ts';
import { cleanName } from './store.ts';
import type { FlashKind, HudData } from './types.ts';

/** What the game loop adds to HudData. vp: view-projection; spots: drawn position of each marble, seen: whether it was drawn; tow: 0..1. */
export interface RaceView extends HudData { drama: Drama; /** emptied here */ calls: Callout[]; vp: Float32Array; seen: Uint8Array; spots: Float32Array; tow: number }

const CSS = `
.hud.pre>:not(.intro,.pausebtn,.shouts,.shoutbtn,.emos,.warn){visibility:hidden}
.intro{left:2rem;bottom:2rem;max-width:min(34rem,calc(100vw - 4rem));padding:.8rem 1.3rem .9rem;background:var(--yel);border-radius:1rem;box-shadow:0 .5rem 0 var(--yeld);display:grid;gap:.15rem}
.intro[hidden]{display:none}.intro b{font:400 2.4rem/1.05 MRDisplay,"Arial Black",sans-serif}.intro i{font-style:normal;opacity:.85}
@media (max-width:760px),(max-height:480px){.intro{left:1rem;bottom:1rem;max-width:calc(100vw - 6rem)}.intro b{font-size:1.7rem}.intro i{font-size:.95rem}}
.plate b,.plate sup{transform-origin:20% 60%}
.plate.up b,.plate.up sup{animation:placeup .34s cubic-bezier(.2,1.6,.4,1)}.plate.down b,.plate.down sup{animation:placedown .3s}
@keyframes placeup{0%{transform:scale(1.55)}100%{transform:scale(1)}}@keyframes placedown{0%{transform:scale(.62)}100%{transform:scale(1)}}
.gaps{margin-top:.75rem;width:11.2rem;background:var(--ink);color:#fff;border-radius:.7rem;padding:.3rem .65rem;font-size:.9rem;line-height:1.45}
.gaps div{display:flex;align-items:center;gap:.4rem;white-space:nowrap}.gaps span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.gaps i{width:0;height:0;border:.3rem solid transparent;flex:none}.gaps .a i{border-bottom:.5rem solid #7fe39b;margin-top:-.3rem}.gaps .b i{border-top:.5rem solid #ff9d94;margin-top:.3rem}
.gaps.hot .b{color:#ffd65a}
.feed{right:1.2rem;top:6.1rem;display:flex;flex-direction:column;align-items:flex-end;gap:.35rem}
.feed div{display:flex;align-items:center;gap:.5rem;background:var(--ink);color:#fff;border-radius:.6rem;padding:.35rem .75rem;max-width:24rem;font-size:.95rem;line-height:1.2}
.feed .mine{background:var(--yel);color:var(--ink)}.feed i{flex:none;width:.8rem;height:.8rem;border-radius:50%;box-shadow:0 0 0 .12rem #fff}
.flash{top:6.3rem}.mr .hud .flash{animation:slam .2s cubic-bezier(.2,1.5,.5,1)}@keyframes slam{from{transform:translateX(-50%) rotate(-7deg) scale(1.5)}to{transform:translateX(-50%) rotate(-2deg) scale(1)}}
.flash small{display:block;font:600 1.1rem/1.2 MRBody,sans-serif;margin-top:.15rem}
.flash.knock,.flash.lead,.flash.comeback{background:var(--grn);box-shadow:0 .5rem 0 var(--grnd)}
.flash.air,.flash.photo{background:var(--blu);box-shadow:0 .5rem 0 var(--blud)}
.flash.stretch{background:var(--ink);color:var(--yel);box-shadow:0 .5rem 0 #060b22}
.flash.finish b{display:block;font-size:6rem;line-height:.95}.flash.finish b sup{font-size:.4em;vertical-align:1.15em;line-height:0}.flash.finish em{display:block;font-style:normal;font-size:2.2rem;line-height:1.1}
.tow{left:50%;bottom:4.7rem;transform:translateX(-50%);background:#fff;color:var(--ink);border-radius:.7rem;padding:.35rem .9rem .3rem;font:400 1.1rem/1.2 MRDisplay,sans-serif;box-shadow:0 .25rem 0 #8fe6f5}
.dash{left:1.2rem;bottom:1.2rem;background:#fff;color:var(--ink);border-radius:.8rem;padding:.4rem .6rem .5rem;font:400 1.1rem/1 MRDisplay,sans-serif;opacity:.75}.dash[hidden]{display:none}.dash>div:first-child{display:flex;align-items:center;gap:.5rem}.dash .fuel{margin-top:.35rem}.dash.full{opacity:1;background:var(--yel)}
.speedo{right:5.6rem;bottom:1.2rem;width:8rem;height:5.4rem;background:var(--ink);color:#fff;border-radius:1rem;text-align:center;font:400 1.9rem/1 MRDisplay,"Arial Black",sans-serif;contain:strict}.speedo[hidden]{display:none}
.speedo svg{position:absolute;left:.5rem;top:.5rem;width:7rem;height:3.9rem}.speedo svg path{fill:none;stroke-width:9}.speedo em{position:absolute;left:3.85rem;top:.95rem;width:.3rem;height:3.05rem;border-radius:.15rem;background:linear-gradient(#fff 1.05rem,transparent 0);transform-origin:50% 100%;transform:rotate(-90deg)}
.speedo b{position:absolute;left:0;right:0;bottom:1.25rem;font-weight:400}.speedo small{position:absolute;left:0;right:0;bottom:.4rem;font:600 .8rem/1 MRBody,sans-serif}.touch .speedo{right:1.2rem;bottom:13.4rem}
.emo kbd{display:none;margin:0}.emos.gp .emo kbd{display:block;background:#fff;color:var(--ink);min-width:1.7rem;font-size:.95rem}
.tags{inset:0;overflow:hidden}.tags b{position:absolute;left:0;top:0;color:#fff;font-size:.82rem;line-height:1;white-space:nowrap;opacity:.88;-webkit-text-stroke:.2rem #16204a;paint-order:stroke fill}
.tags .you{font-size:1.25rem;color:var(--yel);opacity:1}
@media (max-width:760px){.touch .tow{bottom:13rem!important}.gaps{position:absolute;left:0;top:7.35rem;margin:0;width:8.9rem;font-size:.8rem}.tl .watch{margin-top:7.4rem}.feed{top:8.05rem;right:.7rem}.feed div{max-width:56vw;font-size:.82rem;padding:.3rem .55rem}.feed div:nth-last-child(n+3){display:none}
.mr .touch .shouts{top:14rem}.flash{top:12.6rem;width:max-content}.flash.finish b{font-size:4.6rem}.flash.finish em{font-size:1.7rem}.flash small{font-size:.95rem}.tow{bottom:8.6rem;font-size:1rem;white-space:nowrap}.tags b{font-size:.75rem}.mr .hud .speedo{left:.7rem;right:auto;top:15.4rem;bottom:auto;width:5.9rem;height:1.9rem;border-radius:.6rem;font-size:1.15rem}.speedo svg,.speedo em{display:none}.speedo b{left:.55rem;right:2.75rem;bottom:.35rem;text-align:right}.speedo small{left:auto;right:.55rem;bottom:.5rem}}
@media (max-height:500px) and (min-width:560px){.flash{top:5rem}.gaps{width:8.4rem;font-size:.78rem;margin-top:.6rem;padding:.2rem .5rem}.feed{top:5.1rem;right:.7rem}.feed div{font-size:.82rem;max-width:16rem;padding:.25rem .6rem}.feed div:nth-last-child(n+3){display:none}.tow{bottom:.8rem}.flash.finish b{font-size:4rem}.flash.finish em{font-size:1.5rem}.flash small{font-size:.9rem}.mr .hud .speedo{right:15rem;top:3.4rem;bottom:auto;width:5.9rem;height:1.9rem;border-radius:.6rem;font-size:1.15rem}.speedo svg,.speedo em{display:none}.speedo b{left:.55rem;right:2.75rem;bottom:.35rem;text-align:right}.speedo small{left:auto;right:.55rem;bottom:.5rem}}
@media (prefers-reduced-motion:reduce){.mr .hud .flash,.plate b,.plate sup{animation:none!important}}
`;
/** Metres a second to miles an hour, and where the dial ends. Its bands: cruising, quick, flying. */
const MPH = 2.237, DIAL = 110, BANDS = [['#7fe39b', 0, 35], ['#ffc61a', 35, 60], ['#ff6a5f', 60, 110]] as const;
const arc = (from: number, to: number) => { const p = (v: number) => { const a = Math.PI * (1 - v / DIAL); return (56 + 50 * Math.cos(a)).toFixed(1) + ' ' + (56 - 50 * Math.sin(a)).toFixed(1); }; return `M${p(from)}A50 50 0 0 1 ${p(to)}`; };
const ARROW: Record<string, string> = { b12: '\u2191', b13: '\u2193', b14: '\u2190', b15: '\u2192' };
const HOLD: Record<string, number> = { finish: 4500, stretch: 1900, photo: 2200 }, RANK: Record<string, number> = { finish: 9, stretch: 5, knock: 4, shortcut: 4, lead: 3, comeback: 3, fall: 3, air: 1 };

/** Race overlay. frame() runs every animation frame: it compares numbers and only touches the DOM on a change; nothing in it reads layout. */
export function hud(ctx: Ctx, emote: (n: number) => void) {
  const pos = document.createTextNode('-'), suf = document.createTextNode(''), of = document.createTextNode(''), time = document.createTextNode('0:00.0'), round = document.createTextNode(''), fps = document.createTextNode('');
  const plate = h('div.plate', null, h('b', null, pos), h('sup', null, suf), h('small', null, of)), clockEl = h('div.clock', null, h('b', null, time), h('small', null, round)), fpsEl = h('div.fps', { hidden: true }, fps);
  const dots = Array.from({ length: MAX_PLAYERS }, () => h('i')), lane = h('div.lane', null, ...dots), strip = h('div.strip', { attr: { 'aria-hidden': 'true' } }, lane, h('div.flag'));
  const big = h('div.count3', { hidden: true }), msg = h('div.flash', { hidden: true, attr: { role: 'status' } }), watch = h('div.watch', { hidden: true }), warnEl = h('div.warn', { hidden: true, attr: { role: 'alert' } });
  const bar = h('i'), how = h('span'), key = h('kbd', null, 'W'), boost = h('div.boost', { hidden: true }, h('div', null, how, key, h('span', null, ' to get going')), h('div.fuel', null, bar));
  const backHow = h('span'), backKey = h('kbd', null, 'R'), off = h('div.boost.off', { hidden: true }, h('div', null, backHow, backKey, h('span', null, ' to reset'))); let vOff = false;
  const gapRow = (cls: string) => { const name = document.createTextNode(''), sec = document.createTextNode(''); return { el: h(('div.' + cls) as 'div', { hidden: true }, h('i'), h('span', null, name), h('b', null, sec)), name, sec, who: -1, v: -1 }; };
  const gA = gapRow('a'), gB = gapRow('b'), gaps = h('div.gaps', { hidden: true, attr: { 'aria-hidden': 'true' } }, gA.el, gB.el), feed = h('div.feed', { attr: { role: 'log' } }), towEl = h('div.tow', { hidden: true });
  const tags = Array.from({ length: MAX_PLAYERS }, () => h('b', { hidden: true })), tagBox = h('div.tags', { attr: { 'aria-hidden': 'true' } }, ...tags);
  const shouts = h('div.shouts', { attr: { 'aria-hidden': 'true' } });
  const hint = h('div.keys', { hidden: true });
  const picks = EMOTES.map(() => h('kbd')), grid = h('div.emos', { hidden: true }, ...EMOTES.map((_, i) => { const e = emoteTile(i, () => { emote(i); grid.hidden = true; }); e.append(picks[i]); return e; })); let gridT = 0;
  const shoutBtn = h('button.shoutbtn', { type: 'button', attr: { 'aria-label': 'Shout something' }, on: { click: () => { clearTimeout(gridT); grid.classList.remove('gp'); grid.hidden = !grid.hidden; } } }, emoteFace(4)), menuBtn = h('button.pausebtn', { type: 'button', attr: { 'aria-label': 'Menu' }, on: { click: () => ctx.pause() } }, h('i'), h('i'));
  let bits = 0, held = 0; const send = () => { const b = stick.bits | held; if (b !== bits) { bits = b; ctx.hooks.touchInput(b); } }, stick = joystick(() => send());
  const pad = (cls: string, label: string, bit: number) => { const b = h(`button.pad.${cls}` as 'button', { type: 'button', tabIndex: -1 }, label), to = (on: boolean) => { b.classList.toggle('on', on); held = on ? held | bit : held & ~bit; send(); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); to(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => to(false)); b.addEventListener('contextmenu', (e) => e.preventDefault()); return b; };
  const hop = pad('hop', 'Hop', IN_HOP), back = pad('back', 'Reset', IN_RESET), lunge = pad('lunge', 'Dash', IN_DASH);
  const dashL = h('kbd'), dashR = h('kbd'), dashBar = h('i'), dash = h('div.dash', { attr: { 'aria-hidden': 'true' } }, h('div', null, dashL, 'Dash', dashR), h('div.fuel', null, dashBar)); let vDash = -1;
  const mph = document.createTextNode('0'), needle = h('em'), speedo = h('div.speedo', { attr: { 'aria-hidden': 'true' } }, needle, h('b', null, mph), h('small', null, 'mph')); let vMph = -1, vNeedle = -1, pace = 0;
  speedo.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 112 62">${BANDS.map(([c, a, b]) => `<path d="${arc(a, b)}" stroke="${c}"/>`).join('')}</svg>`);
  const pads = h('div.pads', { hidden: true }, stick.root, back, lunge, hop), words = () => {
    const C = ctx.controls, tag = C.tag.bind(C); text(how, ctx.touch ? 'Push up' : 'Hold '); key.hidden = ctx.touch; text(key, tag('boost') || '?'); text(backHow, ctx.touch ? 'Tap Reset' : 'Press '); off.lastElementChild!.lastElementChild!.textContent = ctx.touch ? ' to go back' : ' to reset'; backKey.hidden = ctx.touch; text(backKey, tag('reset') || '?');
    text(dashL, tag('dashLeft')); text(dashR, tag('dashRight')); dashL.hidden = !dashL.textContent; dashR.hidden = !dashR.textContent; vWatch = -2;
    // what does what; left and right of one stick or d-pad read as one
    const row = (label: string, ...a: Action[]) => { const n = a.map(tag).filter(Boolean), one = n.length === 2 && n[0].endsWith(' left') && n[1].endsWith(' right') && n[0].slice(0, -5) === n[1].slice(0, -6) ? [n[0].slice(0, -5)] : n; return one.length ? h('span', null, ...one.map((t) => h('kbd', null, t)), ' ' + label) : null; };
    const loud = C.via === 'keys' && C.keys.shout1[0] === 'Digit1' && C.keys.shout8[0] === 'Digit8' ? h('span', null, h('kbd', null, '1'), '\u2013', h('kbd', null, '8'), ' shout') : C.via === 'keys' && !tag('shouts') ? row('shout', 'shout1') : row('shout', 'shouts');
    hint.classList.toggle('long', C.via === 'pad'); hint.replaceChildren(...[row('lean', 'left', 'right'), row('slow a touch', 'slow'), row('hop', 'hop'), row('dash', 'dashLeft', 'dashRight'), row('reset', 'reset'), loud].filter((e) => e !== null));
  };
  const iName = h('b'), iMeta = h('span'), iBlurb = h('i'), intro = h('div.intro', { hidden: true }, iName, iMeta, iBlurb); let vPre = false;
  const root = h('section.hud', { attr: { 'aria-label': 'Race' } }, h('style', { textContent: CSS }), tagBox, h('div.tl', null, plate, gaps, watch), strip, feed, towEl, h('div.tr', null, clockEl, fpsEl), menuBtn, shouts, big, msg, boost, off, dash, speedo, hint, warnEl, grid, shoutBtn, pads, intro);

  // last values shown
  let vPlace = -1, vCount = -1, vTenth = -1, vBoost = -1, vBig: number | null = null, vWatch = -2, vFps = -1, tick = 0, manual = false, n = 0, laneW = 0, flashT = 0, moveT = 0, bigT = 0, lastKind = '', lastAt = 0, started = false, warnApp: string | null = null, vWarn = '';
  const dx = new Int32Array(MAX_PLAYERS).fill(-9999); let field = 0, wish = 0, wishN = 0; let world: World | null = null, track: Track | null = null;
  let W = innerWidth, H = innerHeight, rem = 16; const near = new Int8Array(4), nearD = new Float32Array(4), tx = new Int32Array(MAX_PLAYERS), ty = new Int32Array(MAX_PLAYERS); let vGrid = false, vTow = 0, towT = 0, msgRank = 0, msgUntil = 0;
  const names: string[] = [], colours: string[] = [];
  const measure = () => { laneW = lane.clientWidth; W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight; rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; dx.fill(-9999); }; const ro = new ResizeObserver(measure); ro.observe(lane); ro.observe(root);

  function setBig(v: number | null) {
    if (v === vBig) return; vBig = v; clearTimeout(bigT);
    if (v === null) { big.hidden = true; return; }
    big.textContent = v > 0 ? String(v) : 'GO!'; big.className = 'count3 n' + v; big.hidden = false; if (v > 0) return;
    bigT = window.setTimeout(() => { big.hidden = true; }, 900);
  }
  function flash(kind: FlashKind, t?: string) {
    const now = performance.now(); if (kind === lastKind && kind === 'edge' && now - lastAt < 1500) return; lastKind = kind; lastAt = now;
    msg.textContent = kind === 'edge' ? t ?? 'Over the edge!' : kind === 'shortcut' ? 'Shortcut! ' + (t ?? '') : t ?? ''; msg.className = 'flash ' + kind; msg.hidden = false;
    clearTimeout(flashT); flashT = window.setTimeout(() => { msg.hidden = true; }, kind === 'finish' ? 3500 : 1500);
  }
  function identity() { // names, colours, count: only when the room changes
    const s = ctx.hooks.session(); if (!s) return; const st = s.state; n = s.world?.n ?? st.players.length; field = s.world ? st.players.filter((p) => isActive(s, p.slot)).length : st.players.length;
    for (let i = 0; i < MAX_PLAYERS; i++) { const p = st.players.find((e) => e.slot === i); dots[i].hidden = !p || i >= n || !isActive(s, i); names[i] = cleanName(p?.name); colours[i] = p?.look.a ?? '#fff'; tags[i].textContent = names[i]; if (p) dots[i].style.background = p.look.a; dots[i].className = i === s.mySlot ? 'me' : ''; }
    round.data = st.knockout && st.rounds > 1 && st.round === st.rounds ? 'The final' : st.rounds > 1 ? 'Race ' + st.round + ' of ' + st.rounds : s.track?.name ?? ''; vWatch = -2;
    const me = st.players.find((p) => p.slot === s.mySlot); setWarn(me && !s.isHost && me.ping > 300 ? 'Slow connection, ' + Math.round(me.ping / 10) * 10 + ' ms' : null);
  }
  /** One banner at a time: a lesser one never cuts a greater one short. */
  function call(c: Callout, w: World | null, me: number) {
    const now = performance.now(); if (now - c.at > 2500) return;
    if (!c.banner) {
      const dot = h('i'); dot.style.background = colours[c.slot] ?? '#fff'; const el = h(c.mine ? 'div.mine' : 'div', null, dot, h('span', null, c.text)); feed.append(el); while (feed.children.length > 3) feed.firstChild!.remove(); setTimeout(() => el.remove(), 3600); return;
    }
    const rank = RANK[c.kind] ?? 2; if (now < msgUntil && rank < msgRank) return; msgRank = rank; const ms = HOLD[c.kind] ?? 1500; msgUntil = now + ms;
    if (c.kind === 'finish') { const n = parseInt(c.text), t = w && me >= 0 ? w.s[me * STRIDE + F.FINISH] / 120 : 0; msg.replaceChildren(h('b', null, String(n), h('sup', null, ordinal(n))), h('em', null, clock(t, 2)), h('small', null, c.sub)); }
    else msg.replaceChildren(c.text, c.sub ? h('small', null, c.sub) : '');
    msg.hidden = true; void msg.offsetWidth; msg.className = 'flash ' + (c.kind === 'fall' ? 'edge' : c.kind); msg.hidden = false; clearTimeout(flashT); flashT = window.setTimeout(() => { msg.hidden = true; msgRank = 0; }, ms);
  }
  /** Seconds to the neighbours in the running order. */
  function gapsTo(d: RaceView, w: World, who: number, on: boolean) {
    if (gaps.hidden === on) gaps.hidden = !on; if (!on) return; const { order, place, count } = d.drama, p = place[who];
    row(gA, p > 1 ? order[p - 2] : -1, p > 1 ? d.drama.gap(w, order[p - 2], who, d.time) : 0); const back = p < count ? order[p] : -1, g = back >= 0 ? d.drama.gap(w, who, back, d.time) : 9; row(gB, back, g); gaps.classList.toggle('hot', g < 0.5);
  }
  function row(r: typeof gA, who: number, sec: number) {
    if (who !== r.who) { if ((who < 0) !== (r.who < 0)) r.el.hidden = who < 0; r.who = who; r.name.data = who < 0 ? '' : names[who] ?? ''; r.v = -1; } if (who < 0) return;
    const v = Math.min(999, Math.round(sec * 10)); if (v !== r.v) { r.v = v; r.sec.data = (v / 10).toFixed(1); }
  }
  /** Names float well above the nearest few marbles: no plate behind them, never two on top of each other, none far off where the road is small. */
  function name(d: RaceView, on: boolean) {
    const P = d.spots, m = d.vp, me = d.watching, most = W < 760 ? 3 : 4; near.fill(-1); nearD.fill(on ? 24 * 24 : 0); const grid = d.time < 0; if (grid && on && d.seen[me]) near[0] = me; // the line-up: only show which one is yours
    if (on && !grid) for (let i = 0; i < MAX_PLAYERS; i++) { if (i === me || !d.seen[i]) continue; const x = P[i * 3] - P[me * 3], y = P[i * 3 + 1] - P[me * 3 + 1], z = P[i * 3 + 2] - P[me * 3 + 2], q = x * x + y * y + z * z; for (let k = 0; k < most; k++) if (q < nearD[k]) { for (let j = most - 1; j > k; j--) { nearD[j] = nearD[j - 1]; near[j] = near[j - 1]; } nearD[k] = q; near[k] = i; break; } }
    let shown = 0;
    for (let k = 0; k < most; k++) { const i = near[k]; if (i < 0) break; const x = P[i * 3], y = P[i * 3 + 1] + 1.15, z = P[i * 3 + 2], c = m[3] * x + m[7] * y + m[11] * z + m[15]; if (c < 4) continue; // nearly in the lens
      const X = Math.round(((m[0] * x + m[4] * y + m[8] * z + m[12]) / c * 0.5 + 0.5) * W - names[i].length * rem * 0.22), Y = Math.round((0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / c * 0.5) * H - rem * 0.8); if (X < 0 || X > W - rem * 5 || Y < rem * 7 || Y > H * 0.8) continue;
      let clash = false; for (let j = 0; j < MAX_PLAYERS; j++) if (shown & (1 << j) && Math.abs(tx[j] - X) < rem * 6 && Math.abs(ty[j] - Y) < rem * 1.1) { clash = true; break; } if (clash) continue;
      if (X !== tx[i] || Y !== ty[i]) { tx[i] = X; ty[i] = Y; tags[i].style.transform = `translate(${X}px,${Y}px)`; } shown |= 1 << i; }
    for (let i = 0; i < MAX_PLAYERS; i++) { const off = !(shown & (1 << i)); if (tags[i].hidden !== off) tags[i].hidden = off; }
  }
  /** Small label under the marble: being towed, or sitting in a loaded cannon. */
  function label(d: RaceView, now: number) {
    const v = d.tow > (vTow === 1 ? 0.15 : 0.4) ? 1 : 0; if (v === vTow || (vTow && now - towT < 500)) return; vTow = v; towT = now;
    towEl.hidden = !v; if (v) { towEl.textContent = 'Slipstream'; towEl.className = 'tow'; }
  }
  /** Speed of the marble on screen, falling included. The needle moves in steps of two degrees, the number changes a few times a second so that it can be read. */
  function speed(w: World, who: number) {
    const off = who < 0; if (speedo.hidden !== off) speedo.hidden = off; if (off) return;
    pace += (w.speed(who) * MPH - pace) * 0.25; const a = Math.round((Math.min(1, pace / DIAL) * 180 - 90) / 2) * 2; if (a !== vNeedle) { vNeedle = a; needle.style.transform = `rotate(${a}deg)`; }
    if (tick % 6 === 4) { const v = Math.round(pace); if (v !== vMph) { vMph = v; mph.data = String(v); } }
  }
  let warnPing: string | null = null;
  function setWarn(ping: string | null) { warnPing = ping; const t = warnApp ?? warnPing ?? ''; if (t === vWarn) return; vWarn = t; warnEl.textContent = t; warnEl.hidden = !t; }

  /** The place shown moves only when a new one has held for three looks in a row: side by side, two marbles swap many times a second. */
  function place(w: World, me: number, now: boolean, d: RaceView) {
    const p = d.drama.place[me], live = field; if (p < 1) return;
    if (p !== wish) { wish = p; wishN = 0; } if (++wishN < 3 && !now && vPlace > 0) return; if (p === vPlace && live === vCount) return;
    if (vPlace > 0 && started) { plate.className = 'plate ' + (p < vPlace ? 'up' : 'down'); clearTimeout(moveT); moveT = window.setTimeout(() => { plate.className = 'plate'; }, 700); }
    if (vPlace < 0) plate.hidden = false; vPlace = p; vCount = live; pos.data = String(p); suf.data = ordinal(p); of.data = 'of ' + live;
  }

  return {
    root, flash, identity, setBig(v: number | null) { manual = v !== null; setBig(v); }, warn(t: string | null) { warnApp = t; setWarn(warnPing); },
    show() {
      const s = ctx.hooks.session(); world = s?.world ?? null; track = s?.track ?? null; vPlace = vCount = vTenth = vBoost = vDash = -1; wish = wishN = 0; vBig = null; manual = started = false; tick = pace = 0; feed.textContent = ''; msgRank = msgUntil = vTow = 0; towEl.hidden = gaps.hidden = true; vGrid = false; for (const e of tags) e.hidden = true; big.hidden = msg.hidden = boost.hidden = watch.hidden = grid.hidden = plate.hidden = true; pos.data = '-'; suf.data = of.data = ''; lastKind = '';
      shouts.textContent = ''; pads.hidden = !ctx.touch; words(); root.classList.toggle('touch', ctx.touch); hint.hidden = ctx.touch || !!s && !isActive(s, s.mySlot); plate.className = 'plate'; for (const d of dots) d.style.transform = ''; identity(); measure();
    },
    hide() { clearTimeout(gridT); stick.reset(); held = 0; send(); clearTimeout(bigT); },
    /** Between thumbs on the screen, keys and a controller; also after a change of the controls. */
    words() { words(); pads.hidden = !ctx.touch; if (ctx.touch) hint.hidden = true; else { stick.reset(); held = 0; send(); } root.classList.toggle('touch', ctx.touch); vDash = -1; },
    settings() { fpsEl.hidden = !ctx.settings.showFps; },
    event(_e: SimEvent) { /* src/game/drama.ts turns events into callouts, which arrive with frame() */ },
    shout(name: string, colour: string, k: number, mine: boolean) {
      const who = h('b', null, name); who.style.borderColor = colour; const el = h(mine ? 'div.mine' : 'div', null, emoteFace(k), who, h('span', null, EMOTES[k].word)); shouts.append(el); while (shouts.children.length > (ctx.touch ? 2 : 4)) shouts.firstChild!.remove(); setTimeout(() => el.remove(), 2600);
    },
    frame(data: HudData) { const d = data as RaceView;
      const s = ctx.hooks.session(), w = s?.world ?? null; if (!s || !w) return;
      if (w !== world) { world = w; track = s.track; identity(); vPlace = -1; wish = 0; }
      const t = d.time; tick++; const pre = t < -3.5; if (pre !== vPre) { vPre = pre; intro.hidden = !pre; root.classList.toggle('pre', pre); if (pre) { const c = card(s.state.trackId); text(iName, cardName(s.state.trackId)); text(iMeta, meta(c)); text(iBlurb, c?.blurb ?? ''); } }
      if (!manual) { if (t < 0) setBig(t >= -3 ? Math.ceil(-t) : null); else if (!started && t < 1) setBig(0); else if (vBig !== null && vBig > 0) setBig(null); }
      if (t >= 0 && !started) started = true;
      if (!hint.hidden && t > 7) hint.hidden = true;
      const me = s.mySlot, racer = isActive(s, me), o = Math.max(0, me) * STRIDE, st = racer ? w.s[o + F.STATUS] : -1, fin = st === STATUS.FINISHED; // a late joiner has no marble: show the one they watch
      const ten = Math.floor(Math.max(0, fin ? w.s[o + F.FINISH] / 120 : t) * 10); if (ten !== vTenth) { vTenth = ten; time.data = clock(ten / 10, 1); }
      if (t >= 1.5 && tick % 8 === 1) // on the grid everybody is first and last
        place(w, racer ? me : Math.max(0, d.watching), fin || !racer, d);
      while (d.calls.length) call(d.calls.shift()!, w, racer ? me : -1);
      const who = d.watching, rolling = who >= 0 && t > 1.5 && w.s[who * STRIDE + F.STATUS] !== STATUS.FINISHED; if (tick % 15 === 3) gapsTo(d, w, who, rolling); if (t < 0 !== vGrid) { vGrid = t < 0; if (racer) { names[me] = vGrid ? 'You' : cleanName(s.state.players.find((p) => p.slot === me)?.name); tags[me].textContent = names[me]; tags[me].className = vGrid ? 'you' : ''; } } name(d, who >= 0); label(d, performance.now()); speed(w, who);
      if (tick % 4 === 2 && track && laneW) for (let i = 0; i < w.n && i < MAX_PLAYERS; i++) { const x = Math.round(Math.max(0, Math.min(1, w.s[i * STRIDE + F.PROG] / track.length)) * laneW); if (x !== dx[i]) { dx[i] = x; dots[i].style.transform = `translateX(${x}px)`; } }
      const lost = racer && !fin && w.s[o + F.LOST] > 0.3; if (lost !== vOff) { vOff = lost; off.hidden = !lost; back.classList.toggle('live', lost); }
      const b = st === STATUS.RACING && t > 0 ? Math.ceil((w.s[o + F.BOOST] / TUNE.boostTime) * 12) : 0; // twelve steps is plenty
      if (b !== vBoost) { if ((b > 0) !== vBoost > 0) { boost.hidden = b <= 0; if (b > 0) hint.hidden = true; stick.root.classList.toggle('live', b > 0); } vBoost = b; bar.style.transform = `scaleX(${Math.min(1, b / 12)})`; }
      const c = st === -1 || fin || w.recharge === 0 ? -2 : Math.floor((1 - Math.min(1, w.s[o + F.DASH] / w.recharge)) * 20); // -2: nothing to dash with
      if (c !== vDash) { vDash = c; dash.hidden = c < 0 || ctx.touch; lunge.hidden = c < 0; dash.classList.toggle('full', c === 20); lunge.classList.toggle('full', c === 20); dashBar.style.transform = `scaleX(${c / 20})`; lunge.style.setProperty('--v', c * 5 + '%'); }
      const wt = d.watching === me || d.watching < 0 ? -1 : d.watching; if (wt !== vWatch) { vWatch = wt; watch.hidden = wt < 0; if (wt >= 0) watch.replaceChildren('Watching ' + (cleanName(s.state.players.find((p) => p.slot === wt)?.name) || 'a stranger'), h('small', null, (racer ? '' : s.state.out[me] ? 'You\u2019re knocked out' : 'You\u2019re in the next race') + (racer ? '' : '. ') + (ctx.touch ? 'Flick the stick to switch' : [ctx.controls.tag('left'), ctx.controls.tag('right')].filter(Boolean).join(' or ') + ' to switch'))); }
      if (!fpsEl.hidden && tick % 30 === 0) { const f = Math.round(d.fps); if (f !== vFps) { vFps = f; fps.data = f + ' fps'; } }
    },
    /** The shouts for a controller: each has a button while they are up, and they go away by themselves, because the race goes on. */
    openShouts(buttons: readonly string[] | null) { grid.hidden = false; clearTimeout(gridT); grid.classList.toggle('gp', !!buttons); if (!buttons) return; buttons.forEach((b, i) => text(picks[i], ARROW[b] ?? padName(b, ctx.controls.family))); gridT = window.setTimeout(() => { grid.hidden = true; }, 4000); },
    get shouting() { return !grid.hidden && grid.classList.contains('gp'); }, closeShouts() { clearTimeout(gridT); if (grid.hidden) return false; grid.hidden = true; return true; }, dispose() { ro.disconnect(); },
  };
}
