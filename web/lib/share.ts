// The text the Share button copies from the results screen.

import { isStandard, type GameSettings } from "./settings";

export type SharedGame = {
  score: number;
  settings: GameSettings;
  /** True when this game set a new PR, which the text then says. */
  isPr?: boolean;
};

/** The score in a sentence, then a link to the site on its own line. */
export function shareText({ score, settings, isPr = false }: SharedGame, siteUrl: string): string {
  const mode = isStandard(settings) ? "" : " (custom mode)";
  const opening = isPr ? `I just set a new PR of ${score}` : `I scored ${score}`;
  return `${opening} in ${settings.duration} seconds of mental math on Zetamaxx${mode}. Can you beat it?\n${siteUrl}`;
}
