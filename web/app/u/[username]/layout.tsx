import { Suspense } from "react";
import { ProfileHeader } from "@/components/ProfileLayout";
import { ProfileHeaderSkeleton } from "@/components/Skeleton";
import { PageShell } from "@/components/layout";

// The header and tabs shared by the profile's pages, with the page underneath. The username is
// only known at request time, so what reads it renders inside Suspense. The page is not inside
// that boundary: it must always be rendered, or Next cannot check it in development.
export default function Layout({ children }: LayoutProps<"/u/[username]">) {
  return (
    <PageShell>
      <Suspense fallback={<ProfileHeaderSkeleton />}>
        <ProfileHeader />
      </Suspense>
      {children}
    </PageShell>
  );
}
