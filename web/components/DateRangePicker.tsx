"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type KeyboardEvent, type RefObject } from "react";
import type { CustomComponents, DayButton, Labels } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Toggle } from "@/components/ui/toggle";
import { dayNumber, firstOfMonth, fromCalendarDate, fromDayNumber, monthNumber, toCalendarDate, weekday } from "@/lib/dates";
import { formatLocalDate, viewerLocal } from "@/lib/format";
import { cn } from "@/lib/utils";

/** From this width the calendar shows two months side by side (Tailwind's `md`). */
const TWO_MONTHS = "(min-width: 768px)";

function useTwoMonths(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const media = window.matchMedia(TWO_MONTHS);
      media.addEventListener("change", changed);
      return () => media.removeEventListener("change", changed);
    },
    () => window.matchMedia(TWO_MONTHS).matches,
    () => false,
  );
}

function CalendarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-muted">
      <rect x="1.75" y="2.75" width="10.5" height="9.5" rx="1.75" />
      <path d="M1.75 5.75h10.5M4.5 1.5v2.25M9.5 1.5v2.25" />
    </svg>
  );
}

/** A day of the calendar, with a dot under it when it is one of the `marked` days. */
function PickerDay({ children, modifiers, ...props }: ComponentProps<typeof DayButton>) {
  const end = modifiers.range_start || modifiers.range_end;
  return (
    <CalendarDayButton modifiers={modifiers} {...props}>
      {children}
      {modifiers.marked && <span aria-hidden="true" className={cn("absolute bottom-1 h-1 w-1 rounded-full", end ? "bg-white" : "bg-accent")} />}
    </CalendarDayButton>
  );
}

// Both are made once, outside the component: the calendar is rebuilt when either changes.
const PARTS: Partial<CustomComponents> = { DayButton: PickerDay };
const LABELS: Partial<Labels> = {
  labelPrevious: () => "Previous month",
  labelNext: () => "Next month",
  labelDayButton: (date, modifiers) => `${formatLocalDate(fromCalendarDate(date), true)}${modifiers.today ? ", today" : ""}${modifiers.marked ? ", has games" : ""}`,
};

/** A range with no first day reaches back to here. */
const LONG_AGO = "1900-01-01";

/** The same day of the month, `by` months away (the month's last day if it is shorter). */
function monthsAway(day: number, by: number): number {
  const date = fromDayNumber(day);
  const first = dayNumber(firstOfMonth(monthNumber(date) + by));
  const length = dayNumber(firstOfMonth(monthNumber(date) + by + 1)) - first;
  return first + Math.min(Number(date.slice(8, 10)), length) - 1;
}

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
  /** What the window hangs from: it is as wide as this on a phone, and ends at its right edge
   *  otherwise. Without one, the button itself. */
  anchor?: RefObject<HTMLElement | null>;
  onPreset: (preset: P) => void;
  onRange: (from: string, to: string) => void;
};

/** One button for a range of dates. It opens a small window (a popover) with the presets down
 *  one side and a calendar beside them (two months on a wide screen, one on a narrow one; on a
 *  phone the presets sit above it). A preset applies at once. On the calendar the first day
 *  chosen starts a range and the second ends it, in either order, and that applies it; there is
 *  nothing else to confirm.
 *
 *  The window floats over the page, so it is one of the few things with a shadow (the app
 *  otherwise draws borders): without one it reads as part of the list it covers.
 *
 *  Keys: arrows move by a day or a week, Home and End to the ends of the week, Page Up and Page
 *  Down by a month, Enter or Space choose, Escape closes.
 *
 *  The calendar (react-day-picker) works in Date objects on the browser's clock, but the days
 *  here are plain "YYYY-MM-DD" dates of the player's, handled as day numbers: they cross over
 *  through `toCalendarDate` and `fromCalendarDate` (lib/dates.ts) and nowhere else, so no
 *  timezone can move one. "Today", and so the last day that can be chosen, is the `today` given,
 *  never the browser's. */
export function DateRangePicker<P extends string>({ label, presets, preset, from, to, today, marked, anchor, onPreset, onRange }: Props<P>) {
  const [open, setOpen] = useState(false);
  /** The last month shown (the only one on a narrow screen), as a month number. */
  const [lastShown, setLastShown] = useState(0);
  /** The first day of a range being chosen, until the second is. */
  const [start, setStart] = useState<number | null>(null);
  /** Where that range would end: the day under the pointer or the arrow keys. */
  const [preview, setPreview] = useState<number | null>(null);
  const [last, setLast] = useState(0); // the last day that can be chosen, fixed when the window opens
  const panel = useRef<HTMLDivElement>(null);
  /** The day the keyboard starts on when the window opens with no preset in force. */
  const openedOn = useRef(0);
  /** A day the keyboard is to be sent to once its month is on screen. */
  const focusDay = useRef<number | null>(null);
  const months = useTwoMonths() ? 2 : 1;

  const dayButton = (day: number) => panel.current?.querySelector<HTMLElement>(`td[data-day="${fromDayNumber(day)}"] button`) ?? null;

  const change = (next: boolean) => {
    if (next) {
      const limit = dayNumber(today ?? viewerLocal(new Date().toISOString()).slice(0, 10));
      const on = Math.min(preset === null && to ? dayNumber(to) : limit, limit);
      setLast(limit);
      setLastShown(monthNumber(fromDayNumber(on)));
      openedOn.current = on;
    }
    focusDay.current = null;
    setStart(null);
    setPreview(null);
    setOpen(next);
  };

  // After a key that turned the months: focus follows, once the day's month is on screen.
  useEffect(() => {
    if (!open || focusDay.current === null) return;
    const button = panel.current?.querySelector<HTMLElement>(`td[data-day="${fromDayNumber(focusDay.current)}"] button`);
    focusDay.current = null;
    button?.focus({ preventScroll: true });
  }, [open, lastShown]);

  const lastMonth = monthNumber(fromDayNumber(last));

  /** The calendar asks to start at `month` (an arrow button, or a key that left the months on
   *  screen). Going forward, the months move on by as little as shows it. */
  const turn = (month: Date) => {
    const asked = monthNumber(fromCalendarDate(month));
    const first = lastShown - (months - 1);
    setLastShown(Math.min(asked > first ? Math.max(lastShown + 1, asked) : asked + months - 1, lastMonth));
  };

  const choose = (day: number) => {
    if (start === null) {
      setStart(day);
      setPreview(day);
      return;
    }
    onRange(fromDayNumber(Math.min(start, day)), fromDayNumber(Math.max(start, day)));
    change(false);
  };

  // The calendar leaves the keyboard where it is when a key points past the last day that can
  // be chosen. Here such a key goes to that last day instead.
  const onKeys = (date: Date, event: KeyboardEvent) => {
    if (event.shiftKey) return;
    const day = dayNumber(fromCalendarDate(date));
    const steps: Record<string, number> = {
      ArrowRight: day + 1,
      ArrowDown: day + 7,
      End: day + 6 - weekday(fromDayNumber(day)),
      PageDown: monthsAway(day, 1),
    };
    if (!(event.key in steps) || steps[event.key] <= last || day >= last) return;
    if (lastMonth > lastShown) {
      focusDay.current = last;
      setLastShown(lastMonth);
    } else {
      dayButton(last)?.focus({ preventScroll: true });
    }
  };

  // What is marked: the range being chosen, or else the chosen one (a preset marks nothing).
  let low: string | null = null;
  let high: string | null = null;
  if (start !== null) {
    low = fromDayNumber(Math.min(start, preview ?? start));
    high = fromDayNumber(Math.max(start, preview ?? start));
  } else if (preset === null && (from || to)) {
    low = from || LONG_AGO;
    high = to || fromDayNumber(last);
  }

  const lastDate = toCalendarDate(fromDayNumber(last));

  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger aria-label={`Dates: ${label}`} render={<Button size="sm" className="gap-1.5 px-2.5 text-xs font-normal" />}>
        <CalendarIcon />
        {label}
      </PopoverTrigger>
      <PopoverContent
        ref={panel}
        aria-label="Dates"
        anchor={anchor}
        align="end"
        // Opened: the keyboard goes to the preset in force, or to the calendar's day.
        initialFocus={() => {
          const pressed = panel.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
          return pressed ?? dayButton(openedOn.current) ?? panel.current?.querySelector<HTMLElement>('[data-slot="calendar"] button[tabindex="0"]') ?? true;
        }}
        // Escape closes the window and goes no further: nothing else on the page hears it.
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.stopPropagation();
          change(false);
        }}
        className="flex w-(--anchor-width) flex-col gap-3 sm:w-max sm:flex-row"
      >
        <ul className="grid grid-cols-3 gap-1 sm:flex sm:w-32 sm:flex-col sm:border-r sm:border-border sm:pr-3">
          {presets.map((option) => (
            <li key={option.value}>
              <Toggle
                pressed={option.value === preset}
                // A press on the one in force applies it again, and closes the window like any other.
                onPressedChange={() => {
                  onPreset(option.value);
                  change(false);
                }}
                // A block of its own in its cell: set in a line of text, a name that wraps on a
                // phone would sit a pixel lower than its neighbours.
                className="flex w-full justify-start text-left"
              >
                {option.label}
              </Toggle>
            </li>
          ))}
        </ul>
        <Calendar
          mode="range"
          selected={low !== null && high !== null ? { from: toCalendarDate(low), to: toCalendarDate(high) } : undefined}
          // The calendar's own idea of the new range is not used: the first press starts one and
          // the second ends it, whatever was chosen before.
          onSelect={(_range, day) => choose(dayNumber(fromCalendarDate(day)))}
          numberOfMonths={months}
          month={toCalendarDate(firstOfMonth(lastShown - (months - 1)))}
          onMonthChange={turn}
          today={lastDate}
          endMonth={lastDate}
          disabled={{ after: lastDate }}
          modifiers={{ marked: (date: Date) => marked?.has(fromCalendarDate(date)) ?? false }}
          components={PARTS}
          labels={LABELS}
          onDayMouseEnter={(date, modifiers) => {
            if (start !== null && !modifiers.disabled) setPreview(dayNumber(fromCalendarDate(date)));
          }}
          onDayFocus={(date) => {
            if (start !== null) setPreview(dayNumber(fromCalendarDate(date)));
          }}
          onDayKeyDown={(date, _modifiers, event) => onKeys(date, event)}
        />
      </PopoverContent>
    </Popover>
  );
}
