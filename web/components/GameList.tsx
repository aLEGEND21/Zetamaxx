"use client";

import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, type MouseEvent, type ReactNode } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatLocalDateTime } from "@/lib/format";
import type { GameSummary, Page } from "@/lib/types";
import { Avatar } from "./Avatar";
import { Button } from "./Button";
import { CustomLabel } from "./CustomLabel";
import { ROWS_FILL, Skeleton, SkeletonRows } from "./Skeleton";
import { EmptyState, ErrorNote } from "./ui";
import { displayName } from "./UserLink";

type Props = {
  /** API path including any filters and sort order, e.g. "/games?user=ada&ranked=true&sort=oldest". */
  path: string;
  /** Feeds show who played; a single player's history does not. */
  showUser?: boolean;
  empty: ReactNode;
  /** While loading, fill the window's height with placeholder rows (for a list that is the page). */
  tall?: boolean;
};

/** A paginated list of games, in the order the API returns them (newest first unless the path
 *  asks otherwise). Each row opens that game's results. */
export function GameList({ path, showUser = false, empty, tall = false }: Props) {
  const query = useInfiniteQuery({
    queryKey: ["games", path],
    queryFn: ({ pageParam }) =>
      api<Page<GameSummary>>(pageParam ? `${path}${path.includes("?") ? "&" : "?"}cursor=${encodeURIComponent(pageParam)}` : path),
    initialPageParam: "",
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    // When the path changes (a new sort order), the old rows stay up until the new ones arrive.
    placeholderData: keepPreviousData,
  });
  const list = useRef<HTMLUListElement>(null);

  if (query.isPending && tall) return <SkeletonRows className={ROWS_FILL} />;
  if (query.isPending) {
    return (
      <div className="space-y-2" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    );
  }
  if (query.isError) return <ErrorNote>{errorMessage(query.error)}</ErrorNote>;

  const games = query.data.pages.flatMap((page) => page.items);
  if (games.length === 0) return <EmptyState>{empty}</EmptyState>;

  // Read from the pages on screen, not `hasNextPage`: that is false while a new order loads and
  // the old rows stand in, and the button would blink out and take the card's height with it.
  const more = query.data.pages.at(-1)?.next_cursor != null;
  const busy = query.isFetchingNextPage || query.isPlaceholderData;
  const loadMore = async (event: MouseEvent<HTMLButtonElement>) => {
    if (busy) return;
    const button = event.currentTarget;
    const shown = games.length;
    await query.fetchNextPage();
    // If the keyboard was on the button, it goes to the first of the new games: the natural
    // next stop, and still somewhere when the last page takes the button away.
    if (document.activeElement === button || document.activeElement === document.body) {
      requestAnimationFrame(() => list.current?.querySelectorAll("a")[shown]?.focus({ preventScroll: true }));
    }
  };

  return (
    // The rows carry their own space above and below, so the card's bottom padding is drawn in
    // a little: the last line then sits as far from the card's edge as from its sides.
    <div className="-mb-2">
      <ul ref={list} className={`divide-y divide-border transition-opacity duration-150 ${query.isPlaceholderData ? "opacity-60" : ""}`}>
        {games.map((game) => (
          <li key={game.id}>
            <Link
              href={`/results/${game.id}`}
              className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors duration-150 hover:bg-bg"
            >
              {showUser && <Avatar user={game.user} size={28} />}
              <span className="min-w-0 flex-1">
                {showUser && <span className="block truncate text-sm font-medium">{displayName(game.user)}</span>}
                {/* Not clipped like the name above: the label's tooltip opens outside this line. */}
                <span className="block text-xs text-muted">
                  {formatLocalDateTime(game.local_finished_at)}
                  {!game.is_ranked && (
                    <>
                      {" · "}
                      <CustomLabel settings={game.settings} />
                    </>
                  )}
                </span>
              </span>
              <span className="nums text-lg font-medium">{game.score}</span>
            </Link>
          </li>
        ))}
      </ul>
      {more && (
        <div className="mt-1 flex justify-center">
          {/* Never switched off with `disabled`, which would throw keyboard focus off the button:
              while it is busy (or the list is changing order) a press does nothing. */}
          <Button variant="ghost" size="sm" aria-disabled={busy} className={busy ? "cursor-not-allowed opacity-50" : ""} onClick={loadMore}>
            {query.isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}
