"use client";

import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import { cn } from "@/lib/utils";

// A round picture with a fallback behind it. The fallback shows while the picture loads and
// when it is missing or fails. The app's `Avatar` (components/Avatar.tsx) is the one to use for
// a player: it knows the initials and their colour. Size the root with `style` or a size class.

function Avatar({ className, ...props }: AvatarPrimitive.Root.Props) {
  return <AvatarPrimitive.Root data-slot="avatar" className={cn("relative inline-flex h-8 w-8 shrink-0 select-none rounded-full", className)} {...props} />;
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
  return <AvatarPrimitive.Image data-slot="avatar-image" className={cn("h-full w-full rounded-full border border-border object-cover", className)} {...props} />;
}

/** White initials on a colour (set the colour with `style`). */
function AvatarFallback({ className, ...props }: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn("flex h-full w-full items-center justify-center rounded-full font-medium text-white", className)}
      {...props}
    />
  );
}

export { Avatar, AvatarImage, AvatarFallback };
