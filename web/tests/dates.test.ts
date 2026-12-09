import { describe, expect, it } from "vitest";
import { dayNumber, fromCalendarDate, fromDayNumber, toCalendarDate } from "@/lib/dates";

describe("dates for a calendar widget", () => {
  it("gives the widget the same day it was given, whatever the timezone", () => {
    // Every day of two years (a leap year among them), so every clock change is crossed.
    for (let day = dayNumber("2026-01-01"); day <= dayNumber("2028-12-31"); day++) {
      const text = fromDayNumber(day);
      const date = toCalendarDate(text);
      expect([date.getFullYear(), date.getMonth() + 1, date.getDate()]).toEqual(text.split("-").map(Number));
      expect(fromCalendarDate(date)).toBe(text);
    }
  });

  it("reads the day off the browser's clock, at any time of that day", () => {
    expect(fromCalendarDate(new Date(2026, 10, 24, 0, 0, 0))).toBe("2026-11-24");
    expect(fromCalendarDate(new Date(2026, 10, 24, 23, 59, 59))).toBe("2026-11-24");
    expect(fromCalendarDate(new Date(2026, 0, 5, 12))).toBe("2026-01-05");
  });

  it("keeps an early year as written", () => {
    expect(toCalendarDate("0050-03-09").getFullYear()).toBe(50);
    expect(fromCalendarDate(toCalendarDate("0050-03-09"))).toBe("0050-03-09");
  });
});
