import type { ReactNode } from "react";

/** The page around a legal text (terms, privacy): one column, as wide as every other page's
 *  content. The text is markdown from `content/`, styled by `mdx-components.tsx`. */
export function LegalPage({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-content flex-1 px-4 py-8">
      <article>{children}</article>
    </main>
  );
}
