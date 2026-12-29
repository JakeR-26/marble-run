import type { MarbleLook, SessionLike, SimEvent } from '../types.ts';
import type { Ratings } from '../game/ratings.ts';
import type { Controls } from './controls.ts';

export type Quality = 'auto' | 'low' | 'medium' | 'high';
/** Persisted by the UI in localStorage; the app only applies them. */
export interface Settings { volume: number; /** 0..1 */ music: boolean; quality: Quality; showFps: boolean }

/** What the UI asks the game to do. All calls are fire-and-forget; the app answers by calling UI methods. */
export interface UIHooks {
  /** Practice against bots: make a loopback session, then call ui.showLobby(). */
  playSolo(): void;
  /** Play with friends: make an online room. UI already shows the "connecting" cover; call showLobby() or showError(). */
  host(): void;
  /** Join a room by code (trimmed, upper case). Same follow-up as host(). */
  join(code: string): void;
  /** Player backed out of connecting. */
  cancelConnect(): void;
  /** Leave the session and go back to the title. The app calls ui.showMenu() when done. */
  leave(): void;
  /** Name or look edited (already saved to localStorage). Forward to session.setName / setLook if there is one. */
  profile(name: string, look: MarbleLook): void;
  /** Settings changed (already saved). Also called once from createUI with the stored values. */
  settings(s: Settings): void;
  /** Current session or null. The UI reads state/world/track from it, and calls the setReady / setPlaylist / setBots / start / next / toLobby / kick / emote methods itself. */
  session(): SessionLike | null;
  /** Touch buttons currently held, as an IN_* bitmask. OR it with the keyboard bits. */
  touchInput(bits: number): void;
  /** The shortcut now being shown again, or null. While there is one, it comes before the results. */
  replay(): { slot: number; name: string; metres: number; /** which of how many */ nr: number; of: number } | null;
  /** Seen enough: on to the results. */
  skipReplay(): void;
  /** Seen enough of this one. */
  nextReplay(): void;
  /** Click / hover / error noises. Optional. Also a good moment for Sound.unlock(). */
  sound?(kind: 'tap' | 'back' | 'pick' | 'start' | 'error'): void;
}

/** Filled by the app each frame. Reuse one object; the UI does not keep it. Everything is optional except time. */
export interface HudData {
  /** Race clock in seconds, negative before the gate opens. */
  time: number;
  /** Smoothed frames per second, for the counter. */
  fps: number;
  /** Marble index the camera follows (= my slot unless spectating). */
  watching: number;
}

export type FlashKind = 'edge' | 'shortcut' | 'respawn' | 'finish' | 'info';
export type Screen = 'replay' | 'none' | 'menu' | 'customise' | 'connecting' | 'lobby' | 'race' | 'results';

export interface UI {
  readonly screen: Screen;
  /** True when the screen hides the whole canvas (lobby, customise, podium): the app can skip drawing the 3D scene. */
  readonly opaque: boolean;
  /** True while a text field or an overlay has the keyboard: the app should send no race input. */
  readonly capturing: boolean;
  /** Saved player name and look, for createSession(). */
  readonly name: string;
  readonly look: MarbleLook;
  readonly settings: Readonly<Settings>;
  /** Everybody's stars for the tracks, kept in localStorage, for createSession(). */
  readonly ratings: Ratings;
  /** Which key and which controller button does what. */
  readonly controls: Controls;

  showMenu(): void;
  /** Cover with a spinner and a cancel button; null removes it. host()/join() show it on their own. */
  setConnecting(message: string | null): void;
  showLobby(): void;
  /** HUD on. Call at the start of the countdown. Reads session().track / world for the progress strip. */
  showRace(): void;
  showResults(): void;
  /** Call from session.onChange: refreshes whichever screen is up. Never switches screens by itself. */
  refresh(): void;
  /** Convenience: refresh() and move to the screen that session().state.phase asks for. */
  sync(): void;

  /** Every animation frame, on any screen: reads the controllers, works the menus with them, and gives the raw bits for the marble (see combine()). */
  poll(now: number): number;
  /** Every animation frame while racing. Cheap: touches the DOM only when a value changed. */
  frame(d: HudData): void;
  /** Overrides the built-in countdown (which follows d.time): 3, 2, 1, 0 = GO, null = hide. Normally not needed. */
  countdown(n: number | null): void;
  /** Forward every session.onEvent here: the UI turns the local player's falls, shortcuts and finish into flashes. */
  event(e: SimEvent): void;
  /** Big short message over the race. Only needed for things event() does not cover, e.g. flash('info', 'Last lap'). */
  flash(kind: FlashKind, text?: string): void;
  /** Speech bubble from a player. Call from session.onEmote. */
  emote(slot: number, n: number): void;
  /** Small notice at the top; any screen. */
  toast(text: string, ms?: number): void;
  /** Sticky connection warning on the HUD ("Connection is wobbly"), null clears. */
  warn(text: string | null): void;
  /** Blocking message with one button that returns to the title. */
  showError(message: string): void;
  /** Esc menu. Esc toggles it by itself during lobby/race/results. */
  setPaused(open: boolean): void;
  dispose(): void;
}
