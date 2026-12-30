import { describe, expect, it } from "vitest";
import { formatGameTime, formatLastPlayed } from "@/lib/format";
import { STANDARD, cloneSettings, settingsDifferences } from "@/lib/settings";
import { DEFAULT_HISTORY, historyApiPath, historySearch, isFiltered, parseHistory } from "@/lib/history";

const parse = (search: string) => parseHistory(new URLSearchParams(search));

describe("the match history's address", () => {
  it("is the plain history when it says nothing, or nothing it says is understood", () => {
    expect(parse("")).toEqual(DEFAULT_HISTORY);
    expect(parse("type=secret&sort=fastest&dates=tomorrow&page=0&from=2026-01-01")).toEqual(DEFAULT_HISTORY);
    for (const page of ["-2", "1.5", "abc", "1e9", ""]) expect(parse(`page=${page}`).page).toBe(1);
  });

  it("reads back what it was written from", () => {
    const views = [
      DEFAULT_HISTORY,
      { ...DEFAULT_HISTORY, type: "custom", sort: "oldest", dates: "30d", page: 4 },
      { ...DEFAULT_HISTORY, type: "ranked", sort: "score_desc", page: 2 },
      { ...DEFAULT_HISTORY, dates: "custom", from: "2026-11-01", to: "2026-11-24" },
      { ...DEFAULT_HISTORY, dates: "custom", from: "", to: "2026-11-24" },
      { ...DEFAULT_HISTORY, dates: "custom" },
    ] as const;
    for (const view of views) expect(parse(historySearch(view))).toEqual(view);
    expect(historySearch(DEFAULT_HISTORY)).toBe("");
    expect(historySearch({ ...DEFAULT_HISTORY, type: "ranked", page: 3 })).toBe("type=ranked&page=3");
  });

  it("makes a score order a ranked list, whatever type is asked for", () => {
    expect(parse("sort=score_desc&type=custom").type).toBe("ranked");
    expect(parse("sort=score_asc").type).toBe("ranked");
    expect(parse("sort=oldest&type=custom").type).toBe("custom");
  });

  it("keeps the ends of a range only for a custom range, and only real dates", () => {
    expect(parse("dates=7d&from=2026-11-01&to=2026-11-24")).toMatchObject({ dates: "7d", from: "", to: "" });
    expect(parse("dates=custom&from=2026-02-30&to=2026-11-24")).toMatchObject({ from: "", to: "2026-11-24" });
    expect(parse("dates=custom&from=11/01/2026&to=2026-13-01")).toMatchObject({ from: "", to: "" });
    expect(parse("dates=custom&from=2024-02-29")).toMatchObject({ from: "2024-02-29" });
  });

  it("asks the API for the same view", () => {
    expect(historyApiPath("ada", DEFAULT_HISTORY)).toBe("/games?user=ada&sort=newest&page=1&limit=20");
    expect(historyApiPath("ada", { ...DEFAULT_HISTORY, type: "custom", dates: "today", page: 2 })).toBe(
      "/games?user=ada&sort=newest&page=2&limit=20&ranked=false&days=1",
    );
    expect(historyApiPath("ada", { ...DEFAULT_HISTORY, type: "ranked", sort: "score_asc", dates: "1y" })).toBe(
      "/games?user=ada&sort=score_asc&page=1&limit=20&ranked=true&days=365",
    );
    expect(historyApiPath("ada", { ...DEFAULT_HISTORY, dates: "custom", from: "2026-11-01", to: "" })).toBe(
      "/games?user=ada&sort=newest&page=1&limit=20&since=2026-11-01",
    );
    expect(historyApiPath("ada", { ...DEFAULT_HISTORY, dates: "custom" })).toBe("/games?user=ada&sort=newest&page=1&limit=20");
  });

  it("counts the type and the dates as filters, not the order or the page", () => {
    expect(isFiltered({ ...DEFAULT_HISTORY, sort: "oldest", page: 3 })).toBe(false);
    expect(isFiltered({ ...DEFAULT_HISTORY, type: "ranked" })).toBe(true);
    expect(isFiltered({ ...DEFAULT_HISTORY, dates: "custom" })).toBe(true);
  });
});

describe("formatLastPlayed", () => {
  it("words the day as the history does, in small letters", () => {
    expect(formatLastPlayed("2026-11-24T22:41:05", "2026-11-24")).toBe("today at 10:41 PM");
    expect(formatLastPlayed("2026-11-23T00:05:00", "2026-11-24")).toBe("yesterday at 12:05 AM");
    expect(formatLastPlayed("2026-11-22T12:00:00", "2026-11-24")).toBe("Nov 22, 12:00 PM");
  });
});

describe("formatGameTime", () => {
  it("names today and yesterday, by the player's own date", () => {
    expect(formatGameTime("2026-11-24T22:41:05", "2026-11-24")).toBe("Today at 10:41 PM");
    expect(formatGameTime("2026-11-23T00:05:00", "2026-11-24")).toBe("Yesterday at 12:05 AM");
    expect(formatGameTime("2026-11-22T12:00:00", "2026-11-24")).toBe("Nov 22, 12:00 PM");
  });

  it("crosses a month and a year", () => {
    expect(formatGameTime("2026-10-31T09:00:00", "2026-11-01")).toBe("Yesterday at 9:00 AM");
    expect(formatGameTime("2025-12-31T23:59:00", "2026-01-01")).toBe("Yesterday at 11:59 PM");
    expect(formatGameTime("2025-12-30T23:59:00", "2026-01-01")).toBe("Dec 30, 2025, 11:59 PM");
  });

  it("gives a plain date to a game dated after today (the player's timezone moved)", () => {
    expect(formatGameTime("2026-11-25T01:00:00", "2026-11-24")).toBe("Nov 25, 1:00 AM");
  });
});

describe("settingsDifferences", () => {
  const custom = (change: (settings: ReturnType<typeof cloneSettings>) => void) => {
    const settings = cloneSettings(STANDARD);
    change(settings);
    return settingsDifferences(settings);
  };

  it("says nothing about the standard settings", () => {
    expect(settingsDifferences(STANDARD)).toEqual([]);
  });

  it("names only what was changed", () => {
    expect(custom((s) => (s.duration = 30))).toEqual(["30s"]);
    expect(custom((s) => (s.mul = { a: [2, 20], b: [2, 20] }))).toEqual(["×÷ 2–20 and 2–20"]);
    expect(custom((s) => (s.add.b = [2, 50]))).toEqual(["+− 2–100 and 2–50"]);
  });

  it("shows which of a pair is on, and a pair that is off", () => {
    expect(custom((s) => (s.ops.div = false))).toEqual(["× 2–12 and 2–100"]);
    expect(custom((s) => (s.ops.add = false))).toEqual(["− 2–100 and 2–100"]);
    expect(custom((s) => (s.ops.add = s.ops.sub = false))).toEqual(["no +−"]);
  });

  it("puts the length first, then addition, then multiplication", () => {
    expect(
      custom((s) => {
        s.duration = 60;
        s.ops.mul = s.ops.div = false;
        s.add = { a: [10, 99], b: [10, 99] };
      }),
    ).toEqual(["60s", "+− 10–99 and 10–99", "no ×÷"]);
  });
});
