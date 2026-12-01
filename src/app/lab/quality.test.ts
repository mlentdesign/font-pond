import { describe, expect, it } from "vitest";
import { fonts, getFont } from "@/data/fonts";
import { NO_MINIMUMS, QUALITY, clearsBar, meetBar, pairScores, pickPair, readMinimums } from "./quality";

const headers = fonts.filter((f) => f.isHeaderSuitable);
const bodies = fonts.filter((f) => f.isBodySuitable);
const current = { header: getFont("playfair-display")!, body: getFont("inter")! };
const free = { header: false, body: false };

describe("lab quality filters", () => {
  it("lets every pair through when nothing is set", () => {
    expect(clearsBar(headers[0], fonts[5], NO_MINIMUMS)).toBe(true);
  });
  it("only picks pairs that clear every minimum", () => {
    const m = { personalityContrast: 8, legibility: 8, roleFitness: 9, xHeightHarmony: 9 };
    for (let i = 0; i < 50; i++) {
      const [h, b] = pickPair(headers, bodies, current, free, m)!;
      const s = pairScores(h, b);
      for (const q of QUALITY) expect(s[q.key]).toBeGreaterThanOrEqual(m[q.key]);
    }
  });
  it("keeps a locked font", () => {
    const [h] = pickPair(headers, bodies, current, { header: true, body: false }, { ...NO_MINIMUMS, legibility: 8 })!;
    expect(h.id).toBe("playfair-display");
  });
  it("returns null when no pair can clear the bar", () => {
    const poorBody = { header: current.header, body: fonts.find((f) => f.bodyLegibilityScore === 1)! };
    expect(pickPair(headers, bodies, poorBody, { header: false, body: true }, { ...NO_MINIMUMS, legibility: 9 })).toBeNull();
  });
  it("does not change the pools it is given", () => {
    const before = headers.map((f) => f.id).join();
    pickPair(headers, bodies, current, free, { ...NO_MINIMUMS, legibility: 10 });
    expect(headers.map((f) => f.id).join()).toBe(before);
  });
  it("keeps the pair on screen when it already meets the minimums", () => {
    expect(meetBar(headers, bodies, current, free, NO_MINIMUMS)).toEqual([current.header, current.body]);
  });
  it("replaces a pair that falls short, changing one font when that is enough", () => {
    const m = { ...NO_MINIMUMS, personalityContrast: 8 };
    const start = { header: current.header, body: bodies.find((b) => !clearsBar(current.header, b, m))! };
    const [h, b] = meetBar(headers, bodies, start, free, m)!;
    expect(clearsBar(h, b, m)).toBe(true);
    expect(h.id === start.header.id || b.id === start.body.id).toBe(true);
  });
  it("never moves a locked font to meet the minimums", () => {
    const poor = { header: current.header, body: fonts.find((f) => f.bodyLegibilityScore === 1)! };
    const m = { ...NO_MINIMUMS, legibility: 9 };
    expect(meetBar(headers, bodies, poor, { header: false, body: true }, m)).toBeNull();
    expect(meetBar(headers, bodies, poor, { header: true, body: false }, m)![0].id).toBe(current.header.id);
  });
  it("clamps saved values", () => {
    expect(readMinimums({ legibility: 99, xHeightHarmony: 1 })).toEqual({ ...NO_MINIMUMS, legibility: 10 });
  });
});
