import type { FriendEntry } from "./types";

export type RankedPlayer = FriendEntry & { isMe: boolean; rank: number | null };

/** The player and their friends by record, best first. Equal records share a rank and the next
 *  one down skips (1, 2, 2, 4); someone with no ranked game has no rank and comes last. */
export function rankPlayers(me: FriendEntry, friends: FriendEntry[]): RankedPlayer[] {
  const players = [{ ...me, isMe: true }, ...friends.map((friend) => ({ ...friend, isMe: false }))];
  players.sort((a, b) => (b.pb ?? -1) - (a.pb ?? -1) || a.user.username.localeCompare(b.user.username));
  return players.map((player) => ({
    ...player,
    rank: player.pb == null ? null : 1 + players.filter((other) => (other.pb ?? -1) > player.pb!).length,
  }));
}
