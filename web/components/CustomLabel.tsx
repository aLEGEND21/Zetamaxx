"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { settingsSummary, type GameSettings } from "@/lib/settings";

/** The word "Custom" for a custom game, with that game's settings behind it: its length, and
 *  the ranges of the operations it had. They show on hover, on keyboard focus where
 *  `focusable` is set, and on a touch screen with a tap (a tap anywhere else closes them). */
export function CustomLabel({ settings, focusable = false }: { settings: GameSettings; focusable?: boolean }) {
  const { seconds, rows } = settingsSummary(settings);
  const id = useId();
  const trigger = useRef<HTMLSpanElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  // Whether the pointer now on the word is a finger or pen. A mouse has hover.
  const touched = useRef(false);
  // What opened it: a tap, or anything else (a mouse over the word, keyboard focus).
  const [open, setOpen] = useState<false | "hover" | "tap">(false);

  // The tooltip closes itself when a mouse leaves or the focus does. A tap has neither, so a
  // press anywhere else closes it.
  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !popup.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [open]);

  const notePointer = (event: React.PointerEvent) => {
    touched.current = event.pointerType !== "mouse";
  };
  const summary = (
    <>
      <span className="nums block">{seconds} seconds</span>
      {rows.map((row) => (
        <span key={row.signs} className="nums mt-1 flex gap-2">
          <span className="w-7 text-muted">{row.signs}</span>
          <span>
            {row.a} <span className="text-muted">and</span> {row.b}
          </span>
        </span>
      ))}
    </>
  );

  return (
    // A mouse cannot point at the box: leaving the word closes it.
    <Tooltip
      open={open !== false}
      disableHoverablePopup
      onOpenChange={(next, details) => {
        // A finger does not hover: what a tap does is decided in `onClick` below.
        if (details.reason === "trigger-hover" && touched.current) return;
        // Base UI would keep an Escape that closes the box to itself. On the game's page that
        // key starts a new game, and it must still do so on the first press.
        if (details.reason === "escape-key") details.allowPropagation();
        setOpen(next ? "hover" : false);
      }}
    >
      <TooltipTrigger
        render={<span ref={trigger} />}
        // A click is the tap's business (below); a mouse click leaves the tooltip as it is.
        closeOnClick={false}
        // Padded above and below (and drawn back by as much), so a finger has 32px to land on
        // without the line it sits in growing: in a list the row around it is itself a link.
        className="-my-2 inline-block cursor-default rounded-sm py-2"
        tabIndex={focusable ? 0 : undefined}
        // The settings are always there for a screen reader, shown or not.
        aria-describedby={id}
        data-testid="custom-label"
        onPointerEnter={notePointer}
        onPointerDown={notePointer}
        onClick={(event) => {
          if (!touched.current) return;
          // Inside a row that is a link, the tap opens this instead of following the link.
          event.preventDefault();
          setOpen((was) => (was ? false : "tap"));
        }}
      >
        {/* Dotted underline: there is more behind this word. */}
        <span className="underline decoration-dotted underline-offset-2">Custom</span>
        <span id={id} hidden>
          {summary}
        </span>
      </TooltipTrigger>
      {/* Just above the word, over its padding. Opened by a tap, it takes taps too (one on it
          closes it) rather than letting them through to whatever it covers, or up to a link
          around the word. Base UI makes a box that cannot be hovered deaf to the pointer, so
          the tap's box is given its hearing back. */}
      <TooltipContent
        ref={popup}
        role="tooltip"
        sideOffset={-2}
        className={open === "tap" ? "pointer-events-auto" : undefined}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }}
      >
        {summary}
      </TooltipContent>
    </Tooltip>
  );
}
