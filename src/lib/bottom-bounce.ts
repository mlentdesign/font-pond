// Calls onHit every time the reader reaches the bottom of the page, however
// briefly, and again for each new push against the bottom (the rubber-band
// bounce). One swipe, wheel flick or key press counts once.

const SLACK_PX = 8; // rounding and zoom leave the last few pixels unreachable
const WHEEL_GAP_MS = 180; // quiet time that separates two wheel gestures
const SAME_MOVE_MS = 250; // a push this soon after a hit is the same movement

export function watchBottomBounce(onHit: () => void): () => void {
  const atBottom = () => {
    const root = document.documentElement;
    return window.scrollY + window.innerHeight >= root.scrollHeight - SLACK_PX;
  };

  let wasAtBottom = atBottom();
  let counted = false; // has the current gesture already produced a hit?

  let lastHit = -Infinity;
  const hit = () => {
    counted = true;
    lastHit = performance.now();
    onHit();
  };
  // A push against the bottom: only counts once per gesture.
  // The browser may scroll before or after telling us about the input, so a
  // push needs the page to have been at the bottom already (arrivals are left
  // to onScroll) and must not repeat an arrival that was just counted.
  const push = () => {
    if (counted || !wasAtBottom || !atBottom()) return;
    if (performance.now() - lastHit < SAME_MOVE_MS) counted = true;
    else hit();
  };
  // Arriving from above always counts, including by dragging the scrollbar.
  const onScroll = () => {
    const now = atBottom();
    if (now && !wasAtBottom) hit();
    wasAtBottom = now;
  };

  let lastWheel = -Infinity;
  let lastDelta = 0;
  let peakDelta = 0;
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.deltaY <= 0 || Math.abs(e.deltaX) > e.deltaY) return;
    const quiet = e.timeStamp - lastWheel > WHEEL_GAP_MS;
    // A second flick can start while the first is still coasting: the deltas
    // die away and then jump back up.
    const reflick = lastDelta < peakDelta / 3 && e.deltaY > lastDelta * 3 && e.deltaY > 12;
    if (quiet || reflick) {
      counted = false;
      peakDelta = 0;
    }
    lastWheel = e.timeStamp;
    lastDelta = e.deltaY;
    peakDelta = Math.max(peakDelta, e.deltaY);
    push();
  };

  let touchY = 0;
  const onTouchStart = (e: TouchEvent) => {
    counted = false;
    touchY = e.touches[0].clientY;
  };
  const onTouchMove = (e: TouchEvent) => {
    if (touchY - e.touches[0].clientY > 4) push();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || !["ArrowDown", "PageDown", "End", " "].includes(e.key)) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest?.("input, textarea, select, button, [contenteditable]")) return;
    counted = false;
    push();
  };

  const passive = { passive: true } as const;
  window.addEventListener("scroll", onScroll, passive);
  window.addEventListener("wheel", onWheel, passive);
  window.addEventListener("touchstart", onTouchStart, passive);
  window.addEventListener("touchmove", onTouchMove, passive);
  window.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("keydown", onKey);
  };
}
