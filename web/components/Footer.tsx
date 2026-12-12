import Link from "next/link";
import { Logo } from "./Logo";

const LINK = "transition-colors duration-150 hover:text-text";

/** The line at the foot of every page: the mark and the copyright on the left, the legal pages
 *  and the source on the right. One line, 48px tall
 *  (`--footer-h` in globals.css, which the cards that fill the window allow for).
 *
 *  It comes after the page's content, at the bottom of the window when the page is shorter
 *  than that. The one exception is the game's page, where the bar is out of sight until the
 *  foot of the window is pointed at ("The footer on the game's page" in globals.css): there
 *  the <footer> is the part of the window that is pointed at, and the bar inside it moves. */
export function Footer() {
  return (
    <footer className="site-footer">
      {/* `pb-px` answers the border above, so the line's middle falls on a whole pixel and the
          mark and the words beside it are drawn at the same height. */}
      <div className="site-footer-bar flex h-(--footer-h) w-full items-center border-t border-border bg-bg pb-px">
        <div className="mx-auto flex w-full max-w-content items-center justify-between gap-4 px-4 text-xs text-muted">
          <span className="flex items-center gap-2">
            {/* Half a pixel up: the capitals beside it are drawn that much above the middle of
                their line. Only where a screen has half pixels to draw it on. */}
            <Logo size={16} className="[@media(min-resolution:2dppx)]:-translate-y-[0.5px]" />
            {/* The year the site went up: a fixed year, not today's. */}
            <span>© 2026 Zetamaxx</span>
          </span>
          <nav className="flex items-center gap-4" aria-label="Footer">
            <Link href="/terms" className={LINK}>
              Terms
            </Link>
            <Link href="/privacy" className={LINK}>
              Privacy
            </Link>
            <a href="https://github.com/aLEGEND21/Zetamaxx" target="_blank" rel="noreferrer" className={LINK}>
              GitHub
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
