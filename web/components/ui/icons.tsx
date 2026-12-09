// The app's own hand-drawn glyphs, as the primitives in this folder use them. They replace the
// lucide icons shadcn's components ship with, which are a different weight and would change the look.

type Props = { className?: string };

/** The tick of a checkbox or a chosen menu item, on the checkbox's 18px grid. */
export function CheckIcon({ className }: Props) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4.75 9.5l2.75 2.75 5.75-6" />
    </svg>
  );
}

/** The cross that closes a window. */
export function CloseIcon({ className }: Props) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className={className}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

const CHEVRONS = {
  left: "M8.5 3 4.5 7l4 4",
  right: "m5.5 3 4 4-4 4",
  up: "m3 8.5 4-4 4 4",
  down: "m3 5.5 4 4 4-4",
};

/** The arrow of a pager, a calendar or a menu that opens further. */
export function ChevronIcon({ direction = "right", className }: Props & { direction?: keyof typeof CHEVRONS }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={CHEVRONS[direction]} />
    </svg>
  );
}

/** Three dots: pages left out of a pager. */
export function DotsIcon({ className }: Props) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
      <circle cx="3" cy="8" r="1.25" />
      <circle cx="8" cy="8" r="1.25" />
      <circle cx="13" cy="8" r="1.25" />
    </svg>
  );
}
