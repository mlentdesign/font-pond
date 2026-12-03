import { describe, expect, it } from "vitest";
import { labAutoResizeOn, sizesAtStep, stackedRoom } from "./use-fit-sizes";

describe("stacked sample room", () => {
  it("fills a square of the card width on a phone", () => {
    expect(stackedRoom(340, 844)).toBe(340);
  });
  it("caps a wide stacked tablet at half the viewport", () => {
    expect(stackedRoom(720, 1024)).toBe(512);
  });
  it("never shrinks below 160px", () => {
    expect(stackedRoom(100, 200)).toBe(160);
  });
});

describe("auto-resize checkbox restore", () => {
  it("starts on when the person has never used the checkbox", () => {
    expect(labAutoResizeOn({})).toBe(true);
    expect(labAutoResizeOn({ autoResize: false })).toBe(true);
    expect(labAutoResizeOn(undefined)).toBe(true);
  });
  it("keeps an explicit off from Settings", () => {
    expect(labAutoResizeOn({ autoResizeUserSet: true, autoResize: false })).toBe(false);
  });
  it("keeps an explicit on from Settings", () => {
    expect(labAutoResizeOn({ autoResizeUserSet: true, autoResize: true })).toBe(true);
  });
});

describe("pair size ratio", () => {
  it("keeps 36px header and 16px body at step 100", () => {
    expect(sizesAtStep(100, 160, 40, 24, 14)).toEqual([36, 16]);
  });
  it("scales both together until a cap", () => {
    expect(sizesAtStep(200, 160, 40, 24, 14)).toEqual([72, 32]);
  });
  it("stops the body at its cap while the header can still grow", () => {
    expect(sizesAtStep(300, 160, 40, 24, 14)).toEqual([108, 40]);
  });
});
