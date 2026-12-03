import { describe, expect, it } from "vitest";
import {
  isCompactFlush,
  barIsBelowViewport,
  latchScrollTarget,
  FOOTER_LATCH_MS,
} from "./footer-latch";

describe("footer latch", () => {
  it("holds for a full second of scrolling", () => {
    expect(FOOTER_LATCH_MS).toBe(1000);
  });

  it("treats the compact bar as flush when extra links are still below the fold", () => {
    expect(isCompactFlush(800, 824, 800)).toBe(true);
    expect(isCompactFlush(800, 800, 800)).toBe(true);
    expect(isCompactFlush(792, 808, 800)).toBe(true);
  });

  it("is not flush once extra links have entered the viewport", () => {
    expect(isCompactFlush(776, 760, 800)).toBe(false);
    expect(isCompactFlush(700, 724, 800)).toBe(false);
  });

  it("resets once the bar has gone back below the viewport", () => {
    expect(barIsBelowViewport(801, 800)).toBe(true);
    expect(barIsBelowViewport(800, 800)).toBe(false);
  });

  it("lets small downward moves through until they would pass the fold", () => {
    expect(latchScrollTarget(900, 924, 800, 100, 40)).toBeNull();
    expect(latchScrollTarget(900, 924, 800, 100, 100)).toBe(200);
  });

  it("snaps back to the fold when a flick would overshoot into the extra links", () => {
    expect(latchScrollTarget(820, 844, 800, 400, 80)).toBe(420);
  });

  it("holds at the current scroll when the bar is already flush", () => {
    expect(latchScrollTarget(800, 824, 800, 500, 40)).toBe(500);
  });

  it("does not catch a page that is already showing extra links", () => {
    expect(latchScrollTarget(700, 724, 800, 600, 40)).toBeNull();
  });
});
