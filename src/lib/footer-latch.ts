/** Compact footer holds at the fold this long before extra links can come up. */
export const FOOTER_LATCH_MS = 1000;
export const FOOTER_LATCH_SLACK = 8;

/** True when the compact bar sits on the viewport bottom and extra links are still below the fold. */
export function isCompactFlush(
  barBottom: number,
  pagesTop: number,
  viewportHeight: number,
  slack = FOOTER_LATCH_SLACK,
): boolean {
  return (
    barBottom <= viewportHeight + slack &&
    barBottom >= viewportHeight - slack &&
    pagesTop >= viewportHeight - slack
  );
}

export function barIsBelowViewport(barTop: number, viewportHeight: number): boolean {
  return barTop > viewportHeight;
}

/**
 * If this downward movement should catch the compact bar at the fold, return
 * the scrollY to hold at. Otherwise null (let the page scroll).
 */
export function latchScrollTarget(
  barBottom: number,
  _pagesTop: number,
  viewportHeight: number,
  scrollY: number,
  deltaPx: number,
  slack = FOOTER_LATCH_SLACK,
): number | null {
  if (deltaPx <= 0) return null;
  const distToFlush = barBottom - viewportHeight;
  if (distToFlush < -slack) return null;
  if (distToFlush > 0 && deltaPx < distToFlush) return null;
  return scrollY + Math.max(0, distToFlush);
}

export function wheelDeltaPx(e: WheelEvent): number {
  if (e.deltaMode === 1) return e.deltaY * 16;
  if (e.deltaMode === 2) return e.deltaY * window.innerHeight;
  return e.deltaY;
}

/**
 * Holds downward scroll for FOOTER_LATCH_MS once the compact bar hits the fold,
 * then lets the extra links come up. onLatch fires once per visit from above.
 */
export function watchFooterLatch(
  getBar: () => HTMLElement | null,
  getPages: () => HTMLElement | null,
  onLatch: () => void,
  holdMs = FOOTER_LATCH_MS,
): () => void {
  let armed = false;
  let holdUntil = 0;
  let holdY = 0;
  let touchY = 0;

  const resetIfLeft = () => {
    const bar = getBar();
    if (!bar) return;
    if (barIsBelowViewport(bar.getBoundingClientRect().top, window.innerHeight)) {
      armed = false;
      holdUntil = 0;
    }
  };

  const holding = () => performance.now() < holdUntil;

  const beginHoldAt = (y: number) => {
    if (armed) return;
    armed = true;
    holdY = y;
    holdUntil = performance.now() + holdMs;
    window.scrollTo(0, holdY);
    onLatch();
  };

  const targetForDelta = (deltaPx: number) => {
    const bar = getBar();
    const pages = getPages();
    if (!bar || !pages) return null;
    const br = bar.getBoundingClientRect();
    const pr = pages.getBoundingClientRect();
    return latchScrollTarget(br.bottom, pr.top, window.innerHeight, window.scrollY, deltaPx);
  };

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const px = wheelDeltaPx(e);
    if (px <= 0) {
      resetIfLeft();
      return;
    }
    if (holding()) {
      e.preventDefault();
      window.scrollTo(0, holdY);
      return;
    }
    if (armed) return;
    const target = targetForDelta(px);
    if (target == null) return;
    e.preventDefault();
    beginHoldAt(target);
  };

  const onTouchStart = (e: TouchEvent) => {
    touchY = e.touches[0].clientY;
  };

  const onTouchMove = (e: TouchEvent) => {
    const y = e.touches[0].clientY;
    const px = touchY - y;
    touchY = y;
    if (px <= 0) {
      resetIfLeft();
      return;
    }
    if (holding()) {
      e.preventDefault();
      window.scrollTo(0, holdY);
      return;
    }
    if (armed) return;
    const target = targetForDelta(px);
    if (target == null) return;
    e.preventDefault();
    beginHoldAt(target);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || !["ArrowDown", "PageDown", "End", " "].includes(e.key)) return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest?.("input, textarea, select, button, [contenteditable]")) return;
    const vh = window.innerHeight;
    const px = e.key === "PageDown" || e.key === "End" || e.key === " " ? vh : 40;
    if (holding()) {
      e.preventDefault();
      window.scrollTo(0, holdY);
      return;
    }
    if (armed) return;
    const target = targetForDelta(px);
    if (target == null) return;
    e.preventDefault();
    beginHoldAt(target);
  };

  const onScroll = () => {
    resetIfLeft();
    if (holding() && window.scrollY > holdY) window.scrollTo(0, holdY);
  };

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("keydown", onKey);
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("scroll", onScroll);
  };
}
