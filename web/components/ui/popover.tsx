"use client";

import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "@/lib/utils";

// A window that floats beside what opened it, like the match history's dates window: a card
// with a border and (because it floats over the page) the one soft shadow. As wide as what is
// in it. It grows out of what opened it, and shrinks back a little faster.

/** How a floating box arrives and leaves: a short fade and a slight growth from the side it is
 *  anchored on. Base UI marks its first and last frames. */
const POPUP_MOTION =
  "origin-(--transform-origin) transition-[opacity,scale] duration-150 data-starting-style:scale-[0.97] data-starting-style:opacity-0 data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-100 motion-reduce:transition-none";

function Popover({ ...props }: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger({ ...props }: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverContent({
  className,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  anchor,
  ...props
}: PopoverPrimitive.Popup.Props & Pick<PopoverPrimitive.Positioner.Props, "align" | "alignOffset" | "side" | "sideOffset" | "anchor">) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner align={align} alignOffset={alignOffset} side={side} sideOffset={sideOffset} anchor={anchor} className="z-50">
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={cn(POPUP_MOTION, "rounded-card border border-border bg-surface p-3 text-sm text-text shadow-md outline-none", className)}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

export { Popover, PopoverContent, PopoverTrigger, POPUP_MOTION };
