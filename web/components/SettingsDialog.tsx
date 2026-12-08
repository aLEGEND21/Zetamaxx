"use client";

import { useEffect, useRef, useState } from "react";
import { readClassic, readSettings, saveClassic, saveSettings } from "@/lib/prefs";
import { setSettingsOpen, useSettingsOpen } from "@/lib/settingsDialog";
import {
  DURATIONS,
  OP_LABELS,
  RANGE_MAX,
  RANGE_MIN,
  STANDARD,
  cloneSettings,
  isStandard,
  validateSettings,
  type GameSettings,
  type Range,
} from "@/lib/settings";
import { CrownIcon } from "./BestBadge";
import { Button } from "./Button";
import { useToast } from "./Toasts";

/** What sits under each operation's name: ranges of its own (shared with the operation that
 *  reverses it), or a note naming the operation it reverses. */
const ROWS = [
  { op: "add", sharedWith: "sub" },
  { op: "sub", reverses: "add" },
  { op: "mul", sharedWith: "div" },
  { op: "div", reverses: "mul" },
] as const;

/** A plus or a times sign drawn to one size and weight; the font's own two glyphs differ. */
function SignIcon({ op }: { op: "add" | "mul" }) {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="mx-2.5 shrink-0 text-text sm:mx-3.5">
      <path d={op === "add" ? "M8 3v10M3 8h10" : "M4 4l8 8M12 4l-8 8"} />
    </svg>
  );
}

function rangeIsValid([lo, hi]: Range): boolean {
  return Number.isInteger(lo) && Number.isInteger(hi) && lo >= RANGE_MIN && hi <= RANGE_MAX && lo <= hi;
}

/** One range, written the way the problem reads: "( 2 to 100 )". Only the numbers have boxes. */
function RangeFields({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: Range;
  disabled: boolean;
  onChange: (range: Range) => void;
}) {
  const invalid = !disabled && !rangeIsValid(value);
  const field = (index: 0 | 1, name: string) => (
    <input
      type="number"
      inputMode="numeric"
      min={RANGE_MIN}
      max={RANGE_MAX}
      disabled={disabled}
      aria-label={`${label}, ${name}`}
      aria-invalid={invalid || undefined}
      value={Number.isNaN(value[index]) ? "" : value[index]}
      onFocus={(event) => event.target.select()}
      onChange={(event) => {
        const next: Range = [...value];
        next[index] = event.target.value === "" ? NaN : Number(event.target.value);
        onChange(next);
      }}
      // Small and quiet, a detail under the operation's name; wide enough for four digits.
      // No spinner arrows: they would not fit.
      className={`nums h-7 w-10 rounded-md border bg-surface text-center text-sm text-text transition-colors duration-150 [appearance:textfield] sm:w-12 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
        invalid ? "border-danger" : "border-border hover:border-muted"
      }`}
    />
  );
  return (
    // Close together, so the pair reads as one thing. Only the digits are in the mono face.
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className="-mr-0.5">
        (
      </span>
      {field(0, "from")}
      <span aria-hidden="true" className="text-xs">
        to
      </span>
      {field(1, "to")}
      <span aria-hidden="true" className="-ml-0.5">
        )
      </span>
    </span>
  );
}

/** The window's checkbox: the native one, restyled, with a drawn tick. */
function Checkbox({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <span className="relative flex">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer h-[18px] w-[18px] appearance-none rounded-[5px] border border-border bg-surface transition-colors duration-150 checked:border-accent-ink checked:bg-accent-ink hover:border-muted checked:hover:border-accent-ink"
      />
      <svg
        viewBox="0 0 18 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 text-white opacity-0 peer-checked:opacity-100"
      >
        <path d="M4.75 9.5l2.75 2.75 5.75-6" />
      </svg>
    </span>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

function SettingsForm({ close }: { close: () => void }) {
  const toast = useToast();
  const saveButton = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState(() => cloneSettings(readSettings()));
  // How the game screen looks. Not part of the game's settings, so it never makes a game custom.
  const [classic, setClassic] = useState(readClassic);
  const problem = validateSettings(draft);
  const ranked = isStandard(draft);
  const update = (change: (next: GameSettings) => void) => {
    const next = cloneSettings(draft);
    change(next);
    setDraft(next);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (problem) return;
        saveSettings(draft);
        saveClassic(classic);
        // On the game screen the new game is the confirmation; anywhere else, say so.
        if (window.location.pathname !== "/") toast("Saved for your next game");
        setSettingsOpen(false, true);
      }}
    >
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 id="settings-title" className="text-base font-semibold">
            Game settings
          </h2>
          {/* What these settings make, changing as they are edited. A filled chip with no border,
              so it does not pass for a control; hovering it says why. */}
          <span
            role="status"
            data-testid="settings-status"
            title="Ranked games use the default settings"
            className={`inline-flex h-6 cursor-default items-center gap-1.5 rounded-md px-2 text-xs font-medium ${
              ranked ? "bg-accent/10 text-accent-ink" : "bg-border/50 text-muted"
            }`}
          >
            {ranked && <CrownIcon />}
            {ranked ? "Ranked" : "Custom"}
          </span>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="-mr-2 -mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-border/40 hover:text-text"
        >
          <CloseIcon />
        </button>
      </div>

      {/* One list, top to bottom. Space does the grouping: there are no rules, and only the
          number fields and the duration control have boxes. */}
      <div className="px-5 pt-5">
        <p id="settings-duration" className="mb-2 text-xs text-muted">
          Duration
        </p>
        <div
          role="group"
          aria-labelledby="settings-duration"
          className="inline-flex h-8 divide-x divide-border rounded-lg border border-border"
        >
          {DURATIONS.map((duration) => (
            <button
              key={duration}
              type="button"
              aria-pressed={draft.duration === duration}
              onClick={() => update((next) => (next.duration = duration))}
              className={`nums px-3 text-sm transition-colors duration-150 first:rounded-l-[7px] last:rounded-r-[7px] focus-visible:-outline-offset-2 ${
                draft.duration === duration ? "bg-accent/10 text-accent-ink" : "text-text hover:bg-border/40"
              }`}
            >
              {duration}s
            </button>
          ))}
        </div>

        <p id="settings-operations" className="mb-2.5 mt-6 text-xs text-muted">
          Operations
        </p>
        <ul aria-labelledby="settings-operations" className="space-y-5">
          {ROWS.map((row) => {
            const on = draft.ops[row.op];
            // Ranges lock when neither operation that uses them is on. A mistake in them still
            // blocks saving (the server checks every range), so it stays editable and marked.
            const locked =
              "sharedWith" in row && !on && !draft.ops[row.sharedWith] && rangeIsValid(draft[row.op].a) && rangeIsValid(draft[row.op].b);
            return (
              <li key={row.op}>
                <label className="flex w-fit items-center gap-2.5 text-sm font-medium">
                  <Checkbox checked={on} onChange={(checked) => update((next) => (next.ops[row.op] = checked))} />
                  {OP_LABELS[row.op]}
                </label>
                {/* The line under the name starts where the name does, not at the checkbox. */}
                {"reverses" in row ? (
                  <p className={`mt-1.5 pl-7 text-xs text-muted transition-opacity duration-150 ${on ? "" : "opacity-50"}`}>
                    {OP_LABELS[row.reverses]} problems in reverse
                  </p>
                ) : (
                  <div
                    className={`mt-1.5 flex flex-wrap items-center gap-y-1.5 pl-7 text-sm text-muted transition-opacity duration-150 ${
                      locked ? "opacity-50" : ""
                    }`}
                  >
                    <RangeFields
                      label={`${OP_LABELS[row.op]}, first number`}
                      value={draft[row.op].a}
                      disabled={locked}
                      onChange={(range) => update((next) => (next[row.op].a = range))}
                    />
                    <SignIcon op={row.op} />
                    <RangeFields
                      label={`${OP_LABELS[row.op]}, second number`}
                      value={draft[row.op].b}
                      disabled={locked}
                      onChange={(range) => update((next) => (next[row.op].b = range))}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mb-2.5 mt-5 text-xs text-muted">Display</p>
        <label className="flex w-fit items-center gap-2.5 text-sm font-medium">
          <Checkbox checked={classic} onChange={setClassic} />
          Yadu mode
        </label>
        <p className="mt-1.5 pl-7 text-xs text-muted">Zetamac game screen - you&apos;re welcome Yadu</p>

        {/* A mistake in the form shows on this line, under everything and just above the buttons.
            The line is always there, one line tall even when empty, so nothing moves. */}
        <p role="alert" className="mt-3 min-h-5 text-sm text-danger">
          {problem}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-3 px-5 pb-5 pt-3">
        {/* Only there when there is something to reset. */}
        {!ranked && (
          <button
            type="button"
            onClick={() => {
              setDraft(cloneSettings(STANDARD));
              // This button is about to go, so focus moves on to Save (once it can take it:
              // a mistake in the form had it disabled).
              requestAnimationFrame(() => saveButton.current?.focus());
            }}
            // At the far left, under the list: a separate action from closing the window, and quieter.
            className="mr-auto h-8 rounded-lg text-xs text-accent-ink underline-offset-4 hover:underline"
          >
            Reset to ranked
          </button>
        )}
        {/* Kept together, so on a very narrow screen they move to the next line as a pair. */}
        <span className="flex gap-2">
          <Button size="sm" onClick={close} className="hover:bg-bg">
            Cancel
          </Button>
          <Button ref={saveButton} size="sm" type="submit" variant="primary" disabled={!!problem}>
            Save
          </Button>
        </span>
      </div>
    </form>
  );
}

/** The game settings window: the duration, the operations and the number ranges, with a chip
 *  saying whether those settings make a ranked game or a custom one. Opened from the header (lib/settingsDialog.ts). Guests can use it too. */
export function SettingsDialog() {
  const open = useSettingsOpen();
  const ref = useRef<HTMLDialogElement>(null);
  // A click closes the window only if it both started and ended on the backdrop, so a drag
  // that starts or ends inside the window (selecting text in a field, say) does not.
  const pressedBackdrop = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="settings-title"
      onClose={() => setSettingsOpen(false)}
      onMouseDown={(event) => (pressedBackdrop.current = event.target === event.currentTarget)}
      onClick={(event) => {
        // The backdrop is part of this element, so the target alone does not say where the
        // press was let go: a press outside released inside also reports the dialog.
        const box = event.currentTarget.getBoundingClientRect();
        const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
        if (pressedBackdrop.current && event.target === event.currentTarget && outside) setSettingsOpen(false);
      }}
      // Pinned near the top rather than centred, so it sits in the same place on every screen height.
      // The fade is on the window itself: on something inside it, the slide would overflow the
      // window for a moment and flash a scrollbar.
      className="fade-in mx-auto mb-auto mt-[10vh] max-h-[calc(100dvh-10vh-1rem)] w-[calc(100%-2rem)] max-w-[26rem] overflow-y-auto rounded-card border border-border bg-surface p-0 text-text backdrop:bg-black/30"
    >
      {/* Mounted only while open, so it always starts from what is saved. */}
      {open && <SettingsForm close={() => setSettingsOpen(false)} />}
    </dialog>
  );
}
