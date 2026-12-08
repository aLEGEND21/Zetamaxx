"use client";

// The settings the next game uses. Kept in localStorage so guests have them
// too; the server validates whatever is sent to /api/games/start, and a game
// is ranked exactly when its settings are the standard ones.

import { useSyncExternalStore } from "react";
import { CUSTOM_MODE } from "./features";
import { STANDARD, cloneSettings, parseSettings, type GameSettings } from "./settings";

const KEY = "zetamaxx.settings";
// How the game screen looks, not what the game is: kept apart from the settings, which go to the server.
const CLASSIC_KEY = "zetamaxx.classic";
const CHANGED = "zetamaxx:settings";

let cachedRaw: string | null | undefined;
let cachedSettings: GameSettings = STANDARD;
// The choice, when the browser would not store it: it then lasts until the page is reloaded.
let unstored: GameSettings | null = null;
let unstoredClassic: boolean | null = null;

function parse(raw: string | null): GameSettings {
  if (!raw) return STANDARD;
  try {
    return parseSettings(JSON.parse(raw)) ?? STANDARD;
  } catch {
    return STANDARD; // not JSON
  }
}

/** The stored settings, read straight from this browser (not for use during server rendering). */
export function readSettings(): GameSettings {
  // While custom games are switched off, settings saved earlier in this browser are ignored.
  if (!CUSTOM_MODE) return STANDARD;
  if (unstored) return unstored;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage blocked: use the standard settings.
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSettings = parse(raw);
  }
  return cachedSettings;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

export function useSettings(): GameSettings {
  return useSyncExternalStore(subscribe, readSettings, () => STANDARD);
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
    unstored = null;
  } catch {
    unstored = cloneSettings(settings); // storage blocked: kept for this visit only
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Whether the game screen uses the plain classic layout. */
export function readClassic(): boolean {
  if (!CUSTOM_MODE) return false; // the settings window is the only way to change it
  if (unstoredClassic !== null) return unstoredClassic;
  try {
    return localStorage.getItem(CLASSIC_KEY) === "1";
  } catch {
    return false;
  }
}

export function useClassic(): boolean {
  return useSyncExternalStore(subscribe, readClassic, () => false);
}

export function saveClassic(on: boolean): void {
  try {
    if (on) localStorage.setItem(CLASSIC_KEY, "1");
    else localStorage.removeItem(CLASSIC_KEY);
    unstoredClassic = null;
  } catch {
    unstoredClassic = on; // storage blocked: kept for this visit only
  }
  window.dispatchEvent(new Event(CHANGED));
}
