import { describe, expect, it } from "vitest";
import { nearMenu } from "./hover-area";

const button = { left: 300, right: 340, top: 0, bottom: 40 };
const menu = { left: 84, right: 340, top: 48, bottom: 400 };

describe("menu hover area", () => {
  it("covers the button, the menu and the gap between them", () => {
    for (const [x, y] of [[320, 20], [200, 200], [320, 44], [90, 395]]) expect(nearMenu(x, y, button, menu)).toBe(true);
  });
  it("protects a diagonal move from the button to the far side of the menu", () => {
    for (let t = 0; t <= 1; t += 0.1) expect(nearMenu(320 - 226 * t, 20 + 40 * t, button, menu)).toBe(true);
  });
  it("lets go once the pointer is well away", () => {
    for (const [x, y] of [[20, 20], [500, 200], [200, 460], [320, -40]]) expect(nearMenu(x, y, button, menu)).toBe(false);
  });
});
