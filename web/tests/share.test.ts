import { describe, expect, it } from "vitest";
import { cloneSettings, STANDARD } from "@/lib/settings";
import { shareText } from "@/lib/share";

const SITE = "https://zetamaxx.example";

describe("shareText", () => {
  it("gives the score, then the site link on its own line", () => {
    expect(shareText({ score: 47, settings: STANDARD }, SITE)).toBe(
      `I scored 47 in 120 seconds of mental math on Zetamaxx. Can you beat it?\n${SITE}`,
    );
  });

  it("says so when the game set a new PR", () => {
    expect(shareText({ score: 47, settings: STANDARD, isPr: true }, SITE)).toBe(
      `I just set a new PR of 47 in 120 seconds of mental math on Zetamaxx. Can you beat it?\n${SITE}`,
    );
  });

  it("names custom mode and its duration", () => {
    const custom = { ...cloneSettings(STANDARD), duration: 60 as const };
    expect(shareText({ score: 20, settings: custom }, SITE)).toBe(
      `I scored 20 in 60 seconds of mental math on Zetamaxx (custom mode). Can you beat it?\n${SITE}`,
    );
  });
});
