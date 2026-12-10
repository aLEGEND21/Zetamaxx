"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatGameTime, viewerLocal } from "@/lib/format";
import type { GameSummary, Page } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { CrownIcon } from "./BestBadge";
import { Button } from "@/components/ui/button";
import { CARD_MIN_FILL, SkeletonRows } from "./Skeleton";
import { TitledCard, ErrorNote } from "@/components/layout";
import { displayName } from "./UserLink";

/** How many games show at first on a narrow screen, and how many more each "Show more" adds. */
const GAMES = 10;
/** The most shown at first on a wide screen, where the card is filled to the bottom of the window. */
const MOST = 20;
/** The fewest shown at first, however short the window. */
const FEWEST = 3;
/** Room kept under the last game: "Show more", the card's edge and the page's bottom padding. */
const BELOW = 96;
/** How much of that the games can have when there is nothing more to show: "Show more" itself and
 *  the last line's own padding, which the list draws back in. */
const BUTTON = 44;

/** One game: a line that opens its results, laid out like a line of a player's match history
 *  with the player on it, and dated the same way ("Today at …", "Yesterday at …", then the
 *  date). The date and time are on the viewer's own clock, like the rest of this page, so
 *  `today` is the viewer's date, not the friend's. */
function GameLine({ game, today, isRecord }: { game: GameSummary; today: string; isRecord: boolean }) {
  return (
    <Link
      href={`/results/${game.id}`}
      data-game
      className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors duration-150 hover:bg-bg"
    >
      <Avatar user={game.user} size={28} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{displayName(game.user)}</span>
        <span className="block text-xs text-muted">{formatGameTime(viewerLocal(game.finished_at), today)}</span>
      </span>
      <span title={isRecord ? "Personal record" : undefined} className={cn("nums flex items-center gap-1 text-lg font-medium", isRecord && "text-accent-ink")}>
        {isRecord && <CrownIcon />}
        {game.score}
        {isRecord && <span className="sr-only"> (personal record)</span>}
      </span>
    </Link>
  );
}

/** The card of friends' ranked games: every game by every friend, newest first, one to a line,
 *  like a player's match history. `records` is each friend's record by username, to mark the
 *  games that match it; `now` is the page's one reading of the clock, which decides what
 *  "today" is for every line.
 *
 *  On a wide screen the card ends exactly where the window does and holds as many games as fit.
 *  "Show more" then lets it grow down the page; its height never changes the cards beside it. */
export function FriendFeed({ records, now, title, className }: { records: Record<string, number | null>; now: number; title: ReactNode; className?: string }) {
  return (
    <TitledCard title={title} className={cn("flex flex-col md:self-start", CARD_MIN_FILL, className)}>
      <FeedList records={records} today={viewerLocal(new Date(now).toISOString()).slice(0, 10)} />
    </TitledCard>
  );
}

function FeedList({ records, today }: { records: Record<string, number | null>; today: string }) {
  const [extra, setExtra] = useState(0);
  const query = useInfiniteQuery({
    queryKey: ["games", "/friends/feed"],
    queryFn: ({ pageParam }) =>
      api<Page<GameSummary>>(pageParam ? `/friends/feed?cursor=${encodeURIComponent(pageParam)}` : "/friends/feed"),
    initialPageParam: "",
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });
  // Until "Show more" is pressed the list stops where the window does: `fit` is how many of the
  // first games end above the bottom of the screen (null: all twenty, or not measured yet). Each press
  // then adds ten more (`extra`), and the list grows past the screen like any other.
  const [fit, setFit] = useState<number | null>(null);
  const limit = (fit ?? MOST) + extra;
  const list = useRef<HTMLDivElement>(null);
  // Counts the window's resizes: each one measures again.
  const [resizes, setResizes] = useState(0);

  const games = query.data?.pages.flatMap((page) => page.items) ?? [];
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;
  const short = games.length < limit;
  useEffect(() => {
    if (short && hasNextPage && !isFetchingNextPage && !isFetchNextPageError) fetchNextPage();
  }, [short, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

  const listed = games.length > 0;
  const expanded = extra > 0;
  const everything = !hasNextPage && games.length <= MOST;
  useLayoutEffect(() => {
    const element = list.current;
    if (!element || expanded) return;
    const measure = () => {
      // On a narrow screen the feed sits under the other cards, far below the first screen:
      // there is nothing to fit it to.
      if (!window.matchMedia("(min-width: 768px)").matches) return setFit(GAMES);
      const floor = window.innerHeight - window.scrollY - BELOW;
      const lines = [...element.querySelectorAll("[data-game]")];
      const above = (limit: number) => lines.filter((line) => line.getBoundingClientRect().bottom <= limit).length;
      // These are all the games there are, and they fit once "Show more" is not there to make
      // room for: show them, not a button that would only uncover the last one or two.
      if (everything && above(floor + BUTTON) === lines.length) return;
      const fitting = above(floor);
      if (fitting < lines.length) setFit(Math.max(FEWEST, fitting));
    };
    measure();
    // A resized window (in either direction) starts over from all twenty, and this runs again
    // to measure them.
    const startOver = () => {
      setFit(null);
      setResizes((count) => count + 1);
    };
    window.addEventListener("resize", startOver);
    return () => window.removeEventListener("resize", startOver);
  }, [listed, expanded, everything, resizes]);

  // Fills the card, which is as tall as the window allows (see FriendFeed below). Growing from
  // nothing, not from its own height: the card's height is only a minimum, and twenty-four
  // placeholder rows would otherwise stretch it.
  if (query.isPending) return <SkeletonRows className="md:grow md:basis-0" />;
  if (query.isError && !query.data) return <ErrorNote>{errorMessage(query.error)}</ErrorNote>;
  if (games.length === 0) {
    return (
      // In the middle of the card, however tall the leaderboard beside it has made it.
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center text-sm text-muted">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="7.5" cy="6.5" r="2.75" />
          <path d="M2.5 16.5c0-2.6 2.2-4.5 5-4.5s5 1.9 5 4.5M13 4.1a2.75 2.75 0 0 1 0 4.8M14.8 12.3c1.6.6 2.7 2.1 2.7 4.2" />
        </svg>
        <p>Your friends&apos; ranked games will show up here.</p>
      </div>
    );
  }

  return (
    <div ref={list} className="flex flex-1 flex-col">
      {/* Drawn in by the first and last lines' own padding, like the leaderboard beside it. */}
      <ul className="-my-2">
        {games.slice(0, limit).map((game) => {
          const record = records[game.user.username] ?? null;
          return (
            <li key={game.id} className="appear">
              <GameLine game={game} today={today} isRecord={record != null && game.score >= record} />
            </li>
          );
        })}
      </ul>
      {isFetchNextPageError ? (
        // The games already shown stay; the rest can be asked for again.
        <div className="mt-auto flex flex-col items-center gap-1 pt-5">
          <p role="alert" className="text-center text-sm text-danger">
            {errorMessage(query.error)}
          </p>
          <Button variant="ghost" size="sm" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            {isFetchingNextPage ? "Loading…" : "Try again"}
          </Button>
        </div>
      ) : (
        (games.length > limit || hasNextPage) && (
          // At the foot of the card, the card's own padding under it; any spare room is above it.
          <div className="mt-auto flex justify-center pt-3">
            <Button variant="ghost" size="sm" onClick={() => setExtra(extra + GAMES)} disabled={short && isFetchingNextPage}>
              {short && isFetchingNextPage ? "Loading…" : "Show more"}
            </Button>
          </div>
        )
      )}
    </div>
  );
}
