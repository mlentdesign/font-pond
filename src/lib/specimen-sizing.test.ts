import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import { computeSpecimenSizing, headerLetterOffset, os2WinAscent, os2WinDescent, specimenLineHeight } from "./specimen-sizing";
import { RENDER_METRICS } from "@/data/gf-render-metrics";

// The audit (project_font_pond_approaches_log) requires a full-corpus
// simulation before any specimen-sizing change ships. These tests run the
// real helper across every font with precomputed metrics and assert the
// sizing invariants hold — no clipping, no degenerate sizes, hierarchy kept.

// Metric-path fonts never touch the canvas; a stub ctx is enough to sweep them.
const stubCtx = {
  font: "",
  measureText: () => ({ width: 0 }),
} as unknown as CanvasRenderingContext2D;

const opts = (maxBigPx?: number) => ({
  ctx: stubCtx,
  family: '"Test", sans-serif',
  bigWeight: 600,
  maxBigPx,
});

// Representative card section dimensions across the three pages / breakpoints.
const DIMS: Array<{ name: string; w: number; h: number; maxBigPx?: number }> = [
  { name: "year card (desktop)", w: 352, h: 190, maxBigPx: 80 },
  { name: "year card (tall neighbour)", w: 352, h: 300, maxBigPx: 80 },
  { name: "designer card (tablet)", w: 300, h: 200, maxBigPx: 80 },
  { name: "pair section (desktop)", w: 288, h: 210 },
  { name: "pair section (narrow)", w: 232, h: 150 },
];

const slugs = Object.keys(RENDER_METRICS);

describe("computeSpecimenSizing — corpus sweep", () => {
  it("has a non-trivial font corpus to test", () => {
    expect(slugs.length).toBeGreaterThan(2000);
  });

  it("produces finite, sane sizes for every font at every card size", () => {
    const bad: string[] = [];
    for (const dim of DIMS) {
      for (const slug of slugs) {
        const { bigSize, smallSize, lh, smallGap } = computeSpecimenSizing(slug, dim.w, dim.h, opts(dim.maxBigPx));
        const ok =
          Number.isFinite(bigSize) && Number.isFinite(smallSize) &&
          Number.isFinite(lh) && Number.isFinite(smallGap) &&
          bigSize >= 12 && smallSize > 0 &&
          smallSize <= bigSize &&            // hierarchy: small never exceeds big
          lh >= 1;
        if (!ok) bad.push(`${slug} @ ${dim.name}: big=${bigSize} small=${smallSize} lh=${lh}`);
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it("keeps the small line within the 0.65×big cap", () => {
    for (const slug of slugs.slice(0, 400)) {
      const { bigSize, smallSize } = computeSpecimenSizing(slug, 352, 260, opts(80));
      expect(smallSize).toBeLessThanOrEqual(Math.max(14, Math.floor(bigSize * 0.65)));
    }
  });

  it("fills a normal card — big and small lines are substantial, not stranded", () => {
    // On a normal desktop card most fonts should land well above the floors.
    let bigAtFloor = 0, smallAtFloor = 0;
    for (const slug of slugs) {
      const { bigSize, smallSize } = computeSpecimenSizing(slug, 352, 200, opts(80));
      if (bigSize <= 14) bigAtFloor++;
      if (smallSize <= 14) smallAtFloor++;
    }
    // A handful of extreme display faces may bottom out; the bulk must not.
    expect(bigAtFloor / slugs.length).toBeLessThan(0.05);
    expect(smallAtFloor / slugs.length).toBeLessThan(0.05);
  });
});

describe("headerLetterOffset — corpus sweep", () => {
  it("returns an em string bounded to ±0.4em for every font", () => {
    let outOfRange: string[] = [];
    for (const slug of slugs) {
      const v = headerLetterOffset(slug);
      const n = parseFloat(v);
      if (!Number.isFinite(n) || n < -0.4 || n > 0.4 || !v.endsWith("em")) {
        outOfRange.push(`${slug}: ${v}`);
      }
    }
    expect(outOfRange.slice(0, 5)).toEqual([]);
  });

  it("falls back to 0em for an unknown slug", () => {
    expect(headerLetterOffset("__no-such-font__")).toBe("0em");
  });

  it("only a small minority of fonts need an extreme shift", () => {
    // Most fonts need some offset because OS/2 ascent is generously sized
    // relative to cap-height (~55% > 0.1em). The check is that the long-tail
    // of fonts needing a big shift (>0.3em) stays bounded — that's the
    // decorative / unusual-metric group.
    let extreme = 0;
    for (const slug of slugs) {
      if (Math.abs(parseFloat(headerLetterOffset(slug))) > 0.3) extreme++;
    }
    expect(extreme / slugs.length).toBeLessThan(0.15);
  });
});

describe("os2WinAscent / os2WinDescent — corrupt tables", () => {
  it("keeps Minecraftia and 28 Days Later on measured ink instead of 40em descent", () => {
    const mc = RENDER_METRICS.minecraftia;
    const later = RENDER_METRICS["28-days-later"];
    expect(mc[10]).toBeGreaterThan(2);
    expect(later[10]).toBeGreaterThan(2);
    expect(os2WinDescent(mc)).toBeCloseTo(mc[5], 5);
    expect(os2WinDescent(later)).toBeCloseTo(later[5], 5);
    expect(os2WinAscent(mc)).toBe(mc[9]);
    expect(specimenLineHeight("minecraftia")).toBeLessThanOrEqual(3);
    expect(specimenLineHeight("minecraftia")).toBeCloseTo(mc[9] + mc[5], 5);
  });

  it("leaves a normal font's OS/2 ratios alone", () => {
    const inter = RENDER_METRICS.inter;
    expect(inter[9]).toBeLessThanOrEqual(2);
    expect(inter[10]).toBeLessThanOrEqual(2);
    expect(os2WinAscent(inter)).toBe(inter[9]);
    expect(os2WinDescent(inter)).toBe(inter[10]);
  });

  it("is what the pair result cards use for padding", () => {
    const src = readFileSync(resolve(__dirname, "../components/PairCard.tsx"), "utf8");
    expect(src).toContain("os2WinAscent");
    expect(src).toContain("os2WinDescent");
  });

  it("does not let Minecraftia pair-card padding explode at 36px", () => {
    const m = RENDER_METRICS.minecraftia;
    const os2A = os2WinAscent(m);
    const os2D = os2WinDescent(m);
    const asc = m[11] ?? m[4];
    const headerSize = 36;
    const headerLineHeight = 1.15;
    const inkTop = Math.round(((headerLineHeight + os2A - os2D) / 2 - asc) * headerSize);
    const padTop = Math.max(8, 24 - inkTop);
    expect(padTop).toBeLessThan(80);
    const inkTop22 = Math.round(((1.3 + os2A - os2D) / 2 - asc) * 22);
    const labelMargin = Math.max(4, 4 + Math.max(0, -inkTop22));
    expect(labelMargin).toBeLessThan(24);
  });
});

describe("computeSpecimenSizing — behaviour", () => {
  it("a taller card yields a small line at least as large as a short card", () => {
    for (const slug of slugs.slice(0, 200)) {
      const short = computeSpecimenSizing(slug, 320, 150, opts(80)).smallSize;
      const tall = computeSpecimenSizing(slug, 320, 300, opts(80)).smallSize;
      expect(tall).toBeGreaterThanOrEqual(short);
    }
  });

  it("a wider card yields a big line at least as large as a narrow card", () => {
    for (const slug of slugs.slice(0, 200)) {
      const narrow = computeSpecimenSizing(slug, 220, 220, opts()).bigSize;
      const wide = computeSpecimenSizing(slug, 360, 220, opts()).bigSize;
      expect(wide).toBeGreaterThanOrEqual(narrow);
    }
  });

  it("returns the 8px-grid row gap", () => {
    const { smallGap } = computeSpecimenSizing(slugs[0], 320, 200, opts(80));
    expect(smallGap).toBe(4);
  });
});
