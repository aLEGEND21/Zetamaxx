// The text the Share button copies from the results screen.

import { isStandard, type GameSettings } from "./settings";

export type SharedGame = {
  score: number;
  settings: GameSettings;
  /** True when this game set a new PR, which the text then says. Only ranked games have one. */
  isPr?: boolean;
};

/** The score in a sentence, then a link to the site on its own line. A custom game says only
 *  that it was one: its settings (the duration included) are left out. */
export function shareText({ score, settings, isPr = false }: SharedGame, siteUrl: string): string {
  if (!isStandard(settings)) {
    return `I scored ${score} in a custom game of mental math on Zetamaxx. Can you beat it?\n${siteUrl}`;
  }
  const opening = isPr ? `I just set a new PR of ${score}` : `I scored ${score}`;
  return `${opening} in ${settings.duration} seconds of mental math on Zetamaxx. Can you beat it?\n${siteUrl}`;
}
