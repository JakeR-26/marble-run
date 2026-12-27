import type { Ctx } from './ctx.ts';
import { button, h, svg } from './dom.ts';
import { LOGO } from './logo.ts';
import { Spinner } from './marble.ts';
import { cleanName } from './store.ts';

export const cleanCode = (s: string) => s.toUpperCase().replace(/^.*#/, '').replace(/[^A-Z0-9-]/g, '').slice(0, 12);
export const hashCode = () => { const c = cleanCode(decodeURIComponentSafe(location.hash)); return c.length >= 3 ? c : ''; };
const decodeURIComponentSafe = (s: string) => { try { return decodeURIComponent(s); } catch { return ''; } };

/** Type a name; it is kept, and everybody told, on Enter or when the box is left. */
export function nameBox(ctx: Ctx) {
  const box = h('input', { type: 'text', maxLength: 16, value: ctx.name, autocomplete: 'off', spellcheck: false, on: {
    change: () => { const n = cleanName(box.value) || ctx.name; box.value = n; if (n !== ctx.name) ctx.setProfile(n, ctx.look); }, keydown: (e: KeyboardEvent) => { if (e.key === 'Enter') box.blur(); } } });
  return box;
}

export function menu(ctx: Ctx) {
  const ball = new Spinner(18.5);
  const name = nameBox(ctx);
  const code = h('input.code', { id: 'mr-code', type: 'text', maxLength: 60, autocomplete: 'off', spellcheck: false, placeholder: 'ROOM CODE', attr: { autocapitalize: 'characters', 'aria-label': 'Room code' }, on: { input: () => { const c = cleanCode(code.value); if (c !== code.value) code.value = c; } } });
  const join = h('form.join', { on: { submit: (e: Event) => { e.preventDefault(); name.blur(); const c = cleanCode(code.value); if (c.length < 3) { code.focus(); ctx.toast('Pop your friend\u2019s room code in first'); ctx.hooks.sound?.('error'); return; } ctx.join(c); } } },
    code, h('button.btn.white', { type: 'submit' }, h('span', null, 'Join')));
  const invite = h('p.invite', { hidden: true });
  const play = button('Play with friends', 'yellow big', () => ctx.host(), { 'data-snd': 'start' });
  const purse = h('p.purse');
  const root = h('section.screen.menu', { attr: { 'aria-label': 'Title' } }, h('div.field'),
    svg(LOGO),
    h('div.go', null, h('label.name', null, h('span', null, 'Racing as'), name), invite, play, join, button('Practice against bots', 'blue', () => ctx.playSolo(), { 'data-snd': 'start' })),
    h('div.me', null, h('div.plinth', null, ball.el), button('Customise', 'white', () => ctx.customise()), purse),
    button('Settings', 'white small cog', () => ctx.pause()));
  const row = root.querySelector('.go')!;
  return {
    root,
    show() {
      name.value = ctx.name; ball.set(ctx.look); ball.start(); purse.textContent = ctx.wallet.points + (ctx.wallet.points === 1 ? ' point' : ' points') + ' to spend'; purse.hidden = !ctx.wallet.points;
      const c = hashCode(); invite.hidden = !c; if (c) { code.value = c; invite.textContent = 'You\u2019re invited to room ' + c; }
      row.classList.toggle('invited', !!c); play.classList.toggle('big', !c); play.classList.toggle('yellow', !c); play.classList.toggle('white', !!c);
      const j = join.querySelector('button')!; j.classList.toggle('yellow', !!c); j.classList.toggle('white', !c);
      (c ? j : play).focus({ preventScroll: true });
    },
    hide() { ball.stop(); }, sync() { ball.set(ctx.look); },
  };
}
