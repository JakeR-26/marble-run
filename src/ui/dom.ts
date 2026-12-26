type Kid = Node | string | null | false | undefined;
type Props<T> = { [K in keyof T]?: T[K] | null } & { on?: Record<string, (e: any) => void>; attr?: Record<string, string> };

/** h('div.a.b', {props}, ...children). Strings always become text nodes, never markup. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K | `${K}.${string}`, props?: Props<HTMLElementTagNameMap[K]> | null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name) as any;
  if (cls.length) el.className = cls.join(' ');
  if (props) for (const k in props) {
    const v = (props as any)[k];
    if (k === 'on') for (const e in v) el.addEventListener(e, v[e]);
    else if (k === 'attr') for (const a in v) el.setAttribute(a, v[a]);
    else if (v !== null && v !== undefined) el[k] = v;
  }
  for (const c of kids) if (c) el.append(c);
  return el;
}
/** Element from a constant markup string of ours (icons, logo). Never pass player data. */
export function svg(markup: string): SVGSVGElement { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstElementChild as SVGSVGElement; }

export function button(label: string, cls: string, click: () => void, attr?: Record<string, string>) {
  return h('button', { type: 'button', className: 'btn ' + cls, attr, on: { click } }, h('span', null, label));
}
/** Writes text only when it changed. */
export function text(el: Node, s: string) { if (el.textContent !== s) el.textContent = s; }

/** Radio group with one tab stop and arrow keys. */
export function radios(label: string, cls: string, items: { id: string; label: string; body?: Node; showLabel?: boolean }[], pick: (id: string) => void) {
  const root = h('div', { className: cls, attr: { role: 'radiogroup', 'aria-label': label } });
  const els = items.map((it) => h('button.opt', { type: 'button', attr: { role: 'radio', 'aria-checked': 'false', 'aria-label': it.label, title: it.label, 'data-id': it.id }, on: { click: () => pick(it.id) } }, it.body, it.showLabel !== false && h('span', null, it.label)));
  root.append(...els);
  root.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return;
    const i = els.indexOf(document.activeElement as HTMLButtonElement); if (i < 0) return;
    e.preventDefault(); const j = (i + d + els.length) % els.length; els[j].focus(); pick(items[j].id);
  });
  return { root, els, set(id: string) { items.forEach((it, i) => { const on = it.id === id; els[i].setAttribute('aria-checked', String(on)); els[i].tabIndex = on ? 0 : -1; }); } };
}

/** - value + */
export function stepper(label: string, min: number, max: number, show: (n: number) => string, change: (n: number) => void) {
  let v = min;
  const out = h('output'), go = (d: number) => { const n = Math.max(min, Math.min(max, v + d)); if (n !== v) change(n); };
  const less = h('button.step', { type: 'button', attr: { 'aria-label': 'Fewer: ' + label }, on: { click: () => go(-1) } }, h('i.minus')), more = h('button.step', { type: 'button', attr: { 'aria-label': 'More: ' + label }, on: { click: () => go(1) } }, h('i.minus'), h('i.plus'));
  const root = h('div.stepper', { attr: { role: 'group', 'aria-label': label } }, h('span.lab', null, label), less, out, more);
  return { root, set(n: number, enabled: boolean, lo = min, hi = max) { v = n; text(out, show(n)); less.disabled = !enabled || n <= lo; more.disabled = !enabled || n >= hi; root.classList.toggle('ro', !enabled); } };
}

export const ordinal = (n: number) => (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
export function clock(sec: number, digits: number) { const t = Math.max(0, sec), m = Math.floor(t / 60), s = Math.floor((t - m * 60) * 10 ** digits) / 10 ** digits; return m + ':' + s.toFixed(digits).padStart(digits ? 3 + digits : 2, '0'); }
