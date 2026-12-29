import { useSyncExternalStore } from "react";

const STEP = 10_000;

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, STEP);
  return () => clearInterval(timer);
}

const read = () => Math.floor(Date.now() / STEP) * STEP;

/** The time now in ms, to the last ten seconds, kept current while the page is open. Not a
 *  `useState` read once: Next keeps a page that was left mounted, so on coming back that reading
 *  would be older than the latest game, which would then say "just now" however long ago it was. */
export function useNow(): number {
  return useSyncExternalStore(subscribe, read, read);
}
