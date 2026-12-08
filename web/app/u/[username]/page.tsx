import { Suspense } from "react";
import { ProfileOverviewSkeleton } from "@/components/Skeleton";
import { ProfileView } from "@/components/views/ProfileView";

export const metadata = { title: "Profile · Zetamaxx" };

// The overview. The header and tabs above it come from the layout next to this file.
export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileOverviewSkeleton />}>
      <ProfileView />
    </Suspense>
  );
}
