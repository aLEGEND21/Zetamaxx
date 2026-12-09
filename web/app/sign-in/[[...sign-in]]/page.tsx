import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";

// Clerk's component reads the request, so with Cache Components it renders inside Suspense.
export default function SignInPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-sm rounded-card" />}>
        <SignIn />
      </Suspense>
    </main>
  );
}
