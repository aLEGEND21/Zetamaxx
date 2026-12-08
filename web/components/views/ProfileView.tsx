"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Heatmap } from "@/components/charts/Heatmap";
import { PROGRESS_RANGES, ProgressLegend } from "@/components/charts/ProgressChart";
import { FriendButton } from "@/components/FriendButton";
import { GameList } from "@/components/GameList";
import { ProfileSkeleton, Skeleton } from "@/components/Skeleton";
import { TimezoneSelect } from "@/components/TimezoneSelect";
import { Card, EmptyState, ErrorNote, PageShell, Segmented } from "@/components/ui";
import { displayName } from "@/components/UserLink";
import { ApiError, api, errorMessage } from "@/lib/api";
import { formatLocalDateTime, formatScore, signed } from "@/lib/format";
import { SOCIAL } from "@/lib/features";
import { useMe } from "@/lib/hooks";
import type { Activity, GameSort, ProgressRange, Series, Stats } from "@/lib/types";

// Chart code loads after the page shell, so the profile header appears immediately.
const ProgressChart = dynamic(() => import("@/components/charts/ProgressChart").then((m) => m.ProgressChart), {
  ssr: false,
  loading: () => <div className="h-64" />,
});

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4 sm:p-5">
      <p className="text-xs text-muted">{label}</p>
      <p className="nums mt-1 text-2xl font-medium">{value}</p>
      {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
    </div>
  );
}

/** Progress is for ranked games; activity counts custom games as well. */
function Charts({ username }: { username: string }) {
  const [range, setRange] = useState<ProgressRange>("games");
  const series = useQuery({
    queryKey: ["series", username, range],
    queryFn: () => api<Series>(`/users/${username}/series?range=${range}`),
    placeholderData: keepPreviousData,
  });
  const activity = useQuery({
    queryKey: ["activity", username],
    queryFn: () => api<Activity>(`/users/${username}/activity`),
  });

  return (
    <>
      <Card
        title="Ranked progress"
        aside={
          <div className="flex flex-wrap items-center gap-3">
            <ProgressLegend perGame={range === "games"} />
            <Segmented label="Range" value={range} options={PROGRESS_RANGES} onChange={setRange} />
          </div>
        }
      >
        {series.isPending ? (
          <Skeleton className="h-64" />
        ) : series.isError ? (
          <ErrorNote>{errorMessage(series.error)}</ErrorNote>
        ) : series.data.points.length === 0 ? (
          <EmptyState>{range === "games" ? "No ranked games yet" : "No ranked games in this period"}</EmptyState>
        ) : (
          <div className={series.isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <ProgressChart series={series.data} />
          </div>
        )}
      </Card>

      <Card title="Activity">
        {activity.isPending ? (
          <Skeleton className="h-39" />
        ) : activity.isError ? (
          <ErrorNote>{errorMessage(activity.error)}</ErrorNote>
        ) : (
          <Heatmap activity={activity.data} />
        )}
      </Card>
    </>
  );
}

const SORT_OPTIONS: readonly { value: GameSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "score_desc", label: "Highest ranked score" },
  { value: "score_asc", label: "Lowest ranked score" },
];

/** Every game, ranked and custom, by date. Sorting by score leaves the custom games out: their
 *  scores depend on their settings, so they do not compare. */
function RecentGames({ username }: { username: string }) {
  const [sort, setSort] = useState<GameSort>("newest");
  const byScore = sort === "score_desc" || sort === "score_asc";
  return (
    <Card
      title="Recent games"
      aside={
        <select
          aria-label="Sort games"
          value={sort}
          onChange={(event) => setSort(event.target.value as GameSort)}
          className="h-8 rounded-lg border border-border bg-surface px-2 text-xs"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      }
    >
      <GameList path={`/games?user=${username}&sort=${sort}${byScore ? "&ranked=true" : ""}`} empty={byScore ? "No ranked games yet" : "No games yet"} />
    </Card>
  );
}

export function ProfileView() {
  const { username } = useParams<{ username: string }>();
  const { me, isSignedIn } = useMe();
  const overview = useQuery({ queryKey: ["stats", username], queryFn: () => api<Stats>(`/users/${username}/stats`) });

  if (overview.isPending) return <ProfileSkeleton />;
  if (overview.isError) {
    const missing = overview.error instanceof ApiError && overview.error.status === 404;
    return (
      <PageShell>
        <div className="mx-auto max-w-md py-16 text-center">
          <h1 className="text-xl font-semibold">{missing ? "No such player" : "Couldn't load this profile"}</h1>
          <p className="mt-2 text-sm text-muted">{missing ? `Nobody here is called “${username}”` : errorMessage(overview.error)}</p>
        </div>
      </PageShell>
    );
  }

  const stats = overview.data;
  const user = stats.user;
  const header = (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        <Avatar user={user} size={64} />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{displayName(user)}</h1>
          <p className="truncate text-sm text-muted">
            @{user.username}
            {stats.last_played && ` · last played ${formatLocalDateTime(stats.last_played)}`}
          </p>
        </div>
      </div>
      {SOCIAL && !stats.is_self && isSignedIn && me && <FriendButton username={user.username} />}
      {stats.is_self && me && <TimezoneSelect me={me} />}
    </div>
  );

  return (
    <PageShell>
      {header}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Tile label="Personal record" value={formatScore(stats.pb)} note={`${stats.games} ranked ${stats.games === 1 ? "game" : "games"}`} />
          <Tile label="Recent average" value={formatScore(stats.recent_avg, 1)} note="last 10 ranked games" />
          <Tile
            label="Streak"
            value={`${stats.streak}`}
            note={stats.streak === 1 ? "day in a row" : "days in a row"}
          />
          <Tile
            label="Improvement"
            value={stats.improvement == null ? "–" : signed(stats.improvement)}
            note="recent average vs 30 days ago"
          />
        </div>

        {stats.total_games === 0 ? (
          <Card>
            <EmptyState>
              {stats.is_self ? (
                <>
                  No games yet.{" "}
                  <Link href="/" className="text-accent-ink underline-offset-2 hover:underline">
                    Play your first one
                  </Link>
                  .
                </>
              ) : (
                "No games yet"
              )}
            </EmptyState>
          </Card>
        ) : (
          <>
            <Charts username={user.username} />
            <RecentGames username={user.username} />
          </>
        )}
      </div>
    </PageShell>
  );
}
