import type { Setup } from './session.ts';

/**
 * The room this tab is in. The code goes in the address, to pass on; the tab itself remembers the rest, so that a refresh
 * leads back to the same room, for the host too. Somebody who only has the address is a new guest and gets the invitation.
 */
export interface Stay {
  code: string;
  /** For whoever runs the room: the secret that gets the same code again, and how the lobby was set up. */
  host?: { key: string; setup: Setup };
  /** This page has already been reloaded to get the version the host has. */
  reloaded?: boolean;
}
const KEY = 'marble-run-room';

/** False if it could not be kept. */
export function keepStay(s: Stay): boolean { try { sessionStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function dropStay(): void { try { sessionStorage.removeItem(KEY); } catch { /* nothing kept either */ } }
export function readStay(): Stay | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); if (typeof s?.code !== 'string') return null;
    return { code: s.code, reloaded: s.reloaded === true, ...(typeof s.host?.key === 'string' ? { host: { key: s.host.key, setup: s.host.setup ?? {} } } : {}) };
  } catch { return null; }
}

/** Put the room in the address bar, or take it out, without adding a step to the back button. */
export function showInAddress(code: string): void {
  try { history.replaceState(history.state, '', location.href.split('#')[0] + (code ? '#' + code : '')); } catch { /* some browsers refuse for a local file */ }
}

let release: (() => void) | null = null;
/** Let go of the room this tab was running. */
export function unclaim(): void { release?.(); release = null; }
/**
 * Only one tab may run a room, and a duplicated tab remembers the same one. Resolves to false if another tab has it.
 * A refresh waits a moment for the page it replaces to let go.
 */
export function claim(code: string): Promise<boolean> {
  unclaim(); if (!navigator.locks) return Promise.resolve(true);
  return new Promise((resolve) => {
    const give = new AbortController(), t = setTimeout(() => give.abort(), 3000);
    navigator.locks.request(KEY + '-' + code, { signal: give.signal }, () => { clearTimeout(t); resolve(true); return new Promise<void>((r) => { release = r; }); }).catch((e) => { clearTimeout(t); resolve(e?.name !== 'AbortError'); });
  });
}
