"use client";

import { useState } from "react";
import { GameList } from "@/components/GameList";
import { useProfile } from "@/components/ProfileLayout";
import { ProfileListSkeleton } from "@/components/Skeleton";
import { Card } from "@/components/ui";
import type { GameSort } from "@/lib/types";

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
      <GameList path={`/games?user=${username}&sort=${sort}${byScore ? "&ranked=true" : ""}`} tall empty={byScore ? "No ranked games yet" : "No games yet"} />
    </Card>
  );
}

/** The profile's Games page: the player's match history. */
export function ProfileGamesView() {
  const profile = useProfile().stats;
  if (profile.isPending) return <ProfileListSkeleton title="Recent games" />;
  if (profile.isError) return null; // the header above says what went wrong
  return <RecentGames username={profile.data.user.username} />;
}
