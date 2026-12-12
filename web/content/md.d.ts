// A markdown file imported as a component: @next/mdx compiles it (next.config.ts), and
// mdx-components.tsx says what each element looks like.
declare module "*.md" {
  import type { ComponentType } from "react";
  const Content: ComponentType;
  export default Content;
}
