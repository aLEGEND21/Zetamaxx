import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** A keycap, for a keyboard shortcut. Its look is the `kbd` rule in globals.css, which every <kbd> in the app shares. */
function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return <kbd data-slot="kbd" className={cn(className)} {...props} />;
}

export { Kbd };
