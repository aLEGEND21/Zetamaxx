import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "@/lib/api";
import { claimPendingGames, submitFinish } from "@/lib/pending";

vi.mock("@/lib/api", () => {
  class ApiError extends Error {
    constructor(
      readonly status: number,
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  return { ApiError, api: vi.fn() };
});

const KEY = "zetamaxx.pendingClaim";
const MINUTE = 60_000;
const call = vi.mocked(api);

/** The server's answers: a finished guest game is held, a claim saves it. */
function server(claim: (startId: string) => unknown = (startId) => ({ saved: true, score: Number(startId) })) {
  call.mockImplementation(async (path, options) => {
    const { start_id } = (options as { body: { start_id: string } }).body;
    if (path === "/games/finish") return { saved: false, score: Number(start_id) };
    return claim(start_id);
  });
}

const claimed = () => call.mock.calls.filter(([path]) => path === "/games/claim").map(([, o]) => (o!.body as { start_id: string }).start_id);
const waiting = () => (JSON.parse(localStorage.getItem(KEY) ?? "[]") as { start_id: string }[]).map((c) => c.start_id);
const play = (startId: string) => submitFinish({ start_id: startId, problems: [] });

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T16:00:00Z"));
  call.mockReset();
  server();
});

describe("guest games waiting for a sign-in", () => {
  it("keeps every game and claims them in the order played", async () => {
    expect(await play("12")).toEqual({ state: "guest", score: 12 });
    vi.advanceTimersByTime(3 * MINUTE);
    await play("7");
    expect(waiting()).toEqual(["12", "7"]);

    const { saved, failed } = await claimPendingGames();
    expect(claimed()).toEqual(["12", "7"]);
    expect(saved.map((result) => result.score)).toEqual([12, 7]);
    expect(failed).toEqual([]);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("forgets a game after 30 minutes", async () => {
    await play("12");
    vi.advanceTimersByTime(29 * MINUTE);
    await play("7");
    vi.advanceTimersByTime(2 * MINUTE);

    await claimPendingGames();
    expect(claimed()).toEqual(["7"]);
  });

  it("keeps them all when the session is not ready, and tries again", async () => {
    await play("12");
    await play("7");
    server(() => {
      throw new ApiError(401, "unauthorized", "Sign in");
    });
    expect(await claimPendingGames()).toEqual({ saved: [], failed: [] });
    expect(waiting()).toEqual(["12", "7"]);

    server();
    expect((await claimPendingGames()).saved).toHaveLength(2);
  });

  it("reports a game the server refuses and goes on to the next", async () => {
    await play("12");
    await play("7");
    server((startId) => {
      if (startId === "12") throw new ApiError(410, "claim_expired", "This game is too old to claim");
      return { saved: true, score: 7 };
    });
    const { saved, failed } = await claimPendingGames();
    expect(saved.map((result) => result.score)).toEqual([7]);
    expect(failed).toEqual(["This game is too old to claim"]);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("says nothing about a game another tab has already claimed", async () => {
    await play("12");
    server(() => {
      throw new ApiError(409, "start_consumed", "This game was already saved");
    });
    expect(await claimPendingGames()).toEqual({ saved: [], failed: [] });
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("still claims a game stored the old way, by itself", async () => {
    localStorage.setItem(KEY, JSON.stringify({ start_id: "9", score: 9 }));
    await claimPendingGames();
    expect(claimed()).toEqual(["9"]);
  });
});
