"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { BestBadge } from "@/components/BestBadge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Results } from "@/components/Results";
import { ResultSkeleton } from "@/components/Skeleton";
import { PageShell } from "@/components/layout";
import { displayName } from "@/components/UserLink";
import { ApiError, api, errorMessage } from "@/lib/api";
import { formatLocalDateTime } from "@/lib/format";
import type { GameDetail, Stats } from "@/lib/types";

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <PageShell>
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-muted">{children}</p>
        <Link href="/" className={cn(buttonVariants({ variant: "primary" }), "mt-6")}>
          Play
        </Link>
      </div>
    </PageShell>
  );
}

/** One finished game: the same results panel the game screen shows, at a shareable address. */
export function ResultView() {
  const { gameId } = useParams<{ gameId: string }>();
  const game = useQuery({ queryKey: ["game", gameId], queryFn: () => api<GameDetail>(`/games/${gameId}`) });
  const username = game.data?.user.username;
  // The PB is public, so it can mark this game even for viewers who are not the player.
  const stats = useQuery({
    queryKey: ["stats", username],
    queryFn: () => api<Stats>(`/users/${username}/stats`),
    enabled: !!username && !!game.data?.is_ranked,
  });

  // "Play again" takes focus once the results are on screen, so Enter starts the next game.
  const playAgain = useRef<HTMLAnchorElement>(null);
  // A ranked game also waits for the player's stats, so the PR badge is there from the first paint
  // instead of pushing the name down when it arrives.
  const loaded = game.isSuccess && !stats.isLoading;
  useEffect(() => {
    if (loaded) playAgain.current?.focus();
  }, [loaded]);

  if (game.isPending || stats.isLoading) return <ResultSkeleton />;
  if (game.isError) {
    const status = game.error instanceof ApiError ? game.error.status : 0;
    if (status === 404) return <Message title="Game not found">This game doesn&apos;t exist, or was never saved</Message>;
    return <Message title="Couldn't load this game">{errorMessage(game.error)}</Message>;
  }

  const data = game.data;
  const isPb = data.is_ranked && stats.data?.pb != null && data.score >= stats.data.pb;
  return (
    <PageShell>
      {/* The page's heading, for screen readers: the score below is the visible title. */}
      <h1 className="sr-only">
        {displayName(data.user)}: {data.score} in a {data.is_ranked ? "ranked" : "custom"} game
      </h1>
      <Results
        score={data.score}
        problems={data.problems}
        settings={data.settings}
        status={
          // The badge sits beside the name, not above it: the line is then the same height with
          // or without it, and nothing under it moves when a record's page loads.
          <span className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
            {isPb && <BestBadge>PR</BestBadge>}
            <span>
              <Link href={`/u/${data.user.username}`} className="text-text underline-offset-2 hover:underline">
                {displayName(data.user)}
              </Link>
              {" · "}
              {formatLocalDateTime(data.local_finished_at)}
            </span>
          </span>
        }
        actions={
          <Link href="/" ref={playAgain} className={buttonVariants({ variant: "primary" })} data-testid="play-again">
            Play again
          </Link>
        }
      />
    </PageShell>
  );
}
