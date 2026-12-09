"use client";

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { cn } from "@/lib/utils";
import { tooltipBoxClass } from "@/components/ui/tooltip-box";

// The app's tooltip is the small white box of the chart tooltips (`tooltipBoxClass`): a border,
// a faint shadow, no arrow, and it shows at once, with no delay and no animation. The delay is
// set on the trigger, so there is no provider to put around the app.

function Tooltip({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

function TooltipTrigger({ delay = 0, ...props }: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" delay={delay} {...props} />;
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 2,
  align = "center",
  alignOffset = 0,
  ...props
}: TooltipPrimitive.Popup.Props & Pick<TooltipPrimitive.Positioner.Props, "align" | "alignOffset" | "side" | "sideOffset">) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner align={align} alignOffset={alignOffset} side={side} sideOffset={sideOffset} className="z-50">
        <TooltipPrimitive.Popup data-slot="tooltip-content" className={cn("w-max max-w-xs", tooltipBoxClass, "text-left font-normal text-text", className)} {...props} />
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent };
