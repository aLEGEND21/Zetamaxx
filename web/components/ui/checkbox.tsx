"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { cn } from "@/lib/utils";
import { CheckIcon } from "@/components/ui/icons";

/** An 18px box that fills with the accent's ink and draws a white tick when checked.
 *  `onCheckedChange` gives the new state. */
function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer relative flex h-[18px] w-[18px] shrink-0 rounded-[5px] border border-border bg-surface transition-colors duration-150 hover:border-muted data-checked:border-accent-ink data-checked:bg-accent-ink data-checked:hover:border-accent-ink data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="pointer-events-none absolute -inset-px text-white">
        <CheckIcon className="h-full w-full" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
