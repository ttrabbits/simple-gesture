import type { GestureMapping } from "./settings";
import { describe, expect, it } from "vitest";
import { appendDirection, isDoubleRightClick, type RightClick } from "./gesture-input";

const FIRST_CLICK: RightClick = {
  point: { x: 100, y: 200 },
  timestamp: 1_000
};

describe("double right-click detection", () => {
  it("accepts a second click near the same position within the delay", () => {
    expect(isDoubleRightClick(FIRST_CLICK, { x: 104, y: 203 }, 1_300)).toBe(
      true
    );
  });

  it("rejects a second click after the delay", () => {
    expect(isDoubleRightClick(FIRST_CLICK, { x: 100, y: 200 }, 1_351)).toBe(
      false
    );
  });

  it("rejects a second click too far from the first click", () => {
    expect(isDoubleRightClick(FIRST_CLICK, { x: 109, y: 200 }, 1_200)).toBe(
      false
    );
  });

  it("accepts clicks exactly on the time and distance boundaries", () => {
    expect(isDoubleRightClick(FIRST_CLICK, { x: 108, y: 200 }, 1_350)).toBe(
      true
    );
  });

  it("rejects a timestamp older than the first click", () => {
    expect(isDoubleRightClick(FIRST_CLICK, { x: 100, y: 200 }, 999)).toBe(
      false
    );
  });

  it("rejects a click when there is no previous click", () => {
    expect(isDoubleRightClick(null, { x: 100, y: 200 }, 1_000)).toBe(false);
  });
});

describe("gesture cancellation", () => {
  const mappings: GestureMapping[] = [
    { id: "down", directions: ["D"], action: "back" },
    { id: "turn", directions: ["D", "R", "D"], action: "reload" }
  ];

  it("cancels an unmatched turn after a single stroke until release", () => {
    const cancelled = appendDirection(["D"], "L", mappings);
    expect(cancelled).toBeNull();
    expect(appendDirection(cancelled, "D", mappings)).toBeNull();
  });

  it("cancels when no mapping extends a two-stroke gesture", () => {
    expect(appendDirection(["D", "R"], "D", [
      { id: "close", directions: ["D", "R"], action: "closeCurrentTab" }
    ])).toBeNull();
  });

  it("allows a longer mapping that shares a shorter gesture", () => {
    expect(appendDirection(["D"], "R", mappings)).toEqual(["D", "R"]);
    expect(appendDirection(["D", "R"], "D", mappings)).toEqual(["D", "R", "D"]);
  });

  it.each(["L", "R"] as const)("cancels DRD followed by %s", (direction) => {
    expect(appendDirection(["D", "R", "D"], direction, mappings)).toBeNull();
  });

  it("allows extending the same stroke", () => {
    expect(appendDirection(["D", "R", "D"], "D", mappings)).toEqual(["D", "R", "D"]);
  });
});
