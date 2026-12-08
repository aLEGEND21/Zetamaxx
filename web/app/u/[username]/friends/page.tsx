import { Suspense } from "react";
import { ProfileFriendsSkeleton, ProfileFriendsView } from "@/components/views/ProfileFriendsView";

export const metadata = { title: "Friends · Zetamaxx" };

export default function ProfileFriendsPage() {
  return (
    <Suspense fallback={<ProfileFriendsSkeleton />}>
      <ProfileFriendsView />
    </Suspense>
  );
}
