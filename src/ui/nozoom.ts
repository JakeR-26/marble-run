const TAPPABLE = 'button,input,label,a', GAP = 400; // ms between two taps that a browser may read as a double tap

/**
 * Keeps the page at its own size on phones. The viewport tag and `touch-action` in index.html are enough for most browsers;
 * Safari on iPhones and iPads ignores the first when pinching, so the gestures are cancelled here too.
 * Pointer events still arrive, so the stick and the buttons work with any number of fingers and as fast as they are tapped.
 */
export function noZoom() {
  const stop = (e: Event) => { if (e.cancelable) e.preventDefault(); }, active = { passive: false }; let last = -GAP;
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, stop, active);
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) stop(e); }, active);
  document.addEventListener('touchend', (e) => { // cancelling also cancels the click, so menu buttons are left to touch-action; the race pads do not use clicks
    const el = e.target as Element, quick = e.timeStamp - last < GAP; last = e.timeStamp;
    if (quick && (el.closest('.pads') || !el.closest(TAPPABLE))) stop(e);
  }, active);
}
