"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import type { Friends } from "@/lib/types";
import { Button } from "./Button";
import { useToast } from "./Toasts";

export function useFriends(enabled = true) {
  return useQuery({ queryKey: ["friends"], queryFn: () => api<Friends>("/friends"), enabled });
}

/** Friend actions keyed by username; each refreshes everything friendship can unlock. */
export function useFriendActions() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const options = {
    // Not returned: the action is finished when the server has answered. Waiting for every list
    // to reload as well would keep the buttons busy and hold back whatever runs afterwards.
    onSuccess: () => {
      void queryClient.invalidateQueries();
    },
    onError: (error: unknown) => toast(errorMessage(error), "error"),
  };
  const request = useMutation({
    mutationFn: (username: string) =>
      api<{ status: "pending" | "accepted" }>("/friends/requests", { method: "POST", body: { username } }),
    ...options,
  });
  const accept = useMutation({
    mutationFn: (username: string) => api(`/friends/requests/${encodeURIComponent(username)}/accept`, { method: "POST" }),
    ...options,
  });
  const remove = useMutation({
    mutationFn: (username: string) => api(`/friends/${encodeURIComponent(username)}`, { method: "DELETE" }),
    ...options,
  });
  return { request, accept, remove };
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
      <path d="M7 2.5v9M2.5 7h9" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m2.5 7.5 3 3 6-7" />
    </svg>
  );
}

/** A person with a tick beside them: already a friend. */
function FriendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="6" cy="5.25" r="2.5" />
      <path d="M1.5 13.5c.5-2.3 2.3-3.75 4.5-3.75s4 1.45 4.5 3.75" />
      <path d="m10.75 6.5 1.5 1.5 2.5-3" />
    </svg>
  );
}

// The compact form: a small word in the accent colour (or grey, to take something back), for a
// row of a list where a full button would outweigh the name beside it.
const COMPACT = "inline-flex h-7 items-center gap-1 rounded-md px-2 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50";
export const COMPACT_ACCENT = `${COMPACT} text-accent-ink hover:bg-accent/10`;
export const COMPACT_QUIET = `${COMPACT} text-muted hover:bg-border/40 hover:text-text`;

/** The one friendship action that makes sense for this user right now. `compact` is the small
 *  form used in the search results; `onRequested` runs once a request to this player has gone out. */
export function FriendButton({ username, compact = false, onRequested }: { username: string; compact?: boolean; onRequested?: () => void }) {
  const friends = useFriends();
  const { request, accept, remove } = useFriendActions();
  if (!friends.data) return null;

  const has = (list: { user: { username: string } }[]) => list.some((entry) => entry.user.username === username);
  if (has(friends.data.friends)) {
    return (
      <span className={`inline-flex items-center gap-1.5 text-sm text-muted ${compact ? "h-7 px-2" : "h-10"}`}>
        <FriendIcon />
        Friend
      </span>
    );
  }
  if (has(friends.data.incoming)) {
    return compact ? (
      <button type="button" aria-label={`Accept ${username}'s friend request`} disabled={accept.isPending} onClick={() => accept.mutate(username)} className={COMPACT_ACCENT}>
        <CheckIcon />
        Accept
      </button>
    ) : (
      <Button variant="accent" disabled={accept.isPending} onClick={() => accept.mutate(username)}>
        <CheckIcon />
        Accept friend request
      </Button>
    );
  }
  if (has(friends.data.outgoing)) {
    return compact ? (
      <button type="button" aria-label={`Cancel the request to ${username}`} disabled={remove.isPending} onClick={() => remove.mutate(username)} className={COMPACT_QUIET}>
        Cancel
      </button>
    ) : (
      <Button disabled={remove.isPending} onClick={() => remove.mutate(username)}>
        Cancel request
      </Button>
    );
  }
  return compact ? (
    <button type="button" aria-label={`Add ${username} as a friend`} disabled={request.isPending} onClick={() => request.mutate(username, { onSuccess: onRequested })} className={COMPACT_ACCENT}>
      <PlusIcon />
      Add
    </button>
  ) : (
    <Button variant="accent" disabled={request.isPending} onClick={() => request.mutate(username, { onSuccess: onRequested })}>
      <PlusIcon />
      Add friend
    </Button>
  );
}
