import { describe, expect, it } from "vitest";
import { roundTicks } from "@/lib/ticks";

describe("roundTicks", () => {
  it("covers the range in round steps", () => {
    expect(roundTicks(23, 43)).toEqual([20, 25, 30, 35, 40, 45]);
    expect(roundTicks(21, 49)).toEqual([20, 30, 40, 50]);
    expect(roundTicks(3, 7)).toEqual([3, 4, 5, 6, 7]);
    expect(roundTicks(0, 180)).toEqual([0, 50, 100, 150, 200]);
  });

  it("takes fractional ends, such as a rolling average", () => {
    expect(roundTicks(28.4, 41.2)).toEqual([25, 30, 35, 40, 45]);
  });

  it("puts a single value in the middle of its axis", () => {
    expect(roundTicks(30, 30)).toEqual([29, 30, 31]);
  });
});
