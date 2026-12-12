import type { MDXComponents } from "mdx/types";
import Link from "next/link";

// What the elements of a markdown file look like once @next/mdx has compiled it. The only
// markdown in the app is the two legal pages (content/terms.md, content/privacy.md), so this
// is their typography: one column of text in the app's own type and colours.
const LINK = "text-accent-ink underline-offset-2 hover:underline";

const components: MDXComponents = {
  h1: (props) => <h1 className="text-2xl font-semibold tracking-tight" {...props} />,
  h2: (props) => <h2 className="mt-8 text-base font-semibold" {...props} />,
  p: (props) => <p className="mt-3 text-sm leading-6" {...props} />,
  ul: (props) => <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6" {...props} />,
  strong: (props) => <strong className="font-medium" {...props} />,
  // Emphasis is used for one thing, the "Last updated" line under the title.
  em: (props) => <em className="not-italic text-muted" {...props} />,
  // A link to a page of the app goes through the router; any other opens as a plain link.
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href} className={LINK}>
        {children}
      </Link>
    ) : (
      <a href={href} className={LINK}>
        {children}
      </a>
    ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
