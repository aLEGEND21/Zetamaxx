// Shapes returned by the API (api/app/schemas).

import type { SolvedProblem } from "./engine";
import type { GameSettings, Op } from "./settings";

/** `display_name` is null for a player without one, and always for a signed-out viewer. */
export type UserBrief = { username: string; display_name: string | null; avatar_url: string | null };

export type Me = UserBrief & { id: string; timezone: string; timezone_set: boolean; created_at: string };

export type GameSummary = {
  id: string;
  user: UserBrief;
  score: number;
  duration_s: number;
  is_ranked: boolean;
  settings_hash: string;
  settings: GameSettings;
  avg_ms: Record<Op, number | null>;
  /** The moment it finished, in UTC, e.g. "2026-11-25T03:41:05Z". */
  finished_at: string;
  /** Wall-clock time in the player's own timezone, e.g. "2026-11-24T22:41:05". */
  local_finished_at: string;
  local_date: string;
};

export type GameDetail = GameSummary & { problems: SolvedProblem[] };

/** A page of a feed: there is more while `next_cursor` is set. */
export type Page<T> = { items: T[]; next_cursor: string | null };

/** A numbered page of one player's match history (`GET /games`). `total` counts the games that
 *  match the filters on every page together; `page` is the last page when a later one was asked
 *  for; `today` is the player's own date now, for "Today" and "Yesterday". */
export type GameHistory = { items: GameSummary[]; total: number; page: number; pages: number; today: string };

/** The `sort` parameter of `/games`. Games with the same score come newest first. */
export type GameSort = "newest" | "oldest" | "score_desc" | "score_asc";

/** Open to everyone. A signed-out viewer gets `user.display_name` as null.
 *  The scores (`pb`, `games`, `recent_avg`, `improvement`) are for ranked games only;
 *  `total_games`, `streak` and `last_played` count custom games as well. */
export type Stats = {
  user: UserBrief;
  is_self: boolean;
  pb: number | null;
  games: number;
  total_games: number;
  recent_avg: number | null;
  improvement: number | null;
  streak: number;
  last_played: string | null;
};

export type RangeKey = "30d" | "90d" | "1y" | "all";

/** Ranges of the profile's progress chart. */
export type ProgressRange = "games" | "30d" | "90d";
export type SeriesPoint = { date: string; best: number; avg: number; games: number; rolling_avg: number };
/** One game, at the player's local time, e.g. "2026-11-24T22:41:05". */
export type GamePoint = { at: string; score: number; rolling_avg: number };
/** The "games" range has one point for each of the last 25 games; the day ranges have one per day. */
export type Series = { range: ProgressRange; from: string; to: string } & (
  | { per: "game"; points: GamePoint[] }
  | { per: "day"; points: SeriesPoint[] }
);
export type Activity = { days: { date: string; games: number }[]; total: number };

export type Role = "owner" | "admin" | "member";
export type GroupSummary = { id: string; name: string; description: string | null; my_role: Role; member_count: number };
export type GroupMember = { user: UserBrief; role: Role; joined_at: string };
export type GroupDetail = {
  id: string;
  name: string;
  description: string | null;
  invite_code: string;
  my_role: Role;
  created_at: string;
  members: GroupMember[];
};
export type LeaderboardEntry = { user: UserBrief; value: number | null; games: number; rank: number | null };
export type Leaderboard = { period: string; metric: string; since_joining: boolean; entries: LeaderboardEntry[] };
export type GroupSeries = { range: RangeKey; members: { user: UserBrief; points: { date: string; best: number }[] }[] };
export type InvitePreview = {
  group: { id: string; name: string; description: string | null; member_count: number; owner: UserBrief };
  already_member: boolean;
};

/** A player with their record (ranked games) and the moment of their last game, in UTC. */
export type FriendEntry = { user: UserBrief; pb: number | null; last_played_at: string | null };
export type PlayerSearch = { users: UserBrief[] };
/** A pending friend request and the moment it was sent, in UTC. */
export type FriendRequest = { user: UserBrief; requested_at: string };
export type Friends = { me: FriendEntry; friends: FriendEntry[]; incoming: FriendRequest[]; outgoing: FriendRequest[] };
