import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DEFAULT_HEADER_SIZE, DEFAULT_BODY_SIZE } from "@/lib/store";

export const HEADER_RANGE = { min: 16, max: 160 };
export const BODY_RANGE = { min: 14, max: 40 };
export const HEADER_LEADING = { min: 0.8, max: 2, auto: 1.15 };
export const BODY_LEADING = { min: 1, max: 2.4, auto: 1.6 };
// Auto sizing prefers to stay at or above these, and goes smaller only for a very long sample.
const AUTO_HEADER_MIN = 24;
const AUTO_BODY_MIN = 14;
// Line spacing runs from tight (0) to loose (100). Sizes are chosen at REST; spacing then takes up the remainder.
const REST = 30;
const hundredths = (n: number) => Math.round(n * 100) / 100;
const leading = (t: number) => ({ heading: hundredths(1.05 + (0.35 * t) / 100), body: hundredths(1.4 + (0.6 * t) / 100) });

interface Options {
  headerSize: number; bodySize: number;
  headerAuto: boolean; bodyAuto: boolean;
  setHeaderSize: (n: number) => void; setBodySize: (n: number) => void;
  headerLeading: number; bodyLeading: number;
  headerLeadingAuto: boolean; bodyLeadingAuto: boolean;
  setHeaderLeading: (n: number) => void; setBodyLeading: (n: number) => void;
  content: string; // changes whenever the fonts or the shown text change
  mounted: boolean; // the sample card is on the page
}

let ruler: CanvasRenderingContext2D | null = null;
/**
 * Pulls the headline up by the empty space its font and leading leave above the letters, so the visible
 * gap under the font names matches the gap between a field label and its field.
 */
function trimTop(h: HTMLElement) {
  ruler ??= document.createElement("canvas").getContext("2d");
  if (!ruler) return;
  const style = getComputedStyle(h);
  ruler.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const m = ruler.measureText("Hbdhkl");
  const space = (parseFloat(style.lineHeight) - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2
    + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent;
  h.style.marginTop = `${-Math.round(space)}px`; // the label's own 8px margin remains
}

/** True when the sample card sits beside the controls and not above them. */
export const isSideBySide = () => window.matchMedia("(min-width: 64rem)").matches;

/**
 * Side by side, sizes the auto text and its line spacing so the sample card is exactly as tall as the
 * controls panel. Stacked, auto text uses the standard sizes.
 */
export function useFitSizes({ headerSize, bodySize, headerAuto, bodyAuto, setHeaderSize, setBodySize, headerLeading, bodyLeading, headerLeadingAuto, bodyLeadingAuto, setHeaderLeading, setBodyLeading, content, mounted }: Options) {
  const panel = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLParagraphElement>(null);
  const [tick, setTick] = useState(0); // the window or panel resized, or a font finished loading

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

  // A web font arriving or a text box opening changes a height without changing any size state.
  useEffect(() => {
    if (!card.current || !panel.current) return;
    const seen = new ResizeObserver(() => setTick((t) => t + 1));
    seen.observe(card.current);
    seen.observe(panel.current);
    return () => seen.disconnect();
  }, [mounted]);

  useLayoutEffect(() => {
    const side = panel.current, wrap = card.current, h = heading.current, p = body.current;
    const box = wrap?.firstElementChild as HTMLElement | null | undefined;
    if (!side || !box || !h || !p) return;
    // Once a size is set by hand nothing adjusts itself: sizes and leading stay as they are.
    const manual = !headerAuto && !bodyAuto;
    // A chosen leading holds; an automatic one follows t.
    const lines = (t: number) => ({
      heading: headerLeadingAuto && !manual ? leading(t).heading : headerLeading,
      body: bodyLeadingAuto && !manual ? leading(t).body : bodyLeading,
    });
    const apply = (hs: number, bs: number, t: number) => {
      h.style.fontSize = `${hs}px`;
      p.style.fontSize = `${bs}px`;
      h.style.lineHeight = String(lines(t).heading);
      p.style.lineHeight = String(lines(t).body);
      trimTop(h);
    };

    if (!isSideBySide()) {
      const hs = headerAuto ? DEFAULT_HEADER_SIZE : headerSize;
      const bs = bodyAuto ? DEFAULT_BODY_SIZE : bodySize;
      box.style.minHeight = "";
      apply(hs, bs, REST);
      const hl = headerLeadingAuto ? HEADER_LEADING.auto : headerLeading;
      const bl = bodyLeadingAuto ? BODY_LEADING.auto : bodyLeading;
      h.style.lineHeight = String(hl);
      p.style.lineHeight = String(bl);
      trimTop(h);
      setHeaderLeading(hl);
      setBodyLeading(bl);
      setHeaderSize(hs);
      setBodySize(bs);
      return;
    }

    const room = side.offsetHeight;
    box.style.minHeight = "";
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
    const headerCap = largest(HEADER_RANGE.min, HEADER_RANGE.max, (n) => { apply(n, bodySize, REST); return !wide(h); });
    const bodyCap = largest(BODY_RANGE.min, BODY_RANGE.max, (n) => { apply(headerSize, n, REST); return !wide(p); });
    const fits = (hs: number, bs: number, t: number) => { apply(hs, bs, t); return box.offsetHeight <= room; };

    // One scale for both keeps the header-to-body proportion until one of them reaches its limit.
    const solve = (headerMin: number, bodyMin: number, t: number): [number, number] => {
      const at = (step: number): [number, number] => [
        headerAuto ? Math.min(headerCap, Math.max(headerMin, Math.round((DEFAULT_HEADER_SIZE * step) / 100))) : headerSize,
        bodyAuto ? Math.min(bodyCap, Math.max(bodyMin, Math.round((DEFAULT_BODY_SIZE * step) / 100))) : bodySize,
      ];
      return at(largest(0, 1000, (n) => fits(...at(n), t)));
    };
    let t = REST;
    let [hs, bs] = solve(AUTO_HEADER_MIN, AUTO_BODY_MIN, t);
    if (!fits(hs, bs, t)) {
      t = 0;
      [hs, bs] = solve(HEADER_RANGE.min, BODY_RANGE.min, t);
    }
    // Then spread the lines to use what is left.
    t = largest(t, 100, (n) => fits(hs, bs, n));
    apply(hs, bs, t);
    h.style.overflowWrap = p.style.overflowWrap = "anywhere";
    box.style.minHeight = `${room}px`;
    setHeaderSize(hs);
    setBodySize(bs);
    setHeaderLeading(lines(t).heading);
    setBodyLeading(lines(t).body);
  }, [mounted, content, tick, headerAuto, bodyAuto, headerSize, bodySize, setHeaderSize, setBodySize, headerLeading, bodyLeading, headerLeadingAuto, bodyLeadingAuto, setHeaderLeading, setBodyLeading]);

  return { panel, card, heading, body };
}
