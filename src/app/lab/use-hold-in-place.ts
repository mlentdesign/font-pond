import { useEffect, useLayoutEffect, useRef } from "react";

/**
 * Keeps the control being adjusted at the same spot on screen while the content around it changes height:
 * the page scrolls to make up the difference. Where the page can't scroll that far, a spacer above or
 * below makes up the rest, and it is taken away again, unseen, as soon as scrolling allows.
 */
export function useHoldInPlace() {
  const above = useRef<HTMLDivElement>(null);
  const below = useRef<HTMLDivElement>(null);
  const held = useRef<{ el: Element; top: number } | null>(null);
  const frame = useRef(0);

  const resize = (el: HTMLElement, by: number) => { el.style.height = `${Math.max(0, el.offsetHeight + by)}px`; };
  const scroll = (by: number) => window.scrollBy({ top: by, behavior: "instant" });

  const settle = () => {
    const h = held.current, a = above.current, b = below.current;
    if (!h || !a || !b || !h.el.isConnected) return;
    const off = () => h.el.getBoundingClientRect().top - h.top;
    if (off() > 0.5 && a.offsetHeight) resize(a, -off());
    if (Math.abs(off()) > 0.5) scroll(off());
    if (off() > 0.5) { resize(b, off()); scroll(off()); }
    else if (off() < -0.5) resize(a, -off());
  };

  // Runs after every change to the page, once the sample has been re-fitted.
  useLayoutEffect(settle);

  useEffect(() => {
    const release = () => {
      const a = above.current, b = below.current;
      if (held.current || !a || !b) return;
      const n = Math.min(a.offsetHeight, window.scrollY);
      if (n > 0) { resize(a, -n); scroll(-n); }
      if (b.offsetHeight) {
        const needed = window.scrollY + window.innerHeight - (document.documentElement.scrollHeight - b.offsetHeight);
        if (needed < b.offsetHeight) b.style.height = `${Math.max(0, needed)}px`;
      }
    };
    window.addEventListener("scroll", release, { passive: true });
    return () => { window.removeEventListener("scroll", release); cancelAnimationFrame(frame.current); };
  }, []);

  /** Call with the control just before a change that may move it. */
  const hold = (el: Element) => {
    held.current = { el, top: el.getBoundingClientRect().top };
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => { settle(); held.current = null; });
    });
  };

  return { above, below, hold };
}
