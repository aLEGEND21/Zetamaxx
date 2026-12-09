// The look of the app's tabs, as two class strings: words on a hairline, the current one in full
// black over a 2px black underline. There are no tab components here, because the app's only
// tabs (the profile's) are links between pages: a <nav> of <Link aria-current="page">.

/** The row of tabs and the hairline under it. */
const tabsListClass = "flex gap-6 border-b border-border text-sm";

/** One tab. Current when it is a link with aria-current="page" (or, on a Base UI tab, when that
 *  marks it active). */
const tabsTriggerClass =
  "-mb-px flex h-10 items-center gap-2 border-b-2 border-transparent text-muted transition-colors duration-150 hover:text-text data-active:border-text data-active:font-medium data-active:text-text aria-[current=page]:border-text aria-[current=page]:font-medium aria-[current=page]:text-text";

export { tabsListClass, tabsTriggerClass };
