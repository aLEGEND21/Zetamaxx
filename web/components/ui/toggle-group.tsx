"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { cn } from "@/lib/utils";
import { toggleVariants } from "@/components/ui/toggle";

const GROUP = {
  // A pale track with a border, the chosen segment white with a hairline edge.
  track: "flex h-8 rounded-lg border border-border bg-bg p-0.5 text-xs",
  // One bordered box cut into its choices by hairlines, for `Toggle variant="joined"`.
  joined: "h-8 rounded-lg border border-border inline-flex divide-x divide-border bg-transparent p-0 text-sm",
};

/** A row of segments, one or several of them chosen: the app's segmented control, 32px tall.
 *  `value` is a list (Base UI's way) even when only one can be chosen; `Segmented`
 *  (components/Segmented.tsx) wraps this for the usual single choice. The arrow keys move
 *  between segments.
 *
 *  Where the browser can, the highlight of the chosen segment is one shape that slides to the
 *  next choice instead of each segment lighting up by itself: "Segmented controls" in
 *  globals.css, which goes by `data-slot` and `data-variant` here. */
function ToggleGroup({ className, variant = "track", ...props }: ToggleGroupPrimitive.Props & { variant?: keyof typeof GROUP }) {
  return <ToggleGroupPrimitive data-slot="toggle-group" data-variant={variant} className={cn(GROUP[variant], className)} {...props} />;
}

function ToggleGroupItem({ className, ...props }: TogglePrimitive.Props) {
  return <TogglePrimitive data-slot="toggle-group-item" className={cn(toggleVariants({ variant: "segment", size: "fill" }), className)} {...props} />;
}

export { ToggleGroup, ToggleGroupItem };
