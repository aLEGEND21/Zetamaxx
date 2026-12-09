"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, type MouseEvent, type ReactNode } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatLocalDateTime } from "@/lib/format";
import type { GameSummary, Page } from "@/lib/types";
import { Avatar } from "./Avatar";
import { Button } from "@/components/ui/button";
import { CustomLabel } from "./CustomLabel";
import { Skeleton } from "./Skeleton";
import { EmptyState, ErrorNote } from "@/components/layout";
import { displayName } from "./UserLink";

type Props = {
  /** API path of a feed, e.g. "/groups/abc/feed". */
  path: string;
  /** Feeds show who played; a single player's history does not. */
  showUser?: boolean;
  empty: ReactNode;
};

/** A feed of games, newest first, that grows with "Load more". Each row opens that game's
 *  results. (A player's own match history is `GameHistory`, which has numbered pages.) */
export function GameList({ path, showUser = false, empty }: Props) {
  const query = useInfiniteQuery({
    queryKey: ["games", path],
    queryFn: ({ pageParam }) =>
      api<Page<GameSummary>>(pageParam ? `${path}${path.includes("?") ? "&" : "?"}cursor=${encodeURIComponent(pageParam)}` : path),
    initialPageParam: "",
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });
  const list = useRef<HTMLUListElement>(null);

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

  const busy = query.isFetchingNextPage;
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
      <ul ref={list} className="divide-y divide-border">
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
      {query.hasNextPage && (
        <div className="mt-1 flex justify-center">
          {/* Never switched off with `disabled`, which would throw keyboard focus off the button:
              while it is busy a press does nothing. */}
          <Button variant="ghost" size="sm" aria-disabled={busy} className={busy ? "cursor-not-allowed opacity-50" : ""} onClick={loadMore}>
            {query.isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}
