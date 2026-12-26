import type { Transport } from '../types.ts';

type Ev = ['message', string, Uint8Array] | ['join', string] | ['leave', string] | ['closed', string];

/**
 * The callback half of a Transport. Events that arrive before the owner has assigned any callback are kept and replayed
 * in order, so nothing is lost between `await createTransport...()` and wiring it up. A throwing callback is logged,
 * never propagated into the network code.
 */
export abstract class Hooks {
  #message: Transport['onMessage'] | null = null;
  #join: Transport['onJoin'] | null = null;
  #leave: Transport['onLeave'] | null = null;
  #closed: Transport['onClosed'] | null = null;
  #early: Ev[] = [];
  #wired = false;

  get onMessage(): Transport['onMessage'] { return this.#message ?? noop; }
  set onMessage(f: Transport['onMessage']) { this.#message = f; this.#wire(); }
  get onJoin(): Transport['onJoin'] { return this.#join ?? noop; }
  set onJoin(f: Transport['onJoin']) { this.#join = f; this.#wire(); }
  get onLeave(): Transport['onLeave'] { return this.#leave ?? noop; }
  set onLeave(f: Transport['onLeave']) { this.#leave = f; this.#wire(); }
  get onClosed(): Transport['onClosed'] { return this.#closed ?? noop; }
  set onClosed(f: Transport['onClosed']) { this.#closed = f; this.#wire(); }

  #wire(): void {
    this.#wired = true;
    if (this.#early.length) queueMicrotask(() => this.#flush());
  }
  #flush(): void {
    while (this.#early.length) this.#fire(this.#early.shift()!);
  }
  /** true = nobody is listening yet, kept for later */
  #hold(e: Ev): boolean {
    if (this.#wired) { if (this.#early.length) this.#flush(); return false; }
    if (this.#early.length < 2000) this.#early.push(e);
    return true;
  }
  #fire(e: Ev): void {
    try {
      switch (e[0]) {
        case 'message': this.#message?.(e[1], e[2]); break;
        case 'join': this.#join?.(e[1]); break;
        case 'leave': this.#leave?.(e[1]); break;
        case 'closed': this.#closed?.(e[1]); break;
      }
    } catch (err) { console.error(`net: ${e[0]} handler failed`, err); }
  }
  protected emitMessage(from: string, data: Uint8Array): void {
    if (this.#wired && !this.#early.length) { // hot path
      try { this.#message?.(from, data); } catch (err) { console.error('net: message handler failed', err); }
    } else { const e: Ev = ['message', from, data]; if (!this.#hold(e)) this.#fire(e); }
  }
  protected emitJoin(peer: string): void { const e: Ev = ['join', peer]; if (!this.#hold(e)) this.#fire(e); }
  protected emitLeave(peer: string): void { const e: Ev = ['leave', peer]; if (!this.#hold(e)) this.#fire(e); }
  protected emitClosed(message: string): void { const e: Ev = ['closed', message]; if (!this.#hold(e)) this.#fire(e); }
}
const noop = (): void => {};
