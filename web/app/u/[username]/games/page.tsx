import { Suspense } from "react";
import { ProfileListSkeleton } from "@/components/Skeleton";
import { ProfileGamesView } from "@/components/views/ProfileGamesView";

export const metadata = { title: "Games · Zetamaxx" };

export default function ProfileGamesPage() {
  return (
    <Suspense fallback={<ProfileListSkeleton title="Recent games" />}>
      <ProfileGamesView />
    </Suspense>
  );
}
