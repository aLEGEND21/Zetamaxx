import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// The app's card: a white surface with a 1px border and the 12px card radius, never a shadow.
// It is a plain block (shadcn's is a flex column with its own gaps), so what is inside decides
// its own spacing. For a card with a heading, `TitledCard` (components/layout.tsx) puts
// these parts together.

function Card({ className, ...props }: ComponentProps<"section">) {
  return <section data-slot="card" className={cn("rounded-card border border-border bg-surface p-4 sm:p-5", className)} {...props} />;
}

/** The line at the top of a card: the title on the left, anything else on the right. */
function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("mb-3 flex flex-wrap items-center justify-between gap-2", className)} {...props} />;
}

function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 data-slot="card-title" className={cn("text-sm font-medium", className)} {...props} />;
}

export { Card, CardHeader, CardTitle };
