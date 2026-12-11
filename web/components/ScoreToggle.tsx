"use client";

import { useState } from "react";
import { saveHideScore, useHideScore } from "@/lib/prefs";
import { cn } from "@/lib/utils";

/** An eye, struck through when the score is hidden. The stroke under the line is the page's
 *  colour, so the line reads as cutting the eye. */
function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" />
      {off && (
        <>
          <path d="M3 13 13 3" stroke="var(--bg)" strokeWidth="4" />
          <path d="M3 13 13 3" />
        </>
      )}
    </svg>
  );
}

const FACE = "col-start-1 row-start-1 backface-hidden";

/** The score in the game's top bar, and the switch that hides it: a press keeps the score out
 *  of sight while a game is being played (the choice is remembered, `zetamaxx.hideScore`), and
 *  another brings it back. Under a pointer the words turn over to say what a press would do.
 *  After a game the score is always shown: it is on the results anyway.
 *
 *  `playing` is whether a game is on; `onToggled` runs after a press, for the game to take
 *  typing focus back. */
export function ScoreToggle({ score, playing, onToggled, ref }: { score: number; playing: boolean; onToggled: () => void; ref?: React.Ref<HTMLButtonElement> }) {
  const hidden = useHideScore();
  // Just pressed, with the pointer still on it: the words stay on the score's side, so the press
  // is seen to have done something. Turning over again waits for the pointer to leave and return.
  const [pressed, setPressed] = useState(false);
  return (
    <button
      ref={ref}
      type="button"
      aria-label={hidden ? "Show score" : "Hide score"}
      // The answer field keeps focus through a click, so typing (and a phone's keyboard) carries on.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        saveHideScore(!hidden);
        setPressed(true);
        onToggled();
      }}
      onPointerLeave={() => setPressed(false)}
      className="group -mx-1 -my-1 flex cursor-pointer items-center gap-1.5 rounded px-1 py-1 transition-colors duration-150 hover:text-text"
    >
      <EyeIcon off={hidden} />
      <span className="perspective-[12rem]">
        {/* Both sides share one cell, so it is as wide as the wider of them and nothing beside
            it moves as it turns. */}
        <span
          className={cn(
            "grid justify-items-start transition-transform duration-150 transform-3d motion-reduce:transition-none",
            !pressed && "group-hover:rotate-x-180 group-focus-visible:rotate-x-180",
          )}
        >
          <span className={FACE} aria-live="polite" data-testid="score">
            {hidden && playing ? "Hidden" : `Score ${score}`}
          </span>
          <span className={cn(FACE, "rotate-x-180")} aria-hidden="true">
            {hidden ? "Show" : "Hide"}
          </span>
        </span>
      </span>
    </button>
  );
}
