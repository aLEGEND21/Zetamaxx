"use client";

import { useEffect, useId, useRef, useState } from "react";
import { TOOLTIP_BOX } from "@/components/charts/theme";
import { settingsSummary, type GameSettings } from "@/lib/settings";

/** The word "Custom" for a custom game, with that game's settings behind it: its length, and
 *  the ranges of the operations it had. They show on hover, on keyboard focus where
 *  `focusable` is set, and on a touch screen with a tap (a tap anywhere else closes them). */
export function CustomLabel({ settings, focusable = false }: { settings: GameSettings; focusable?: boolean }) {
  const { seconds, rows } = settingsSummary(settings);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  // Whether the press now turning into a click came from a finger or pen. A mouse has hover.
  const touched = useRef(false);
  // Only a tap sets this.
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideTap = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideTap);
    return () => document.removeEventListener("pointerdown", closeOnOutsideTap);
  }, [open]);

  return (
    <span
      ref={ref}
      // Padded above and below (and drawn back by as much), so a finger has 32px to land on
      // without the line it sits in growing: in a list the row around it is itself a link.
      className="group relative -my-2 inline-block cursor-default rounded-sm py-2"
      tabIndex={focusable ? 0 : undefined}
      aria-describedby={id}
      data-testid="custom-label"
      onPointerDown={(event) => (touched.current = event.pointerType !== "mouse")}
      onClick={(event) => {
        if (!touched.current) return;
        // Inside a row that is a link, the tap opens this instead of following the link.
        event.preventDefault();
        setOpen((was) => !was);
      }}
    >
      {/* Dotted underline: there is more behind this word. */}
      <span className="underline decoration-dotted underline-offset-2">Custom</span>
      {/* Opened by a tap, it takes taps too (one on it closes it) rather than letting them
          through to whatever it covers. */}
      <span
        id={id}
        role="tooltip"
        className={`absolute bottom-full left-1/2 z-10 -mb-0.5 w-max -translate-x-1/2 text-left font-normal text-text ${
          open ? "block" : "pointer-events-none hidden group-hover:block group-focus-visible:block"
        } ${TOOLTIP_BOX}`}
      >
        <span className="nums block">{seconds} seconds</span>
        {rows.map((row) => (
          <span key={row.signs} className="nums mt-1 flex gap-2">
            <span className="w-7 text-muted">{row.signs}</span>
            <span>
              {row.a} <span className="text-muted">and</span> {row.b}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
