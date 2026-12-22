import { describe, expect, it } from "vitest";
import {
  computeIntersectingKeys,
  computeRangeSelection,
  toggleSelectionKey,
} from "./useMarqueeSelection";

describe("marquee selection helpers", () => {
  it("computes positive-area intersections and normalizes reversed rectangles", () => {
    const items = [
      {
        key: "a.ts",
        rect: { left: 10, top: 10, right: 60, bottom: 30 },
      },
      {
        key: "b.ts",
        rect: { left: 70, top: 10, right: 120, bottom: 30 },
      },
      {
        key: "c.ts",
        rect: { left: 10, top: 40, right: 60, bottom: 60 },
      },
      {
        key: "empty.ts",
        rect: { left: 10, top: 70, right: 10, bottom: 90 },
      },
    ];

    expect(
      computeIntersectingKeys(
        { left: 85, top: 55, right: 15, bottom: 15 },
        items,
      ),
    ).toEqual(["a.ts", "b.ts", "c.ts"]);
    expect(
      computeIntersectingKeys(
        { left: 60, top: 10, right: 70, bottom: 30 },
        items,
      ),
    ).toEqual([]);
  });

  it("computes inclusive forward and reverse ranges with safe fallbacks", () => {
    const keys = ["a", "b", "c", "d"];
    expect(computeRangeSelection(keys, "b", "d")).toEqual(["b", "c", "d"]);
    expect(computeRangeSelection(keys, "d", "b")).toEqual(["b", "c", "d"]);
    expect(computeRangeSelection(keys, null, "c")).toEqual(["c"]);
    expect(computeRangeSelection(keys, "missing", "b")).toEqual(["b"]);
    expect(computeRangeSelection(keys, "b", "missing")).toEqual(["missing"]);
  });

  it("toggles one key immutably in both directions", () => {
    const initial = new Set(["a", "b"]);
    const added = toggleSelectionKey(initial, "c");
    expect(added).toEqual(new Set(["a", "b", "c"]));
    expect(initial).toEqual(new Set(["a", "b"]));
    expect(added).not.toBe(initial);

    const removed = toggleSelectionKey(added, "b");
    expect(removed).toEqual(new Set(["a", "c"]));
    expect(added).toEqual(new Set(["a", "b", "c"]));
  });
});
