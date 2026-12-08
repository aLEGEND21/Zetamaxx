"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar } from "@/components/Avatar";
import { CheckIcon, COMPACT_ACCENT, COMPACT_QUIET, FriendButton, useFriendActions, useFriends } from "@/components/FriendButton";
import { FriendFeed } from "@/components/FriendFeed";
import { useProfile } from "@/components/ProfileLayout";
import { CARD_FILL, Skeleton, SkeletonRows } from "@/components/Skeleton";
import { Button } from "@/components/Button";
import { Card, ErrorNote } from "@/components/ui";
import { UserLink, displayName } from "@/components/UserLink";
import { api, errorMessage } from "@/lib/api";
import { FRIENDS } from "@/lib/features";
import { formatAgo, formatLocalDateTime, formatWhen, viewerLocal } from "@/lib/format";
import { rankPlayers, type RankedPlayer } from "@/lib/friends";
import type { PlayerSearch } from "@/lib/types";

/** A search starts at this many characters; one letter matches too many players to be useful. */
const MIN_SEARCH = 2;

/** Find a player by part of their username and add them: a small field for the heading of the
 *  friend requests card.
 *  The matches appear as the name is typed, in a list that drops down over the page below the
 *  field, so nothing on the page moves. */
function FindPlayers() {
  const [text, setText] = useState("");
  // What is searched for: the text, a moment after the typing stops.
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  // How tall the list may be: what is left of the window under the field, so it never runs off
  // the bottom of the screen, and at most 320px.
  const [room, setRoom] = useState(320);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const show = () => {
    const bottom = field.current?.getBoundingClientRect().bottom ?? 0;
    setRoom(Math.max(96, Math.min(320, window.innerHeight - bottom - 16)));
    setOpen(true);
  };
  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim().replace(/^@/, "")), 200);
    return () => clearTimeout(timer);
  }, [text]);

  // A press anywhere else closes the list.
  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [open]);

  const searching = term.length >= MIN_SEARCH;
  const search = useQuery({
    queryKey: ["player-search", term],
    queryFn: () => api<PlayerSearch>(`/friends/search?q=${encodeURIComponent(term)}`),
    enabled: searching,
    placeholderData: keepPreviousData,
  });
  const shown = open && searching;

  return (
    <div
      ref={box}
      // The list below is exactly as wide as the field.
      className="relative w-full sm:w-60"
      onBlur={(event) => {
        // Focus moving on to something else on the page closes the list. Focus going nowhere
        // does not: that is what happens when the button just pressed in a row is busy.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && shown) {
          event.preventDefault(); // keep what was typed; a search field would otherwise clear it
          field.current?.focus(); // from a row of the list, back to the field, not to nowhere
          setOpen(false);
        }
      }}
    >
      <label htmlFor="find-player" className="sr-only">
        Add a friend by username
      </label>
      <input
        id="find-player"
        ref={field}
        type="search"
        value={text}
        maxLength={40}
        onChange={(event) => {
          setText(event.target.value);
          show();
        }}
        onFocus={show}
        placeholder="Add a friend by username"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-controls={shown ? "find-player-results" : undefined}
        // The focus ring is drawn inside the field's edge, not around it as elsewhere, so the
        // field stays exactly as wide as the list that opens under it.
        // The placeholder is the only label a sighted player gets, so it is the readable grey; and
        // the browser's own clear button is hidden (Escape and backspace do that job).
        className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm -outline-offset-2 transition-colors duration-150 placeholder:text-muted hover:border-muted [&::-webkit-search-cancel-button]:appearance-none"
      />
      {shown && (
        <div
          id="find-player-results"
          role="region"
          aria-label="Matching players"
          aria-live="polite"
          style={{ maxHeight: room }}
          className="fade-in absolute inset-x-0 top-full z-10 mt-1 overflow-y-auto rounded-lg border border-border bg-surface px-3"
        >
          {/* A one-line answer makes a box the height of the field itself (34px and the border). */}
          {search.isPending ? (
            <div className="flex h-8.5 items-center">
              <Skeleton className="h-4 w-32" />
            </div>
          ) : search.isError ? (
            <ErrorNote>{errorMessage(search.error)}</ErrorNote>
          ) : search.data.users.length === 0 ? (
            <p className="h-8.5 truncate text-sm leading-8.5 text-muted">No results</p>
          ) : (
            <ul className={`divide-y divide-border transition-opacity duration-150 ${search.isPlaceholderData ? "opacity-60" : ""}`}>
              {search.data.users.map((user) => (
                <li key={user.username} className="flex items-center justify-between gap-2 py-2.5">
                  <UserLink user={user} sub={`@${user.username}`} />
                  <span className="shrink-0">
                    <FriendButton
                      username={user.username}
                      compact
                      // The request is out: empty the field, ready for the next name.
                      onRequested={() => {
                        setText("");
                        setTerm("");
                        setOpen(false);
                        field.current?.focus();
                      }}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function CrossIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
      <path d="m3.5 3.5 7 7M10.5 3.5l-7 7" />
    </svg>
  );
}

function DotsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="3" cy="8" r="1.25" />
      <circle cx="8" cy="8" r="1.25" />
      <circle cx="13" cy="8" r="1.25" />
    </svg>
  );
}

/** The three-dot button at the end of a friend's line, and the small menu it opens. */
function FriendMenu({ username, busy, onRemove }: { username: string; busy: boolean; onRemove: (control: HTMLElement) => void }) {
  const [open, setOpen] = useState(false);
  // Opens upwards when the button is too near the bottom of the window for it to fit below.
  const [upwards, setUpwards] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const item = useRef<HTMLButtonElement>(null);

  // The item takes focus when the menu opens, without the page scrolling to it.
  useEffect(() => {
    if (open) item.current?.focus({ preventScroll: true });
  }, [open]);

  // A press anywhere else closes the menu.
  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [open]);

  return (
    <div
      ref={box}
      // `relative` also puts this above the cover of the line's link, so it takes its own clicks.
      className="relative shrink-0"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label={`Options for ${username}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          if (!open) setUpwards(window.innerHeight - event.currentTarget.getBoundingClientRect().bottom < 56);
          setOpen(!open);
        }}
        // A little larger where it is pressed with a finger: it sits on a line that is itself a link.
        className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150 hover:bg-border/40 hover:text-text pointer-coarse:h-9 pointer-coarse:w-9 ${
          open ? "bg-border/40 text-text" : "text-muted"
        }`}
      >
        <DotsIcon />
      </button>
      {open && (
        <div
          role="menu"
          className={`fade-in absolute right-0 z-10 rounded-lg border border-border bg-surface p-1 ${upwards ? "bottom-full mb-1" : "top-full mt-1"}`}
        >
          <button
            ref={item}
            type="button"
            role="menuitem"
            disabled={busy}
            onClick={() => {
              setOpen(false);
              if (button.current) onRemove(button.current);
            }}
            className="flex h-8 w-full items-center whitespace-nowrap rounded-md px-3 text-sm text-danger transition-colors duration-150 hover:bg-bg disabled:cursor-not-allowed disabled:opacity-50"
          >
            Remove friend
          </button>
        </div>
      )}
    </div>
  );
}

/** The Friends page of a player's own profile. Anyone else who opens it (it is not linked for
 *  them) is sent to the profile's overview. */
export function ProfileFriendsView() {
  const { username: asked, stats, isSelf, me, isLoaded, isSignedIn } = useProfile();
  const router = useRouter();
  const username = stats.data?.user.username;
  const own = FRIENDS && isSelf;
  // Known to be a visitor before the profile has even loaded: signed out, or signed in as
  // someone else. They leave at once, without a glimpse of the page's placeholder.
  const stranger = isLoaded && (!isSignedIn || (me !== undefined && me.username.toLowerCase() !== asked.toLowerCase()));
  // Otherwise wait for the profile and the session before deciding it is someone else's.
  const elsewhere = !own && (stranger || (username !== undefined && isLoaded));
  const overview = `/u/${username ?? asked}`;
  useEffect(() => {
    if (elsewhere) router.replace(overview);
  }, [elsewhere, overview, router]);

  if (own) return <OwnFriends />;
  // Nothing for an unknown player (the header says so) or for a visitor on their way out.
  if (stats.isError || elsewhere) return null;
  return <ProfileFriendsSkeleton />;
}

/** Placeholder for the friends page, laid out like the page itself: the two cards on the left at
 *  about their usual size, and the feed as tall as the window allows. */
export function ProfileFriendsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-5" aria-hidden="true">
      <div className="flex min-w-0 flex-col gap-4 md:col-span-3 md:self-start">
        <Card title={<CardTitle>Friend leaderboard</CardTitle>}>
          {/* 40px bars 56px apart: where three real lines sit. */}
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        </Card>
        <Card title={<CardTitle>Friend requests</CardTitle>} aside={<Skeleton className="h-9 w-full sm:w-60" />}>
          <Skeleton className="h-4 w-16" />
          <Skeleton className="mt-1 h-5 w-40" />
          <Skeleton className="mt-4 h-4 w-16" />
          <Skeleton className="mt-1 h-5 w-40" />
        </Card>
      </div>
      <Card title={<CardTitle>Recent games</CardTitle>} className={`flex min-w-0 flex-col md:col-span-2 ${CARD_FILL}`}>
        <SkeletonRows className="flex-1" />
      </Card>
    </div>
  );
}

/** One line of the leaderboard: the rank, the player, their record and, for a friend, the menu
 *  that removes them. The whole line is a link to the player's profile. `alone` is a player with
 *  no friends yet: one line is not a ranking, so it has no rank, and no gap kept for a menu. */
function PlayerRow({
  player,
  now,
  busy,
  alone,
  onRemove,
}: {
  player: RankedPlayer;
  now: number;
  busy: boolean;
  alone: boolean;
  /** Called with the control that was used, to know where keyboard focus should go afterwards. */
  onRemove: (control: HTMLElement) => void;
}) {
  const { user, pb, last_played_at: last, rank, isMe } = player;
  return (
    <div className="relative -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors duration-150 hover:bg-bg">
      {!alone && (
        <span className="nums w-5 shrink-0 text-center text-sm text-muted">
          <span className="sr-only">Rank </span>
          {rank ?? "–"}
        </span>
      )}
      <Avatar user={user} size={28} />
      {/* The link's ::after covers the line, so a click anywhere on it opens the profile. */}
      <Link
        href={`/u/${user.username}`}
        title={last ? `Last played ${formatLocalDateTime(viewerLocal(last))}` : undefined}
        // The ring goes round the cover too, so focus marks the same shape as hover does.
        className="min-w-0 flex-1 after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-accent"
      >
        {/* The name gives way when there is no room; the tag after it never does. */}
        <span className="flex items-baseline gap-2 text-sm font-medium">
          <span className="truncate">{displayName(user)}</span>
          {isMe && <span className="shrink-0 text-xs font-normal text-muted">You</span>}
        </span>
        <span className="block truncate text-xs text-muted">{last ? `active ${formatAgo(last, now)}` : "hasn't played yet"}</span>
      </Link>
      <span className="nums text-lg font-medium">{pb ?? "–"}</span>
      {/* The player's own line has no menu; a gap the width of the menu button keeps its record
          in line with the others. */}
      {!isMe ? (
        <FriendMenu username={user.username} busy={busy} onRemove={onRemove} />
      ) : (
        !alone && <span className="w-8 shrink-0" aria-hidden="true" />
      )}
    </div>
  );
}

// A square icon button in a line of a list, a little larger where it is pressed with a finger.
const ICON_BUTTON = "w-7 shrink-0 justify-center px-0 pointer-coarse:h-9 pointer-coarse:w-9";

/** A card's title on a line as tall as the search field, so the cards' titles sit level. */
function CardTitle({ children }: { children: string }) {
  return <span className="sm:flex sm:h-9 sm:items-center">{children}</span>;
}

/** When a request was sent ("5 min ago", or the date once it is old), with the exact time on hover. */
function RequestedAt({ moment, now }: { moment: string; now: number }) {
  return <span title={formatLocalDateTime(viewerLocal(moment))}>{formatWhen(moment, now)}</span>;
}

/** One direction of the friend requests: a small heading with the count, then the requests or a
 *  line saying there are none. */
function RequestList({ title, count, empty, children }: { title: string; count: number; empty: string; children: ReactNode }) {
  return (
    <section className="mt-4 first:mt-0">
      <h3 className="text-xs font-medium text-muted">
        {title}
        {/* The dot is outside the mono digits, which would set it wider than everywhere else. */}
        {count > 0 && <span className="font-normal"> · <span className="nums">{count}</span></span>}
      </h3>
      {count === 0 ? <p className="mt-1 text-sm text-muted">{empty}</p> : <ul className="-mb-2.5">{children}</ul>}
    </section>
  );
}

/** The player ranked among their friends, requests in both directions (with the field that finds
 *  new friends), and the friends' recent ranked games. */
function OwnFriends() {
  const friends = useFriends();
  const { accept, remove } = useFriendActions();
  const busy = accept.isPending || remove.isPending;
  // One reading of the clock for the whole list, so two rows never disagree about "now".
  const [now] = useState(() => Date.now());

  // A row whose control was just used goes away (accepted, declined, cancelled, removed), and
  // keyboard focus with it. It is put on that card's heading, so the next Tab carries on from
  // there, not from the top of the page.
  const acted = useRef<HTMLElement | null>(null);
  const from = (control: HTMLElement) => {
    acted.current = control.closest("section");
  };
  const rows = friends.data ? [friends.data.friends, friends.data.incoming, friends.data.outgoing].map((all) => all.length).join() : "";
  useEffect(() => {
    const heading = acted.current?.querySelector("h2");
    acted.current = null;
    if (!heading || (document.activeElement && document.activeElement !== document.body)) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [rows]);

  if (friends.isPending) return <ProfileFriendsSkeleton />;
  if (friends.isError) {
    return (
      <div className="flex flex-col items-center">
        <ErrorNote>{errorMessage(friends.error)}</ErrorNote>
        <Button onClick={() => friends.refetch()} disabled={friends.isFetching}>
          Try again
        </Button>
      </div>
    );
  }
  const { me, friends: list, incoming, outgoing } = friends.data;

  return (
    // min-w-0: a grid column is otherwise as wide as its longest name, and pushes past the screen.
    // The cards on the left are as tall as what is in them; only the feed is long (it ends where
    // the window does, see FriendFeed). Neither column stretches the other.
    <div className="grid gap-4 md:grid-cols-5">
      <div className="flex min-w-0 flex-col gap-4 md:col-span-3 md:self-start">
        <Card title={<CardTitle>Friend leaderboard</CardTitle>}>
          <ol className="-my-2">
            {rankPlayers(me, list).map((player) => (
              <li key={player.user.username}>
                <PlayerRow
                  player={player}
                  now={now}
                  busy={busy}
                  alone={list.length === 0}
                  onRemove={(control) => {
                    from(control);
                    remove.mutate(player.user.username);
                  }}
                />
              </li>
            ))}
          </ol>
          {/* With nobody to compare with yet, the next line of the board is the way to add someone. */}
          {list.length === 0 && (
            <button
              type="button"
              onClick={() => document.getElementById("find-player")?.focus()}
              className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border text-sm text-muted transition-colors duration-150 hover:border-muted hover:text-text"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="M7 2.5v9M2.5 7h9" />
              </svg>
              Add a friend to compare
            </button>
          )}
        </Card>

        {/* Always here, requests or not: it is also where new friends are searched for. */}
        <Card title={<CardTitle>Friend requests</CardTitle>} aside={<FindPlayers />}>
          {/* In a box of their own: "first" below then means the first list, not the card's heading. */}
          <div>
            <RequestList title="Incoming" count={incoming.length} empty="No incoming requests">
              {incoming.map(({ user, requested_at }) => (
                <li key={user.username} className="flex items-center justify-between gap-2 py-2.5">
                  <UserLink user={user} sub={<RequestedAt moment={requested_at} now={now} />} />
                  {/* Two small icons, not full buttons: a tinted check to accept, a cross to decline.
                      Larger and further apart where they are pressed with a finger. */}
                  <span className="flex shrink-0 items-center gap-1 pointer-coarse:gap-3">
                    <button
                      type="button"
                      aria-label={`Accept ${user.username}'s friend request`}
                      title="Accept"
                      disabled={busy}
                      onClick={(event) => {
                        from(event.currentTarget);
                        accept.mutate(user.username);
                      }}
                      className={`${COMPACT_ACCENT} ${ICON_BUTTON} bg-accent/10 hover:bg-accent/20`}
                    >
                      <CheckIcon />
                    </button>
                    <button
                      type="button"
                      aria-label={`Decline ${user.username}'s friend request`}
                      title="Decline"
                      disabled={busy}
                      onClick={(event) => {
                        from(event.currentTarget);
                        remove.mutate(user.username);
                      }}
                      className={`${COMPACT_QUIET} ${ICON_BUTTON}`}
                    >
                      <CrossIcon />
                    </button>
                  </span>
                </li>
              ))}
            </RequestList>
            <RequestList title="Outgoing" count={outgoing.length} empty="No outgoing requests">
              {outgoing.map(({ user, requested_at }) => (
                <li key={user.username} className="flex items-center justify-between gap-2 py-2.5">
                  <UserLink user={user} sub={<RequestedAt moment={requested_at} now={now} />} />
                  <button
                    type="button"
                    aria-label={`Cancel the request to ${user.username}`}
                    title="Cancel request"
                    disabled={busy}
                    onClick={(event) => {
                      from(event.currentTarget);
                      remove.mutate(user.username);
                    }}
                    className={`${COMPACT_QUIET} ${ICON_BUTTON}`}
                  >
                    <CrossIcon />
                  </button>
                </li>
              ))}
            </RequestList>
          </div>
        </Card>
      </div>

      <FriendFeed
        title={<CardTitle>Recent games</CardTitle>}
        className="min-w-0 md:col-span-2"
        records={Object.fromEntries(list.map((friend) => [friend.user.username, friend.pb]))}
      />
    </div>
  );
}
