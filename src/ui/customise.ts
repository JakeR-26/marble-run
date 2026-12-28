import { nameBox } from './menu.ts';
import type { FinishId, HatId, MarbleLook, PatternId, SizeId, TrailId } from '../types.ts';
import { DEFAULT_LOOK, FINISHES, HATS, PATTERNS, SIZES, TRAILS, randomLook } from '../render/skins.ts';
import type { Item } from '../render/skins.ts';
import type { Ctx } from './ctx.ts';
import { button, h, radios, svg, text } from './dom.ts';
import { Spinner, thumb, thumbCanvas } from './marble.ts';

const PAINTS = [['#e8432e', 'Red'], ['#ff8c1a', 'Orange'], ['#ffcb2e', 'Yellow'], ['#7bc043', 'Lime'], ['#16a37b', 'Green'], ['#2bb7c4', 'Teal'], ['#8fd3f4', 'Sky'], ['#1f7ae0', 'Blue'], ['#22427c', 'Navy'], ['#8a4fc7', 'Purple'], ['#ef5da0', 'Pink'], ['#7a4a2f', 'Brown'], ['#ffffff', 'White'], ['#9aa4b5', 'Grey'], ['#1c1d22', 'Black']];
type Part = 'a' | 'b' | 'c';
const PARTS = [{ id: 'a', label: 'Base' }, { id: 'b', label: 'Pattern' }, { id: 'c', label: 'Detail' }];
const FEEL: Record<SizeId, string> = { small: 'Turns best and dashes furthest, sometimes too far. Easy to shove, runs out of puff on fast bits.', medium: 'A bit of everything.', large: 'Hits hardest and quick on fast bits. Slow to turn, short dashes, lands hops soonest.' };
const TABS = [{ id: 'marble', label: 'Marble' }, { id: 'pattern', label: 'Pattern' }, { id: 'finish', label: 'Finish' }, { id: 'hat', label: 'Hat' }, { id: 'trail', label: 'Trail' }] as const;
type Tab = (typeof TABS)[number]['id']; type Kind = Exclude<Tab, 'marble'>;
const LISTS: Record<Kind, readonly Item<string>[]> = { pattern: PATTERNS, finish: FINISHES, hat: HATS, trail: TRAILS };

const dot = (x: number, y: number, r: number, f: string, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const trailArt: Record<TrailId, string> = {
  none: dot(44, 16, 10, '#9fb0c8'),
  ribbon: '<path d="M4 16Q24 4 44 6V26Q24 28 4 16z" fill="#ff8a1f"/><circle cx="44" cy="16" r="10" fill="#e8352c"/>',
  sparkle: '<path d="M8 10l2 4 4 2-4 2-2 4-2-4-4-2 4-2zM24 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM22 20l1.500 3.500 3.500 1.500-3.500 1.500-1.500 3.500-1.500-3.500-3.500-1.500 3.500-1.500z" fill="#e0a000"/><circle cx="44" cy="16" r="10" fill="#1467d8"/>',
  smoke: '<circle cx="8" cy="18" r="5" fill="#d5dce8"/><circle cx="18" cy="13" r="7" fill="#c2ccdc"/><circle cx="30" cy="18" r="9" fill="#aab7cb"/><circle cx="44" cy="16" r="10" fill="#38445e"/>',
  rainbow: '<path d="M2 8H44v4H2z" fill="#e8352c"/><path d="M2 12H44v4H2z" fill="#ffc61a"/><path d="M2 16H44v4H2z" fill="#35b45c"/><path d="M2 20H44v4H2z" fill="#1467d8"/><circle cx="44" cy="16" r="10" fill="#fff" stroke="#9fb0c8" stroke-width="2"/>',
  bubbles: [[8, 9, 3], [15, 20, 5], [25, 8, 4], [30, 23, 3]].map(([x, y, r]) => dot(x, y, r, '#7fd8ee') + dot(x - r / 3, y - r / 3, r / 3, '#fff')).join('') + dot(44, 16, 10, '#2bb7c4'),
  twin: '<path d="M2 8H44v4H2z" fill="#ef5da0"/><path d="M2 20H44v4H2z" fill="#ffc61a"/>' + dot(44, 16, 10, '#8a4fc7'),
  confetti: [[5, 8, '#e8352c'], [12, 20, '#1467d8'], [17, 6, '#35b45c'], [22, 25, '#ef5da0'], [27, 13, '#ffc61a'], [31, 3, '#8a4fc7'], [9, 27, '#ff8a1f']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="5" height="3.500" transform="rotate(${+x * 17} ${x} ${y})" fill="${c}"/>`).join('') + dot(44, 16, 10, '#ffc61a'),
  snow: [[5, 14, 2], [11, 24, 2.5], [14, 7, 2], [21, 17, 3], [27, 5, 2.5], [30, 25, 2]].map(([x, y, r]) => dot(x, y, r, '#8fc9ec')).join('') + dot(44, 16, 10, '#b9dcf2'),
  slime: '<path d="M3 12Q24 6 44 8V24H36q-1 7-3 0h-8q-1 5-3 0h-7q-2 8-4 0Q5 22 3 12z" fill="#6fd23a"/>' + dot(44, 16, 10, '#3d9a22'),
  comet: '<path d="M2 16L44 6V26z" fill="#ffb03a"/><path d="M16 16L44 10V22z" fill="#fff0a8"/>' + dot(44, 16, 10, '#ff7a1c'),
  helix: '<path d="M2 16q5-12 10 0t10 0 10 0 10 0" fill="none" stroke="#e8352c" stroke-width="3.500"/><path d="M2 16q5 12 10 0t10 0 10 0 10 0" fill="none" stroke="#1467d8" stroke-width="3.500"/>' + dot(44, 16, 10, '#ffc61a'),
  fire: '<path d="M44 5Q28 4 22 9 15 5 6 7q7 4 6 8-6 0-10 4 8 0 11 3-1 4-5 6Q24 30 44 27z" fill="#ff5a14"/><path d="M44 9Q30 9 21 16q8 6 23 7z" fill="#ffc61a"/>' + dot(44, 16, 10, '#3a2020'),
  coins: [[7, 20, 4], [16, 9, 4.5], [25, 21, 4.5], [31, 6, 3.5]].map(([x, y, r]) => dot(x, y, r, '#d99a00') + dot(x, y, r * 0.62, '#ffd84a')).join('') + dot(44, 16, 10, '#16a37b'),
  stardust: [[12, 18, 9, '#8a4fc7'], [25, 13, 9, '#ef5da0'], [34, 19, 7, '#3f7be0']].map(([x, y, r, c]) => dot(+x, +y, +r, String(c), 0.4)).join('') + [[6, 13], [14, 22], [19, 8], [27, 19], [31, 10]].map(([x, y]) => dot(x, y, 1.6, '#5a2fa0')).join('') + dot(44, 16, 10, '#22427c'),
  dotted: [[5, 3], [15, 4], [26, 5]].map(([x, r]) => dot(x, 16, r, '#e8352c')).join('') + dot(44, 16, 10, '#ffc61a'),
  racing: '<path d="M2 7H44v4H2z" fill="#1467d8"/><path d="M2 14H44v4H2z" fill="#e8352c"/><path d="M2 21H44v4H2z" fill="#1467d8"/>' + dot(44, 16, 10, '#1467d8'),
  leaves: [[7, 10, 20, '#e0521f'], [16, 22, -30, '#f59924'], [22, 7, 60, '#b8331a'], [30, 19, 10, '#fac740']].map(([x, y, a, c]) => `<path d="M-6 0Q0-6 6 0 0 6-6 0z" transform="translate(${x} ${y}) rotate(${a})" fill="${c}"/>`).join('') + dot(44, 16, 10, '#8a4a22'),
  petals: [[6, 13, 0], [14, 23, 40], [18, 8, 80], [26, 18, 20], [31, 6, 60]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="4.500" ry="2.800" transform="rotate(${a} ${x} ${y})" fill="#ff8fbb"/>`).join('') + dot(44, 16, 10, '#ffb8d2'),
  zigzag: '<path d="M2 22l8-12 8 12 8-12 8 12 8-12" fill="none" stroke="#ffb000" stroke-width="4" stroke-linejoin="round"/>' + dot(44, 16, 10, '#8a4fc7'),
  ink: '<path d="M4 18q3-8 10-5 4-8 12-3 8-6 18-2v16q-12 4-18-1-7 5-12 0-8 3-10-5z" fill="#1c1a3a"/>' + dot(6, 7, 2, '#7a42c4') + dot(18, 4, 2.5, '#7a42c4') + dot(44, 16, 10, '#7a42c4'),
  embers: [[5, 7, 1.5, '#ffb03a'], [10, 18, 2, '#ff5a14'], [16, 6, 2, '#ff5a14'], [21, 22, 2.5, '#ffb03a'], [26, 11, 2.5, '#e0321a'], [31, 24, 2, '#ff5a14']].map(([x, y, r, c]) => dot(+x, +y, +r, String(c))).join('') + dot(44, 16, 10, '#4a2020'),
  fireflies: [[8, 20], [17, 8], [28, 21]].map(([x, y]) => dot(x, y, 6, '#a8d820', 0.35) + dot(x, y, 2.4, '#8fbf00')).join('') + dot(44, 16, 10, '#22427c'),
  popcorn: [[8, 19], [18, 8], [28, 20]].map(([x, y]) => dot(x + 3, y + 2, 3.5, '#ffc93a') + dot(x - 2, y, 4, '#fff') + dot(x + 1, y - 3, 3.5, '#fff3cf')).join('') + dot(44, 16, 10, '#e8352c'),
  toxic: dot(8, 18, 6, '#8a4fc7', 0.6) + dot(18, 13, 7, '#5fcf2e', 0.7) + dot(30, 18, 8, '#8a4fc7', 0.6) + dot(24, 7, 2, '#5fcf2e') + dot(10, 7, 1.8, '#5fcf2e') + dot(44, 16, 10, '#5fcf2e'),
  echo: dot(14, 16, 7, '#1467d8', 0.2) + dot(23, 16, 8, '#1467d8', 0.35) + dot(33, 16, 9, '#1467d8', 0.55) + dot(44, 16, 10, '#1467d8'),
  sparks: '<path d="M36 22L22 26M36 20L14 18M36 17L18 8M36 14L26 4" stroke="#f5a800" stroke-width="2.200" stroke-linecap="round"/>' + dot(10, 25, 1.6, '#4a90e8') + dot(8, 11, 1.6, '#f5a800') + dot(44, 16, 10, '#5a6a85'),
  rings: [[7, 3, 6], [18, 4, 8], [30, 5, 11]].map(([x, a, b]) => `<ellipse cx="${x}" cy="16" rx="${a}" ry="${b}" fill="none" stroke="#9fb0c8" stroke-width="3"/>`).join('') + dot(44, 16, 10, '#ff8a1f'),
  aurora: '<path d="M2 22Q12 14 22 20T44 18V8Q32 10 22 4T2 8z" fill="#a45cf0" opacity=".45"/><path d="M2 24Q12 16 22 22T44 22V14Q32 18 22 12T2 16z" fill="#23cf8a"/>' + dot(44, 16, 10, '#1b2a5c'),
  dna: '<path d="M7 9v14M12 12v8M22 9v14M32 12v8M27 9v14" stroke="#9fb0c8" stroke-width="2"/><path d="M2 16q7-14 15 0t15 0 12-6" fill="none" stroke="#16a37b" stroke-width="3.500"/><path d="M2 16q7 14 15 0t15 0 12 6" fill="none" stroke="#ef5da0" stroke-width="3.500"/>' + dot(44, 16, 10, '#16a37b'),
  fireworks: [[10, 12, '#e8352c'], [25, 18, '#1467d8']].map(([x, y, c]) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * 0.785, C = Math.cos(a), S = Math.sin(a); return `<path d="M${(+x + C * 3).toFixed(1)} ${(+y + S * 3).toFixed(1)}L${(+x + C * 8).toFixed(1)} ${(+y + S * 8).toFixed(1)}" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`; }).join('')).join('') + dot(44, 16, 10, '#ffc61a'),
};
const LOCK = '<svg class="lock" viewBox="0 0 12 14" aria-hidden="true"><path d="M3 6V4.200a3 3 0 0 1 6 0V6" fill="none" stroke="currentColor" stroke-width="1.800"/><rect x="1" y="6" width="10" height="7" rx="1.600" fill="currentColor"/></svg>';

export function customise(ctx: Ctx, done: () => void) {
  let part: Part = 'a', tab: Tab = 'marble', timer = 0; const ball = new Spinner(30), W = ctx.wallet;
  /** Something locked, worn on this screen only until it is unlocked or something else is picked. */
  let trying: { kind: Kind; item: Item<string> } | null = null;
  /** The player's own colours, kept while a pattern with colours of its own is on. */
  let own: Pick<MarbleLook, Part> | null = null;
  const wear = (l: MarbleLook, kind: Kind, id: string): MarbleLook => {
    const n = { ...l, [kind]: id }; if (kind !== 'pattern') return n;
    const was = PATTERNS.find((e) => e.id === l.pattern)?.paint, now = PATTERNS.find((e) => e.id === id)?.paint, stock = !!was && was[0] === l.a && was[1] === l.b && was[2] === l.c;
    if (now) [n.a, n.b, n.c] = now; else if (stock) Object.assign(n, own ?? { a: DEFAULT_LOOK.a, b: DEFAULT_LOOK.b, c: DEFAULT_LOOK.c });
    return n;
  };
  const shown = () => (trying ? wear(ctx.look, trying.kind, trying.item.id) : ctx.look);
  const set = (p: Partial<MarbleLook>) => { trying = null; ctx.setProfile(ctx.name, { ...ctx.look, ...p }); paint(); };
  function choose(kind: Kind, id: string) {
    const item = LISTS[kind].find((e) => e.id === id)!; if (!W.has(item)) { trying = { kind, item }; return paint(); }
    const l = ctx.look; if (kind === 'pattern' && !PATTERNS.find((e) => e.id === l.pattern)?.paint) own = { a: l.a, b: l.b, c: l.c };
    set(wear(l, kind, id));
  }
  function unlock() {
    if (!trying) return; const { kind, item } = trying; if (!W.buy(item)) return paint();
    ctx.hooks.sound?.('start'); ctx.toast(item.label + ' is yours'); choose(kind, item.id); groups[kind].els[LISTS[kind].indexOf(item)].focus({ preventScroll: true });
  }

  const sizeI = SIZES.map((e) => ({ ...e, body: thumbCanvas(112) })), sizes = radios('Size', 'sizes3', sizeI, (id) => set({ size: id as SizeId })); sizes.els.forEach((e, i) => e.append(h('small', null, FEEL[SIZES[i].id])));
  const parts = radios('Which colour to change', 'parts', PARTS.map((p) => ({ ...p, body: h('i.chip') })), (id) => { part = id as Part; paint(); });
  const paints = radios('Colour', 'paints', PAINTS.map(([id, label]) => ({ id, label, showLabel: false, body: Object.assign(h('i'), { style: 'background:' + id }) })), (id) => set({ [part]: id }));
  const any = h('input', { type: 'color', attr: { 'aria-label': 'Mix your own colour' }, on: { input: () => set({ [part]: any.value }) } });
  paints.root.append(h('label.opt.mix', { title: 'Mix your own' }, any, h('i')));
  const cvs = { pattern: PATTERNS.map(() => thumbCanvas(112)), finish: FINISHES.map(() => thumbCanvas(112)), hat: HATS.map(() => thumbCanvas(112)) };
  const group = (kind: Kind, label: string) => radios(label, 'tiles', LISTS[kind].map((e, i) => ({ ...e, body: kind === 'trail' ? svg(`<svg viewBox="0 0 56 32" aria-hidden="true">${trailArt[e.id as TrailId]}</svg>`) : cvs[kind][i] })), (id) => choose(kind, id));
  const groups = { pattern: group('pattern', 'Pattern'), finish: group('finish', 'Finish'), hat: group('hat', 'Hat'), trail: group('trail', 'Trail') };
  for (const k of Object.keys(groups) as Kind[]) LISTS[k].forEach((e, i) => { if (e.cost) groups[k].els[i].append(h('b.price', null, svg(LOCK), String(e.cost))); });

  const sec = (t: string, ...k: Node[]) => h('section', null, h('h3', null, t), ...k);
  const pages: Record<Tab, HTMLElement> = { marble: h('div', null, sec('Size', sizes.root), sec('Colours', parts.root, paints.root)), pattern: groups.pattern.root, finish: groups.finish.root, hat: groups.hat.root, trail: groups.trail.root };
  const tabs = radios('What to change', 'tabs', TABS.map((t) => ({ ...t })), (id) => { tab = id as Tab; trying = null; sheet.scrollTop = 0; paint(); });
  const name = nameBox(ctx), purse = h('p.purse'), sheet = h('div.sheet', null, ...TABS.map((t) => pages[t.id]));
  const buyName = h('b'), buyNote = h('small'), buy = button('Unlock', 'green', unlock), deal = h('div.deal', null, h('div', null, buyName, buyNote), buy);
  const root = h('section.screen.custom', { attr: { 'aria-label': 'Customise your marble' } },
    h('div.stage', null, h('h2', null, 'Your marble'), h('div.turntable', null, ball.el), h('p.hint', null, 'Drag to spin it'), button('Surprise me', 'white', () => { set({ ...randomLook(undefined, W.has), size: ctx.look.size }); })),
    h('div.panel', null, h('div.shop', null, h('div.who', null, h('label.name', null, h('span', null, 'Name'), name), purse), tabs.root), sheet, h('div.foot', null, deal, button('Done', 'yellow big', () => { trying = null; done(); }, { 'data-snd': 'back' }))));

  /** Thumbnails show the current colours; only those of the open page, a few per frame so picking stays snappy. */
  function thumbs() {
    const l = ctx.look, jobs: [HTMLCanvasElement, MarbleLook][] = []; cancelAnimationFrame(timer);
    if (tab === 'marble') SIZES.forEach((e, i) => jobs.push([sizeI[i].body, { ...l, size: e.id, hat: 'none' }]));
    else if (tab === 'pattern') PATTERNS.forEach((e, i) => jobs.push([cvs.pattern[i], { ...(e.id === l.pattern ? l : wear(l, 'pattern', e.id)), hat: 'none', size: 'medium' }]));
    else if (tab === 'finish') FINISHES.forEach((e, i) => jobs.push([cvs.finish[i], { ...l, finish: e.id as FinishId, hat: 'none', size: 'medium' }]));
    else if (tab === 'hat') HATS.forEach((e, i) => jobs.push([cvs.hat[i], { ...l, hat: e.id as HatId, size: 'medium' }]));
    let i = 0; const go = () => { const t = performance.now(); while (i < jobs.length && performance.now() - t < 7) { thumb(...jobs[i]); i++; } if (i < jobs.length) timer = requestAnimationFrame(go); }; timer = requestAnimationFrame(go);
  }
  function paint() {
    const l = shown(), n = W.points; ball.set(l); tabs.set(tab); for (const t of TABS) pages[t.id].hidden = t.id !== tab; text(purse, n + (n === 1 ? ' point' : ' points') + ' to spend');
    sizes.set(l.size); parts.set(part); PARTS.forEach((p, i) => { (parts.els[i].firstChild as HTMLElement).style.background = l[p.id as Part]; });
    const known = PAINTS.some((p) => p[0] === l[part]); paints.set(l[part]); if (!known) paints.els[0].tabIndex = 0; any.value = l[part]; any.parentElement!.classList.toggle('on', !known); (any.nextSibling as HTMLElement).style.background = known ? '' : l[part];
    for (const k of Object.keys(groups) as Kind[]) { groups[k].set(l[k]); LISTS[k].forEach((e, i) => { const locked = !W.has(e), el = groups[k].els[i]; el.classList.toggle('locked', locked); if (locked) el.setAttribute('aria-label', `${e.label}, locked, ${e.cost} points`); else el.setAttribute('aria-label', e.label); }); }
    deal.hidden = !trying; if (trying) { const c = trying.item.cost!, short = c - n; text(buyName, trying.item.label); text(buyNote, short > 0 ? `${c} points. ${short} more to go, from online races` : `${c} of your ${n} points`); buy.disabled = short > 0; }
    thumbs();
  }
  return { root, show() { trying = null; name.value = ctx.name; tab = 'marble'; paint(); ball.start(); sheet.scrollTop = 0; tabs.els[0].focus({ preventScroll: true }); }, hide() { ball.stop(); cancelAnimationFrame(timer); } };
}
