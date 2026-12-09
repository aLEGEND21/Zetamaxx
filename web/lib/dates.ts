// Calendar-date arithmetic on "YYYY-MM-DD" strings from the API.
//
// A date is turned into a day number (days since 1970-01-01) with Date.UTC, and
// back with UTC getters. No local timezone is ever involved, so a date can
// never shift to the previous day the way `new Date("2026-11-24")` does in US
// timezones.

const DAY_MS = 86_400_000;

export function dayNumber(localDate: string): number {
  const [year, month, day] = localDate.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

export function fromDayNumber(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** 0 = Sunday ... 6 = Saturday. */
export function weekday(localDate: string): number {
  return (((dayNumber(localDate) + 4) % 7) + 7) % 7; // 1970-01-01 was a Thursday
}

export function monthOf(localDate: string): number {
  return Number(localDate.slice(5, 7));
}

/** A month as one number that counts on across years: "2026-11-24" -> 2026 * 12 + 10. */
export function monthNumber(localDate: string): number {
  return Number(localDate.slice(0, 4)) * 12 + monthOf(localDate) - 1;
}

/** The first day of such a month: 24322 -> "2026-11-01". */
export function firstOfMonth(month: number): string {
  return `${String(Math.floor(month / 12)).padStart(4, "0")}-${String((month % 12) + 1).padStart(2, "0")}-01`;
}

// A calendar widget (react-day-picker, components/ui/calendar.tsx) works in Date objects on the
// browser's own clock. These two are the only way a "YYYY-MM-DD" date goes into one or comes
// back out: the Date is built from, and read by, its year, month and day as the browser counts
// them, so the day is the same on both sides whatever the timezone. (Never `new Date(text)`.)

/** "2026-11-24" -> the Date at the start of November 24, 2026 where the browser is. */
export function toCalendarDate(localDate: string): Date {
  const [year, month, day] = localDate.split("-").map(Number);
  const date = new Date(2000, 0, 1); // midnight, local
  date.setFullYear(year, month - 1, day); // not `new Date(year, …)`, which reads 50 as 1950
  return date;
}

/** The day such a Date falls on where the browser is: -> "2026-11-24". */
export function fromCalendarDate(date: Date): string {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
