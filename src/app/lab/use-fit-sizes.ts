import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DEFAULT_HEADER_SIZE, DEFAULT_BODY_SIZE } from "@/lib/store";

export const HEADER_RANGE = { min: 16, max: 160 };
export const BODY_RANGE = { min: 10, max: 40 };
// Auto sizing never goes below these; a very long sample scrolls instead of turning tiny.
const AUTO_HEADER_MIN = 24;
const AUTO_BODY_MIN = 14;
const BOTTOM_GAP = 32;

interface Options {
  headerSize: number; bodySize: number;
  headerAuto: boolean; bodyAuto: boolean;
  setHeaderSize: (n: number) => void; setBodySize: (n: number) => void;
  content: string; // changes whenever the fonts or the shown text change
  mounted: boolean; // the sample card is on the page
}

/** Grows (or shrinks) the auto sizes so the sample card ends just above the bottom of the screen. */
export function useFitSizes({ headerSize, bodySize, headerAuto, bodyAuto, setHeaderSize, setBodySize, content, mounted }: Options) {
  const area = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLParagraphElement>(null);
  const [tick, setTick] = useState(0); // the window resized or a font finished loading

  useEffect(() => {
    const again = () => setTick((t) => t + 1);
    window.addEventListener("resize", again);
    document.fonts.addEventListener("loadingdone", again);
    document.fonts.ready.then(again);
    return () => {
      window.removeEventListener("resize", again);
      document.fonts.removeEventListener("loadingdone", again);
    };
  }, []);

  // A web font arriving changes the card's height without changing any state.
  useEffect(() => {
    if (!card.current) return;
    const seen = new ResizeObserver(() => setTick((t) => t + 1));
    seen.observe(card.current);
    return () => seen.disconnect();
  }, [mounted]);

  useLayoutEffect(() => {
    const a = area.current, c = card.current, h = heading.current, p = body.current;
    if (!a || !c || !h || !p || (!headerAuto && !bodyAuto)) return;
    const room = window.innerHeight - (a.getBoundingClientRect().top + window.scrollY) - BOTTOM_GAP;
    const apply = (hs: number, bs: number) => { h.style.fontSize = `${hs}px`; p.style.fontSize = `${bs}px`; };
    // Measure with whole words only, so a size that would split a word counts as too big.
    h.style.overflowWrap = p.style.overflowWrap = "normal";
    const wide = (el: HTMLElement) => el.scrollWidth > el.clientWidth + 1;
    const largest = (lo: number, hi: number, fits: (n: number) => boolean) => {
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (fits(mid)) lo = mid; else hi = mid - 1;
      }
      return lo;
    };
    const headerCap = largest(AUTO_HEADER_MIN, HEADER_RANGE.max, (n) => { apply(n, bodySize); return !wide(h); });
    const bodyCap = largest(AUTO_BODY_MIN, BODY_RANGE.max, (n) => { apply(headerSize, n); return !wide(p); });
    // One scale for both keeps the header-to-body proportion until one of them reaches its limit.
    const at = (step: number): [number, number] => {
      const scale = step / 100;
      return [
        headerAuto ? Math.min(headerCap, Math.max(AUTO_HEADER_MIN, Math.round(DEFAULT_HEADER_SIZE * scale))) : headerSize,
        bodyAuto ? Math.min(bodyCap, Math.max(AUTO_BODY_MIN, Math.round(DEFAULT_BODY_SIZE * scale))) : bodySize,
      ];
    };
    const step = largest(0, 700, (n) => { apply(...at(n)); return c.offsetHeight <= room; });
    const [hs, bs] = at(step);
    apply(hs, bs);
    h.style.overflowWrap = p.style.overflowWrap = "anywhere";
    setHeaderSize(hs);
    setBodySize(bs);
  }, [mounted, content, tick, headerAuto, bodyAuto, headerSize, bodySize, setHeaderSize, setBodySize]);

  return { area, card, heading, body };
}
