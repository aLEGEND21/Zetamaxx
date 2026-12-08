import { Card } from "./ui";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-border/60 ${className}`} />;
}

// A profile page's cards start 233px down the window (the site header, the profile header and
// the tabs) and the page has 32px of padding under them. CARD_FILL is the height left between,
// so a loading card is filled to the bottom of the window. Only from the width where the cards
// sit side by side (a phone keeps three rows), and never less than three rows on a short window.
export const CARD_FILL = "md:h-[max(14.25rem,calc(100dvh-17rem))]";
/** The same height as a floor, for a real card: it may grow past the window, a placeholder may not. */
export const CARD_MIN_FILL = "md:min-h-[calc(100dvh-17rem)]";
/** The rows of the games page while they load, inside the real card: CARD_FILL less the card's
 *  border and padding and its heading with the sort control (86px), so the card is the same size
 *  as the placeholder it replaces. */
export const ROWS_FILL = "md:h-[max(8.5rem,calc(100dvh-22.375rem))]";

/** Placeholder rows that fill whatever height they are given. A row that does not fit is left
 *  out whole, not cut: it wraps into a second column, which is out of sight. */
export function SkeletonRows({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex min-h-0 flex-col flex-wrap content-start gap-x-8 gap-y-2 overflow-hidden ${className}`}>
      {Array.from({ length: 24 }, (_, i) => (
        <Skeleton key={i} className={`h-10 w-full shrink-0 ${i >= 3 ? "max-md:hidden" : ""}`} />
      ))}
    </div>
  );
}

const TILE_LABELS = ["Personal record", "Recent average", "Streak", "Improvement"];

/** Placeholder for a profile's header and tabs, the same size, so nothing jumps when they arrive. */
export function ProfileHeaderSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading profile">
      <div className="mb-4 flex items-center gap-4">
        <div aria-hidden="true" className="h-16 w-16 shrink-0 animate-pulse rounded-full bg-border/60" />
        <div>
          <Skeleton className="h-8 w-48" />
          {/* Two lines on a phone, as in the real header: the username, then when they last played. */}
          <Skeleton className="mt-1 h-4 w-24 sm:w-56" />
          <Skeleton className="mt-1 h-4 w-44 sm:hidden" />
        </div>
      </div>
      <div aria-hidden="true" className="mb-6 flex h-10 items-center gap-6 border-b border-border">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-12" />
      </div>
    </div>
  );
}

/** Placeholder for the profile's overview page, laid out like the page itself. */
export function ProfileOverviewSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {TILE_LABELS.map((label) => (
          <div key={label} className="rounded-card border border-border bg-surface p-4 sm:p-5">
            <p className="text-xs text-muted">{label}</p>
            <Skeleton className="mt-1 h-8 w-16" />
            <Skeleton className="mt-0.5 h-4 w-24" />
          </div>
        ))}
      </div>
      <Card
        title="Ranked progress"
        // The legend and the range control, which wrap onto two lines on a phone as the real ones do.
        aside={
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-8 w-51" />
          </div>
        }
      >
        <Skeleton className="h-64" />
      </Card>
      <Card title="Activity">
        <Skeleton className="h-39" />
      </Card>
    </div>
  );
}

/** Placeholder for a profile page that is one card with a list in it (the games), as tall as
 *  the window allows. The bar in the heading stands for the sort control, which makes the real
 *  heading that much taller. */
export function ProfileListSkeleton({ title }: { title: string }) {
  return (
    <div aria-hidden="true">
      <Card title={title} aside={<Skeleton className="h-8 w-40" />} className={`flex flex-col ${CARD_FILL}`}>
        <SkeletonRows className="flex-1" />
      </Card>
    </div>
  );
}

/** Placeholder for a saved game's results, laid out like the results themselves (components/Results.tsx):
 *  the mode, the big score, the player's line, the button and the card of slowest problems. */
export function ResultSkeleton() {
  return (
    <main className="mx-auto w-full max-w-content flex-1 px-4 py-8" aria-busy="true" aria-label="Loading results">
      <div className="mx-auto mt-[10vh] w-full max-w-xl" aria-hidden="true">
        <div className="mb-2 flex flex-col items-center gap-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-15 w-24 sm:h-18 sm:w-28" />
        </div>
        <div className="flex min-h-7 items-center justify-center">
          <Skeleton className="h-4 w-52" />
        </div>
        <div className="mt-6 flex justify-center">
          <Skeleton className="h-10 w-28" />
        </div>
        <div className="mx-auto mt-8 w-full max-w-sm rounded-card border border-border bg-surface p-4">
          <p className="mb-2 text-sm font-medium">Slowest problems</p>
          <div className="space-y-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex h-5 items-center justify-between gap-4">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3.5 w-10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

/** Generic page placeholder: a title and a few cards. */
export function PageSkeleton() {
  return (
    <main className="mx-auto w-full max-w-content flex-1 px-4 py-8" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-48" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
      <Skeleton className="mt-4 h-64" />
    </main>
  );
}
