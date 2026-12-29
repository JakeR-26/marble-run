import type { Ctx } from './ctx.ts';
import { button, h, radios, text } from './dom.ts';
import type { Quality } from './types.ts';

/** Settings / pause sheet. */
export function pause(ctx: Ctx, close: () => void, controls: () => void, inRoom: () => boolean, racing: () => boolean) {
  const vol = h('input', { id: 'mr-vol', type: 'range', min: '0', max: '100', step: '5', on: { input: () => { ctx.setSettings({ volume: +vol.value / 100 }); fill(); }, change: () => ctx.hooks.sound?.('pick') } }), fill = () => { vol.style.setProperty('--v', vol.value + '%'); };
  const sw = (label: string, on: (b: boolean) => void) => { const i = h('input', { type: 'checkbox', attr: { role: 'switch' }, on: { change: () => on(i.checked) } }); return { i, root: h('label.row.sw', null, h('span', null, label), i, h('i')) }; };
  const music = sw('Music', (b) => ctx.setSettings({ music: b })), fps = sw('Show frame rate', (b) => ctx.setSettings({ showFps: b }));
  const q = radios('Picture quality', 'seg', [{ id: 'auto', label: 'Auto' }, { id: 'low', label: 'Low' }, { id: 'medium', label: 'Medium' }, { id: 'high', label: 'High' }], (id) => { ctx.setSettings({ quality: id as Quality }); q.set(id); });
  const keys = button('Controls', 'white small', controls), title = h('h2'), note = h('p'), leave = button('Leave the room', 'blue', () => { close(); ctx.leave(); }, { 'data-snd': 'back' }), resume = button('Carry on', 'yellow big', close, { 'data-snd': 'back' });
  const root = h('div.cover', { hidden: true, on: { pointerdown: (e: Event) => { if (e.target === root) close(); } } }, h('div.box.pause', { attr: { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Settings' } }, title, note,
    h('label.row', null, h('span', null, 'Volume'), vol), music.root, h('div.row.q', null, h('span', null, 'Picture'), q.root), fps.root, h('div.row', null, h('span', null, 'Keyboard and controller'), keys), h('div.acts', null, resume, leave)));
  return { root, keys, focus: () => resume.focus({ preventScroll: true }), show() { const s = ctx.settings, r = racing(); vol.value = String(Math.round(s.volume * 100)); fill(); music.i.checked = s.music; fps.i.checked = s.showFps; q.set(s.quality);
    text(title, r ? 'Having a breather' : 'Settings'); text(note, r ? 'The race carries on without you.' : ''); note.hidden = !r; text(resume.firstChild!, r ? 'Back to the race' : 'Done'); leave.hidden = !inRoom(); text(leave.firstChild!, ctx.solo ? 'Quit practice' : 'Leave the room'); root.hidden = false; } };
}
/** Connecting and error covers share one box. */
export function notice(ctx: Ctx, cancel: () => void, dismiss: () => void) {
  const title = h('h2'), body = h('p'), wait = h('div.rolling', { attr: { 'aria-hidden': 'true' } }, h('i'), h('i'), h('i')), btn = button('', 'yellow', () => (err ? dismiss() : cancel()), { 'data-snd': 'back' }); let err = false;
  const root = h('div.cover', { hidden: true }, h('div.box.notice', { attr: { role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Notice' } }, wait, title, body, btn));
  return { root, set(kind: 'wait' | 'error' | 'over' | null, message = '') { root.hidden = !kind; if (!kind) return; err = kind !== 'wait'; wait.hidden = err; text(title, kind === 'over' ? 'End of the road' : err ? 'Well, that didn\u2019t roll' : 'Rolling up'); text(body, message); text(btn.firstChild!, err ? 'Back to the start' : 'Never mind'); btn.focus({ preventScroll: true }); } };
}
