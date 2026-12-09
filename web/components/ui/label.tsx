import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The small grey caption over a field. */
function Label({ className, ...props }: ComponentProps<"label">) {
  return <label data-slot="label" className={cn("mb-1 block text-xs text-muted", className)} {...props} />;
}

export { Label };
