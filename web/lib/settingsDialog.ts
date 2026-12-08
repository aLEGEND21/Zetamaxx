"use client";

// Whether the game settings window is open. The header opens it; the game screen
// watches it, because a game cannot go on behind it.

import { useSyncExternalStore } from "react";

let open = false;
let saved = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Opens or closes the window. `withSave` marks a close that came from the Save button. */
export function setSettingsOpen(next: boolean, withSave = false): void {
  if (open === next) return;
  open = next;
  saved = !next && withSave;
  listeners.forEach((listener) => listener());
}

/** Whether the window was last closed with Save, rather than cancelled. */
export function settingsWereSaved(): boolean {
  return saved;
}

export function useSettingsOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => open,
    () => false,
  );
}
