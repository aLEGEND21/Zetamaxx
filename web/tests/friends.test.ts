import { describe, expect, it } from "vitest";
import { rankPlayers } from "@/lib/friends";
import { formatAgo, formatWhen, viewerLocal } from "@/lib/format";

describe("rankPlayers", () => {
  const entry = (username: string, pb: number | null) => ({
    user: { username, display_name: null, avatar_url: null },
    pb,
    last_played_at: null,
  });

  it("orders everyone by record, the player included, and shares a rank between equals", () => {
    const ranked = rankPlayers(entry("me", 52), [entry("zed", 61), entry("bea", 52), entry("new", null), entry("al", 40)]);
    expect(ranked.map((player) => [player.rank, player.user.username, player.isMe])).toEqual([
      [1, "zed", false],
      [2, "bea", false],
      [2, "me", true],
      [4, "al", false],
      [null, "new", false],
    ]);
  });

  it("lists a player with no friends alone", () => {
    expect(rankPlayers(entry("me", null), []).map((player) => [player.rank, player.isMe])).toEqual([[null, true]]);
  });
});

describe("moments", () => {
  it("reads a UTC moment as the viewer's wall-clock time", () => {
    expect(viewerLocal(new Date(2026, 10, 24, 22, 41, 5).toISOString())).toBe("2026-11-24T22:41:05");
    expect(viewerLocal(new Date(2026, 0, 3, 7, 4, 9).toISOString())).toBe("2026-01-03T07:04:09");
  });

  it("says how long ago a moment was", () => {
    const now = Date.UTC(2026, 11, 8, 12);
    const ago = (seconds: number) => formatAgo(new Date(now - seconds * 1000).toISOString(), now);
    expect(ago(20)).toBe("just now");
    expect(ago(-90)).toBe("just now"); // a clock a little ahead of ours
    expect(ago(5 * 60)).toBe("5m ago");
    expect(ago(3 * 3600 + 59 * 60)).toBe("3h ago");
    expect(ago(6 * 86_400)).toBe("6d ago");
    expect(ago(14 * 86_400)).toBe("2w ago");
    expect(ago(45 * 86_400)).toBe("1mo ago");
    expect(ago(800 * 86_400)).toBe("2y ago");
  });

  it("says when a request was sent, with the date once it is over a week old", () => {
    const now = new Date(2026, 11, 8, 12).getTime();
    const when = (seconds: number) => formatWhen(new Date(now - seconds * 1000).toISOString(), now);
    expect(when(30)).toBe("just now");
    expect(when(5 * 60)).toBe("5 min ago");
    expect(when(3_600)).toBe("1 hour ago");
    expect(when(23 * 3_600)).toBe("23 hours ago");
    expect(when(86_400)).toBe("1 day ago");
    expect(when(6 * 86_400)).toBe("6 days ago");
    expect(when(14 * 86_400)).toBe("Nov 24");
    expect(when(400 * 86_400)).toBe("Nov 3, 2025");
  });
});
