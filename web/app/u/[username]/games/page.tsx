import { Suspense } from "react";
import { ProfileHistorySkeleton } from "@/components/Skeleton";
import { ProfileGamesView } from "@/components/views/ProfileGamesView";

export const metadata = { title: "Games · Zetamaxx" };

export default function ProfileGamesPage() {
  return (
    <Suspense fallback={<ProfileHistorySkeleton />}>
      <ProfileGamesView />
    </Suspense>
  );
}
