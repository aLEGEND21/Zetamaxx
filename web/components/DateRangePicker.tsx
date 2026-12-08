"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { dayNumber, firstOfMonth, fromDayNumber, monthNumber, weekday } from "@/lib/dates";
import { formatLocalDate, viewerLocal } from "@/lib/format";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** From this width the calendar shows two months side by side (Tailwind's `md`). */
const TWO_MONTHS = "(min-width: 768px)";

function CalendarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-muted">
      <rect x="1.75" y="2.75" width="10.5" height="9.5" rx="1.75" />
      <path d="M1.75 5.75h10.5M4.5 1.5v2.25M9.5 1.5v2.25" />
    </svg>
  );
}

function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={back ? "M8.5 3 4.5 7l4 4" : "m5.5 3 4 4-4 4"} />
    </svg>
  );
}

const NAV_BUTTON = "flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-bg hover:text-text pointer-coarse:h-9 pointer-coarse:w-9";

type Props<P extends string> = {
  /** What the button says: the active preset's name, or the chosen dates. */
  label: string;
  presets: readonly { value: P; label: string }[];
  /** The preset in force, or null while a range chosen on the calendar is. */
  preset: P | null;
  /** That range's ends as "YYYY-MM-DD" ("" for an open end); ignored while a preset is in force. */
  from: string;
  to: string;
  /** The last day that can be chosen. Until it is known, the viewer's own date stands in. */
  today?: string;
  /** Days worth pointing out (here, the days with games), as "YYYY-MM-DD": each gets a dot. */
  marked?: ReadonlySet<string>;
  onPreset: (preset: P) => void;
  onRange: (from: string, to: string) => void;
};

/** One button for a range of dates. It opens a small window with the presets down one side and
 *  a calendar beside them (two months on a wide screen, one on a narrow one; on a phone the
 *  presets sit above it). A preset applies at once. On the calendar the first day chosen starts
 *  a range and the second ends it, in either order, and that applies it; there is nothing else
 *  to confirm.
 *
 *  The window floats over the page, so it is one of the few things with a shadow (the app
 *  otherwise draws borders): without one it reads as part of the list it covers.
 *
 *  The window is placed against the nearest positioned ancestor: as wide as it on a phone, and
 *  hanging from its right edge otherwise.
 *
 *  Keys: arrows move by a day or a week, Home and End to the ends of the week, Page Up and Page
 *  Down by a month, Enter or Space choose, Escape closes. Days are plain "YYYY-MM-DD" dates
 *  handled as day numbers (lib/dates.ts), so no timezone can move one. */
export function DateRangePicker<P extends string>({ label, presets, preset, from, to, today, marked, onPreset, onRange }: Props<P>) {
  const [open, setOpen] = useState(false);
  /** The last month shown (the only one on a narrow screen), as a month number. */
  const [anchor, setAnchor] = useState(0);
  /** The day the arrow keys are on: the one day of the calendar that Tab stops at. */
  const [cursor, setCursor] = useState(0);
  /** The first day of a range being chosen, until the second is. */
  const [start, setStart] = useState<number | null>(null);
  /** Where that range would end: the day under the pointer or the arrow keys. */
  const [preview, setPreview] = useState<number | null>(null);
  const [last, setLast] = useState(0); // the last day that can be chosen, fixed when the window opens
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const focusCursor = useRef(false);

  const close = (refocus: boolean) => {
    setOpen(false);
    setStart(null);
    setPreview(null);
    if (refocus) button.current?.focus();
  };

  const show = () => {
    const limit = dayNumber(today ?? viewerLocal(new Date().toISOString()).slice(0, 10));
    const on = Math.min(preset === null && to ? dayNumber(to) : limit, limit);
    setLast(limit);
    setCursor(on);
    setAnchor(monthNumber(fromDayNumber(on)));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    // Opened: the keyboard goes to the preset in force, or to the calendar's day.
    (panel.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? panel.current?.querySelector<HTMLElement>('[tabindex="0"]'))?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) close(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  // After an arrow key: focus follows the cursor, once its month is on screen.
  useEffect(() => {
    if (!focusCursor.current) return;
    focusCursor.current = false;
    panel.current?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus({ preventScroll: true });
  }, [cursor, anchor]);

  const moveTo = (day: number) => {
    const to = Math.min(day, last);
    const month = monthNumber(fromDayNumber(to));
    const shown = window.matchMedia(TWO_MONTHS).matches ? 2 : 1;
    if (month > anchor) setAnchor(month);
    else if (month < anchor - (shown - 1)) setAnchor(month + shown - 1);
    setCursor(to);
    if (start !== null) setPreview(to);
    focusCursor.current = true;
  };

  /** The same day of the month, `by` months away (the month's last day if it is shorter). */
  const monthsAway = (day: number, by: number) => {
    const date = fromDayNumber(day);
    const first = dayNumber(firstOfMonth(monthNumber(date) + by));
    const length = dayNumber(firstOfMonth(monthNumber(date) + by + 1)) - first;
    return first + Math.min(Number(date.slice(8, 10)), length) - 1;
  };

  const onKeys = (event: KeyboardEvent) => {
    const steps: Record<string, number> = {
      ArrowLeft: cursor - 1,
      ArrowRight: cursor + 1,
      ArrowUp: cursor - 7,
      ArrowDown: cursor + 7,
      Home: cursor - weekday(fromDayNumber(cursor)),
      End: cursor + 6 - weekday(fromDayNumber(cursor)),
      PageUp: monthsAway(cursor, -1),
      PageDown: monthsAway(cursor, 1),
    };
    if (!(event.key in steps)) return;
    event.preventDefault();
    moveTo(steps[event.key]);
  };

  const turn = (by: number) => {
    const month = anchor + by;
    setAnchor(month);
    // Keep the calendar's one Tab stop on a day that is on screen.
    setCursor(Math.min(dayNumber(firstOfMonth(month)), last));
  };

  const choose = (day: number) => {
    if (start === null) {
      setStart(day);
      setPreview(day);
      setCursor(day);
      return;
    }
    onRange(fromDayNumber(Math.min(start, day)), fromDayNumber(Math.max(start, day)));
    close(true);
  };

  // What is marked: the range being chosen, or else the chosen one (a preset marks nothing).
  let low: number | null = null;
  let high: number | null = null;
  if (start !== null) {
    low = Math.min(start, preview ?? start);
    high = Math.max(start, preview ?? start);
  } else if (preset === null && (from || to)) {
    low = from ? dayNumber(from) : -Infinity;
    high = to ? dayNumber(to) : last;
  }

  const month = (number: number, className = "") => {
    const first = dayNumber(firstOfMonth(number));
    const length = dayNumber(firstOfMonth(number + 1)) - first;
    const name = `${MONTHS[number % 12]} ${Math.floor(number / 12)}`;
    return (
      <div key={number} role="group" aria-label={name} className={`w-full sm:w-56 ${className}`}>
        <p aria-hidden="true" className="flex h-8 items-center justify-center text-xs font-medium">
          {name}
        </p>
        <div className="grid grid-cols-7 text-center text-xs">
          {WEEKDAYS.map((day) => (
            <span key={day} aria-hidden="true" className="flex h-7 items-center justify-center text-muted">
              {day[0]}
            </span>
          ))}
          {Array.from({ length: weekday(firstOfMonth(number)) }, (_, i) => (
            <span key={`blank-${i}`} />
          ))}
          {Array.from({ length }, (_, i) => {
            const day = first + i;
            const end = day === low || day === high;
            const within = low !== null && high !== null && day >= low && day <= high;
            return (
              // The band of a range runs from cell to cell; the button inside is the day itself.
              <span key={day} className={`${within ? "bg-accent/10" : ""} ${day === low ? "rounded-l-md" : ""} ${day === high ? "rounded-r-md" : ""}`}>
                <button
                  type="button"
                  data-day={day}
                  tabIndex={day === cursor ? 0 : -1}
                  disabled={day > last}
                  aria-label={`${formatLocalDate(fromDayNumber(day), true)}${day === last ? ", today" : ""}${marked?.has(fromDayNumber(day)) ? ", has games" : ""}`}
                  aria-pressed={end}
                  aria-current={day === last ? "date" : undefined}
                  onClick={() => choose(day)}
                  onPointerEnter={() => start !== null && setPreview(day)}
                  className={`nums relative flex h-9 w-full items-center justify-center rounded-md transition-colors duration-150 disabled:cursor-not-allowed disabled:text-muted disabled:opacity-40 sm:h-8 ${
                    end ? "bg-accent-ink font-medium text-white" : within ? "" : "enabled:hover:bg-border/50"
                  } ${day === last && !end ? "font-semibold" : ""}`}
                >
                  {i + 1}
                  {marked?.has(fromDayNumber(day)) && <span aria-hidden="true" className={`absolute bottom-1 h-1 w-1 rounded-full ${end ? "bg-white" : "bg-accent"}`} />}
                </button>
              </span>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Dates: ${label}`}
        onClick={() => (open ? close(false) : show())}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs transition-colors duration-150 hover:border-muted"
      >
        <CalendarIcon />
        {label}
      </button>
      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label="Dates"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            close(true);
          }}
          // Tabbing out of the window closes it; focus goes on to wherever it was headed.
          onBlur={(event) => {
            const next = event.relatedTarget as Node | null;
            if (next && !event.currentTarget.contains(next) && next !== button.current) close(false);
          }}
          className="fade-in absolute left-0 right-0 top-full z-20 mt-1 flex flex-col gap-3 rounded-card border border-border bg-surface p-3 shadow-md sm:left-auto sm:w-max sm:flex-row"
        >
          <ul className="grid grid-cols-3 gap-1 sm:flex sm:w-32 sm:flex-col sm:border-r sm:border-border sm:pr-3">
            {presets.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  aria-pressed={option.value === preset}
                  onClick={() => {
                    onPreset(option.value);
                    close(true);
                  }}
                  className={`flex h-8 w-full items-center rounded-lg px-2 text-left text-xs transition-colors duration-150 pointer-coarse:h-9 ${
                    option.value === preset ? "bg-bg font-medium text-text shadow-[0_0_0_1px_var(--border)]" : "text-muted hover:bg-bg hover:text-text"
                  }`}
                >
                  {option.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="relative">
            <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between">
              <button type="button" aria-label="Previous month" onClick={() => turn(-1)} className={`pointer-events-auto ${NAV_BUTTON}`}>
                <Chevron back />
              </button>
              {/* Never switched off with `disabled`, which would drop keyboard focus at the
                  current month: there, a press does nothing. */}
              <button
                type="button"
                aria-label="Next month"
                aria-disabled={anchor >= monthNumber(fromDayNumber(last))}
                onClick={() => anchor < monthNumber(fromDayNumber(last)) && turn(1)}
                className={`pointer-events-auto ${NAV_BUTTON} ${anchor >= monthNumber(fromDayNumber(last)) ? "cursor-not-allowed opacity-40" : ""}`}
              >
                <Chevron />
              </button>
            </div>
            <div className="flex gap-4" onKeyDown={onKeys}>
              {month(anchor - 1, "max-md:hidden")}
              {month(anchor)}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
