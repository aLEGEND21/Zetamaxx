import { cn } from "@/lib/utils";

/** The Zetamaxx mark: a white z centred on a dark tile. Same drawing as app/icon.svg (the favicon). */
export function Logo({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={cn("shrink-0", className)}>
      <rect width="32" height="32" rx="7" fill="var(--text)" />
      <path
        d="M10.8 10.4h10.4l-10.4 11.2h10.4"
        fill="none"
        stroke="var(--surface)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
