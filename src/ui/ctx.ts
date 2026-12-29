import type { MarbleLook } from '../types.ts';
import type { Ratings } from '../game/ratings.ts';
import type { Controls } from './controls.ts';
import type { Wallet } from './store.ts';
import type { Settings, UIHooks } from './types.ts';
/** Shared by the screens. */
export interface Ctx {
  hooks: UIHooks; name: string; look: MarbleLook; settings: Settings; solo: boolean; wallet: Wallet; ratings: Ratings; controls: Controls; /** what the race on the results screen paid into the wallet */ earned: number; touch: boolean;
  setProfile(name: string, look: MarbleLook): void; setSettings(s: Partial<Settings>): void;
  toast(t: string, ms?: number): void; customise(): void; pause(): void; host(): void; join(code: string): void; playSolo(): void; leave(): void;
}
