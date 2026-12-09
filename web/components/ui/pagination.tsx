import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { ChevronIcon } from "@/components/ui/icons";

// The app's pager, as under the match history: which page this is ("2 of 8"), then small square
// arrow buttons. Its parts are buttons, not links (shadcn's are): the page lives in the address
// through history.pushState, not through navigation.

function Pagination({ className, ...props }: ComponentProps<"nav">) {
  return <nav aria-label="Pages" data-slot="pagination" className={cn("flex items-center gap-1", className)} {...props} />;
}

/** The words before the buttons: "2 of 8". */
function PaginationStatus({ className, ...props }: ComponentProps<"span">) {
  return <span data-slot="pagination-status" className={cn("nums pr-1 text-xs text-muted", className)} {...props} />;
}

type PaginationButtonProps = ComponentProps<"button"> & {
  /** Nothing to go to (the first or last page). The button stays focusable, and a press does
   *  nothing: `disabled` would throw keyboard focus off it when an end is reached. The caller's
   *  `onClick` is not called. */
  inactive?: boolean;
};

function PaginationButton({ className, inactive = false, onClick, ...props }: PaginationButtonProps) {
  return (
    <button
      type="button"
      data-slot="pagination-button"
      aria-disabled={inactive || undefined}
      onClick={inactive ? undefined : onClick}
      className={cn(
        "nums flex h-8 min-w-8 items-center justify-center rounded-lg text-xs text-muted transition-colors duration-150 pointer-coarse:h-9 pointer-coarse:min-w-9",
        inactive ? "cursor-not-allowed opacity-40" : "hover:bg-bg hover:text-text",
        className,
      )}
      {...props}
    />
  );
}

function PaginationPrevious(props: PaginationButtonProps) {
  return (
    <PaginationButton aria-label="Previous page" {...props}>
      <ChevronIcon direction="left" />
    </PaginationButton>
  );
}

function PaginationNext(props: PaginationButtonProps) {
  return (
    <PaginationButton aria-label="Next page" {...props}>
      <ChevronIcon direction="right" />
    </PaginationButton>
  );
}

export { Pagination, PaginationNext, PaginationPrevious, PaginationStatus };
