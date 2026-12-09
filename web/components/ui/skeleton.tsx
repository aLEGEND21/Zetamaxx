import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** A pulsing grey bar standing in for something still loading. Hidden from screen readers:
 *  the region around it says it is loading. */
function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="skeleton" aria-hidden="true" className={cn("animate-pulse rounded-lg bg-border/60", className)} {...props} />;
}

export { Skeleton };
