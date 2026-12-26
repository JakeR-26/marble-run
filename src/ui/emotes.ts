import { h, svg } from './dom.ts';
/** Eight shout-outs on keys 1-8. Face drawn on a 40x40 marble. */
const K = 'stroke="#16204a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"', eyes = '<circle cx="14" cy="17" r="3" fill="#16204a"/><circle cx="26" cy="17" r="3" fill="#16204a"/>';
const F = (c: string, inner: string) => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="${c}"/>${inner}</svg>`;
export const EMOTES: readonly { word: string; face: string }[] = [
  { word: 'Bonk!', face: F('#ffc61a', `<path ${K} d="M10 13l7 7M17 13l-7 7M23 13l7 7M30 13l-7 7"/><ellipse cx="20" cy="29" rx="4" ry="4.5" fill="#16204a"/>`) },
  { word: 'Sorry!', face: F('#6cc4f5', `${eyes}<path ${K} d="M9 11l7-3M31 11l-7-3M14 31q6-6 12 0"/><path d="M29 21q5 7 0 8q-5-1 0-8" fill="#fff"/>`) },
  { word: 'Yeet!', face: F('#ff8a1f', `<path ${K} d="M10 18q4-6 8 0M22 18q4-6 8 0"/><path d="M10 23h20q-1 11-10 11T10 23z" fill="#16204a"/><path d="M15 31q5-3 10 0q-5 4-10 0" fill="#e8352c"/>`) },
  { word: 'Nooo!', face: F('#fff', `<circle cx="13" cy="15" r="5" fill="none" stroke="#16204a" stroke-width="3"/><circle cx="27" cy="15" r="5" fill="none" stroke="#16204a" stroke-width="3"/><ellipse cx="20" cy="29" rx="5" ry="7" fill="#16204a"/>`) },
  { word: 'Ha ha!', face: F('#7fd14f', `<path ${K} d="M9 14l7 4-7 3M31 14l-7 4 7 3"/><path d="M11 25h18q-2 9-9 9t-9-9z" fill="#16204a"/>`) },
  { word: 'Move it!', face: F('#f0443a', `<path ${K} d="M9 11l8 4M31 11l-8 4M13 30h14"/><circle cx="14" cy="20" r="3" fill="#16204a"/><circle cx="26" cy="20" r="3" fill="#16204a"/>`) },
  { word: 'Nice one', face: F('#ff9ebc', `<circle cx="14" cy="17" r="3" fill="#16204a"/><path ${K} d="M22 17h8M11 25q9 9 18 0"/>`) },
  { word: 'Too easy', face: F('#a8b4c8', `<path d="M6 13h28v4q0 6-6 6t-7-7h-2q-1 7-7 7t-6-6z" fill="#16204a"/><path ${K} d="M15 30q7 2 11-3"/>`) },
];
export const emoteFace = (n: number) => svg(EMOTES[n].face);
export function emoteTile(n: number, go: () => void) { return h('button.emo', { type: 'button', attr: { 'aria-label': 'Shout: ' + EMOTES[n].word }, on: { click: go } }, emoteFace(n), h('span', null, EMOTES[n].word)); }
