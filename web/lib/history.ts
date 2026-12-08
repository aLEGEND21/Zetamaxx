// The match history's view: which games, in what order, which page. It lives in the page's
// address ("?type=ranked&dates=30d&page=2"), so a page of the history can be reloaded, linked
// to and come back to from a game's results. Anything unrecognised in the address is ignored.

import { dayNumber, fromDayNumber } from "./dates";
import type { GameSort } from "./types";

export type HistoryType = "all" | "ranked" | "custom";
export type HistoryDates = "all" | "today" | "7d" | "30d" | "90d" | "1y" | "custom";

export type HistoryQuery = {
  type: HistoryType;
  sort: GameSort;
  dates: HistoryDates;
  /** The ends of a custom range ("YYYY-MM-DD", or "" for open); empty unless `dates` is "custom". */
  from: string;
  to: string;
  page: number;
};

export const DEFAULT_HISTORY: HistoryQuery = { type: "all", sort: "newest", dates: "all", from: "", to: "", page: 1 };

const TYPES: readonly HistoryType[] = ["all", "ranked", "custom"];
const SORTS: readonly GameSort[] = ["newest", "oldest", "score_desc", "score_asc"];
/** How many days each preset reaches back, today included. */
const PRESET_DAYS = { today: 1, "7d": 7, "30d": 30, "90d": 90, "1y": 365 } as const;
const MAX_PAGE = 100_000; // the API's own limit
/** Games to a page. Sent with every request, so the list and "21–40 of 105" always agree. */
export const HISTORY_PAGE_SIZE = 20;

export function sortsByScore(sort: GameSort): boolean {
  return sort === "score_desc" || sort === "score_asc";
}

/** A real calendar date written "YYYY-MM-DD" ("2026-02-30" is not one). */
function isDate(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && fromDayNumber(dayNumber(text)) === text;
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export function parseHistory(params: URLSearchParams): HistoryQuery {
  const sort = oneOf(params.get("sort"), SORTS, "newest");
  const dates = oneOf(params.get("dates"), ["all", "custom", ...(Object.keys(PRESET_DAYS) as HistoryDates[])], "all");
  const day = (key: string) => (dates === "custom" && isDate(params.get(key) ?? "") ? params.get(key)! : "");
  const page = Number(params.get("page"));
  return {
    // Scores are only compared between ranked games, so a score order is a ranked list.
    type: sortsByScore(sort) ? "ranked" : oneOf(params.get("type"), TYPES, "all"),
    sort,
    dates,
    from: day("from"),
    to: day("to"),
    page: Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1,
  };
}

/** The address's query string for a view, defaults left out: "" for the plain history. */
export function historySearch(query: HistoryQuery): string {
  const params = new URLSearchParams();
  if (query.type !== "all") params.set("type", query.type);
  if (query.sort !== "newest") params.set("sort", query.sort);
  if (query.dates !== "all") params.set("dates", query.dates);
  if (query.dates === "custom" && query.from) params.set("from", query.from);
  if (query.dates === "custom" && query.to) params.set("to", query.to);
  if (query.page > 1) params.set("page", String(query.page));
  return params.toString();
}

/** The API request for a view of one player's history. */
export function historyApiPath(username: string, query: HistoryQuery): string {
  const params = new URLSearchParams({ user: username, sort: query.sort, page: String(query.page), limit: String(HISTORY_PAGE_SIZE) });
  if (query.type !== "all") params.set("ranked", String(query.type === "ranked"));
  if (query.dates === "custom") {
    if (query.from) params.set("since", query.from);
    if (query.to) params.set("until", query.to);
  } else if (query.dates !== "all") {
    params.set("days", String(PRESET_DAYS[query.dates]));
  }
  return `/games?${params}`;
}

/** Whether anything narrows the list (the order and the page do not). */
export function isFiltered(query: HistoryQuery): boolean {
  return query.type !== "all" || query.dates !== "all";
}
