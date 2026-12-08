"use client";

import { GameHistory } from "@/components/GameHistory";
import { useProfile } from "@/components/ProfileLayout";
import { ProfileHistorySkeleton } from "@/components/Skeleton";

/** The profile's Games page: the player's match history. */
export function ProfileGamesView() {
  const profile = useProfile().stats;
  if (profile.isPending) return <ProfileHistorySkeleton />;
  if (profile.isError) return null; // the header above says what went wrong
  return <GameHistory username={profile.data.user.username} record={profile.data.pb} />;
}
