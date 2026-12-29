import { IN_BOOST, IN_BRAKE, IN_DASH, IN_EASE, IN_HOP, IN_LEFT, IN_RESET, IN_RIGHT } from '../types.ts';
import { stickBits } from './joystick.ts';

/** What a key or a controller button can be set to do. The settings list them in this order. */
export const ACTIONS = ['left', 'right', 'slow', 'boost', 'hop', 'dashLeft', 'dashRight', 'reset', 'menu', 'shouts', 'shout1', 'shout2', 'shout3', 'shout4', 'shout5', 'shout6', 'shout7', 'shout8'] as const;
export type Action = (typeof ACTIONS)[number];
export type Device = 'keys' | 'pad';
/** Two places per action, '' = nothing. Keys are KeyboardEvent.code; controllers use b0, b1... for buttons and a0-, a0+... for the two ways of an axis. */
export type Binds = Record<Action, [string, string]>;

// raw bits of the actions that drive the marble; the last three do not fit in the input byte, see pressed()
const RESET = 256, DASH_L = 512, DASH_R = 1024, SIDES = IN_LEFT | IN_RIGHT, EASED = 7 << IN_EASE;
const BIT: Partial<Record<Action, number>> = { left: IN_LEFT, right: IN_RIGHT, slow: IN_BRAKE, boost: IN_BOOST, hop: IN_HOP, reset: RESET, dashLeft: DASH_L, dashRight: DASH_R };

const shouts = (f: (n: number) => [string, string]) => Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((n) => ['shout' + n, f(n)])) as Record<'shout1' | 'shout2' | 'shout3' | 'shout4' | 'shout5' | 'shout6' | 'shout7' | 'shout8', [string, string]>;
export const DEFAULTS: Record<Device, Binds> = {
  keys: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], slow: ['KeyS', 'ArrowDown'], boost: ['KeyW', 'ArrowUp'], hop: ['Space', ''], dashLeft: ['KeyQ', ''], dashRight: ['KeyE', ''], reset: ['KeyR', ''], menu: ['', ''], shouts: ['', ''], ...shouts((n) => ['Digit' + n, 'Numpad' + n]) },
  pad: { left: ['b14', 'a0-'], right: ['b15', 'a0+'], slow: ['b13', 'b4'], boost: ['b12', 'b5'], hop: ['b0', ''], dashLeft: ['b6', 'b2'], dashRight: ['b7', 'b1'], reset: ['b3', ''], menu: ['b9', ''], shouts: ['b8', ''], ...shouts(() => ['', '']) },
};

/** Input bits for what is held down. Opposites cancel out, since both at once means something else in the simulation; a dash brings its own direction. */
export function pressed(held: number): number {
  let b = held & 255; if ((b & IN_RESET) === IN_RESET) b &= ~IN_RESET; if ((b & IN_DASH) === IN_DASH) b &= ~IN_DASH;
  const d = held & (DASH_L | DASH_R); if (d === DASH_L || d === DASH_R) b = (b & ~(IN_RESET | EASED)) | IN_DASH | (d === DASH_L ? IN_LEFT : IN_RIGHT);
  return held & RESET ? b | IN_RESET : b;
}
/** Keyboard, controller and touch as one. Only one of them steers at a time: left on one and right on another would otherwise read as a reset. */
export function combine(keys: number, pad: number, touch: number): number {
  if (keys & SIDES) pad &= ~(SIDES | EASED);
  let b = pressed(keys | pad); if (!touch) return b;
  if (b & SIDES) { if ((b & IN_RESET) !== IN_RESET && (touch & IN_RESET) !== IN_RESET) touch &= ~(SIDES | EASED); } else b &= ~EASED;
  return b | touch;
}

/* ---- controllers: every button and each way of every axis is one input with a strength of 0 to 1 ---- */
const BUTTONS = 32, AXES = 16; export const INPUTS = BUTTONS + AXES * 2;
export function inputOf(token: string): number { const m = /^(?:b(\d+)|a(\d+)([-+]))$/.exec(token); if (!m) return -1; const n = +(m[1] ?? m[2]); return m[1] ? (n < BUTTONS ? n : -1) : n < AXES ? BUTTONS + n * 2 + (m[3] === '+' ? 1 : 0) : -1; }
export const tokenOf = (i: number) => (i < BUTTONS ? 'b' + i : 'a' + ((i - BUTTONS) >> 1) + (i & 1 ? '+' : '-'));
/** Half way counts as pressed. A stick at rest is rarely quite still, so steering starts a little way out. */
const ON = 0.5, REST = 0.2;
type PadLike = Pick<Gamepad, 'connected' | 'axes' | 'buttons'>;
/** Reads all controllers as one. An input counts only once it has been seen at rest: some devices call themselves a controller and have an axis stuck at one end. */
export class PadReader {
  readonly now = new Float32Array(INPUTS); private armed: Uint8Array[] = [];
  read(pads: ArrayLike<PadLike | null>): boolean {
    let any = false; this.now.fill(0);
    for (let k = 0; k < pads.length; k++) {
      const p = pads[k]; if (!p?.connected) { this.armed[k]?.fill(0); continue; } any = true; const arm = (this.armed[k] ??= new Uint8Array(INPUTS));
      for (let i = 0; i < p.buttons.length && i < BUTTONS; i++) { const b = p.buttons[i]; this.put(arm, i, b.pressed && !b.value ? 1 : b.value); }
      for (let i = 0; i < p.axes.length && i < AXES; i++) { const v = Math.abs(p.axes[i]) > 1.1 ? 0 : p.axes[i]; this.put(arm, BUTTONS + i * 2, -v); this.put(arm, BUTTONS + i * 2 + 1, v); } // beyond 1: a d-pad that is not touched
    }
    return any;
  }
  private put(arm: Uint8Array, i: number, v: number) { if (!arm[i]) { if (v < ON) arm[i] = 1; else return; } if (v > this.now[i]) this.now[i] = Math.min(1, v); }
  down(i: number) { return i >= 0 && this.now[i] >= ON; }
}

/* ---- names ---- */
export type Family = 'xbox' | 'playstation' | 'nintendo';
export const familyOf = (id: string): Family => (/054c|sony|playstation|dualshock|dualsense/i.test(id) ? 'playstation' : /057e|nintendo|joy-?con/i.test(id) ? 'nintendo' : 'xbox');
const FACE: Record<Family, string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Left stick click', 'Right stick click'],
  playstation: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'Left stick click', 'Right stick click'],
};
const CROSS = ['D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Home'], STICK = ['Left stick left', 'Left stick right', 'Left stick up', 'Left stick down', 'Right stick left', 'Right stick right', 'Right stick up', 'Right stick down'];
export function padName(token: string, family: Family): string {
  const i = inputOf(token); if (i < 0) return ''; if (i >= BUTTONS) return STICK[i - BUTTONS] ?? 'Axis ' + (((i - BUTTONS) >> 1) + 1) + (i & 1 ? ' up' : ' down');
  return FACE[family][i] ?? CROSS[i - 12] ?? 'Button ' + (i + 1);
}
const KEY: Record<string, string> = { Space: 'Space', ArrowLeft: 'Left arrow', ArrowRight: 'Right arrow', ArrowUp: 'Up arrow', ArrowDown: 'Down arrow', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', Enter: 'Enter', NumpadEnter: 'Num Enter', Backspace: 'Backspace', CapsLock: 'Caps Lock', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Backquote: '`', Backslash: '\\', IntlBackslash: '\\', Comma: ',', Period: '.', Slash: '/', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .' };
/** `layout`: what is printed on the keys, where the browser tells. The codes themselves name the keys of a US keyboard. */
export function keyName(code: string, layout?: { get(code: string): string | undefined } | null): string {
  const l = KEY[code] && !/^(?:Minus|Equal|Bracket|Semicolon|Quote|Back[qs]|Intl|Comma|Period|Slash)/.test(code) ? '' : layout?.get(code)?.trim(); if (l) return l.length === 1 ? l.toUpperCase() : l;
  return KEY[code] ?? code.replace(/^(?:Key|Digit)(?=.$)/, '').replace(/^Numpad(?=\d)/, 'Num ').replace(/([a-z])([A-Z0-9])/g, '$1 $2');
}
/** Keys the browser or the menus need. Escape always opens and closes the menu. */
export const reserved = (code: string) => !code || /^(?:Escape|Tab|ContextMenu|F\d+|(?:Control|Alt|Meta|OS)(?:Left|Right)?|Unidentified|Process)$/.test(code);

/* ---- the player's own settings ---- */
const copyOf = (b: Binds) => Object.fromEntries(ACTIONS.map((a) => [a, [...b[a]]])) as Binds;
const good = (dev: Device, t: unknown): t is string => typeof t === 'string' && (dev === 'pad' ? inputOf(t) >= 0 : t.length < 30 && !reserved(t));
/** Saved settings made safe: nothing unknown, nothing twice. An action that is missing, because the game got it later, starts with its usual keys if they are free. */
export function sanitizeBinds(dev: Device, v: any): Binds {
  const out = copyOf(DEFAULTS[dev]); if (!v || typeof v !== 'object') return out; const used = new Set<string>(), own = (a: Action) => Array.isArray(v[a]);
  const take = (t: unknown) => { if (!good(dev, t) || used.has(t)) return ''; used.add(t); return t; };
  for (const a of ACTIONS) if (own(a)) out[a] = [take(v[a][0]), take(v[a][1])]; for (const a of ACTIONS) if (!own(a)) out[a] = [take(DEFAULTS[dev][a][0]), take(DEFAULTS[dev][a][1])];
  return out;
}

export class Controls {
  keys: Binds; pad: Binds; /** what was used last, so that the hints name the right buttons */ via: Device = 'keys'; family: Family = 'xbox'; layout: Map<string, string> | null = null;
  private byKey = new Map<string, Action>(); private byPad: Record<Action, [number, number]> = {} as any; private save: (v: unknown) => void;
  constructor(io: { load(): any; save(v: unknown): void }) { const v = io.load(); this.keys = sanitizeBinds('keys', v?.keys); this.pad = sanitizeBinds('pad', v?.pad); this.save = io.save; this.index(); }
  private index() { this.byKey.clear(); for (const a of ACTIONS) { for (const c of this.keys[a]) if (c) this.byKey.set(c, a); this.byPad[a] = [inputOf(this.pad[a][0]), inputOf(this.pad[a][1])]; } }
  private keep() { this.index(); this.save({ keys: this.keys, pad: this.pad }); }
  /** Puts a key or button on an action. If another action had it, that one gets what was here before; the answer names it. */
  set(dev: Device, action: Action, place: 0 | 1, token: string): Action | null {
    const b = this[dev], old = b[action][place]; if (token && !good(dev, token)) return null; let hit: Action | null = null;
    if (token) for (const a of ACTIONS) for (const k of [0, 1] as const) if (b[a][k] === token) { if (a === action && k === place) return null; b[a][k] = old; if (a !== action) hit = a; }
    b[action][place] = token; this.keep(); return hit;
  }
  reset(dev: Device) { this[dev] = copyOf(DEFAULTS[dev]); this.keep(); }
  isDefault(dev: Device) { return JSON.stringify(this[dev]) === JSON.stringify(DEFAULTS[dev]); }
  action(code: string): Action | undefined { return this.byKey.get(code); }
  /** Raw bits for the keys held down. */
  keyBits(held: Iterable<string>): number { let b = 0; for (const c of held) { const a = this.byKey.get(c); if (a) b |= BIT[a] ?? 0; } return b; }
  padAction(i: number): Action | undefined { for (const a of ACTIONS) if (this.byPad[a][0] === i || this.byPad[a][1] === i) return a; }
  padDown(r: PadReader, a: Action): boolean { const [i, j] = this.byPad[a]; return r.down(i) || r.down(j); }
  private strength(r: PadReader, a: Action): number { const [i, j] = this.byPad[a]; return Math.max(i < 0 ? 0 : r.now[i], j < 0 ? 0 : r.now[j]); }
  /** Raw bits for the controller; a stick pushed part of the way steers gently, as on a phone. */
  padBits(r: PadReader): number {
    const x = this.strength(r, 'right') - this.strength(r, 'left'); let b = Math.abs(x) < REST ? 0 : stickBits(x, 0);
    if (this.padDown(r, 'slow')) b |= IN_BRAKE; if (this.padDown(r, 'boost')) b |= IN_BOOST; if (this.padDown(r, 'hop')) b |= IN_HOP; if (this.padDown(r, 'reset')) b |= RESET; if (this.padDown(r, 'dashLeft')) b |= DASH_L; if (this.padDown(r, 'dashRight')) b |= DASH_R; return b;
  }
  name(dev: Device, token: string): string { return !token ? '' : dev === 'pad' ? padName(token, this.family) : keyName(token, this.layout); }
  /** Name of the first key or button on an action, on whatever the player is using. '' = none. */
  tag(a: Action): string { const [p, q] = this[this.via][a]; return this.name(this.via, p || q); }
}
