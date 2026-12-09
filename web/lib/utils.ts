import { createCn } from "cn/config";

/** Joins class names and settles conflicts between Tailwind utilities (the later one wins), so a
 *  component's `className` can override its defaults. It is told about the two theme values the
 *  app adds to Tailwind's own scales (`rounded-card`, `max-w-content`). */
export const cn = createCn({
  extend: {
    theme: {
      radius: ["card"],
      container: ["content"],
    },
  },
});
