"use client";

import { useAuth } from "@clerk/nextjs";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, api } from "@/lib/api";
import { useMe } from "@/lib/hooks";
import { claimPendingGames, onLateEvent, retryQueuedFinishes } from "@/lib/pending";
import type { Me } from "@/lib/types";
import { Toaster } from "@/components/ui/sonner";
import { useToast } from "./Toasts";

const FALLBACK_TIMEZONE = "America/New_York";

/** Keeps the player's timezone on the server the same as this browser's: set on first sign-in,
 *  and updated when the browser's zone changes (a move, a trip). There is no picker. Only games
 *  saved from then on use the new zone; a saved game keeps the local date it was given. */
function TimezoneSync() {
  const { me } = useMe();
  const queryClient = useQueryClient();
  // Who the zone was last sent for and what it was, so one the server refuses is not sent again
  // with every render. Per player: someone else can sign in on this tab without a reload.
  const sent = useRef<string | null>(null);
  const userId = me?.id;
  const stored = me?.timezone;
  const isSet = me?.timezone_set;

  useEffect(() => {
    if (stored === undefined) return; // not signed in, or not loaded yet
    const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const attempt = `${userId} ${browserZone}`;
    if ((isSet && browserZone === stored) || sent.current === attempt) return;
    sent.current = attempt;
    const send = (timezone: string) => api<Me>("/me", { method: "PATCH", body: { timezone } });
    send(browserZone)
      .catch((error) => {
        // A zone the server does not know: a new player must still get one; anyone else keeps theirs.
        if (error instanceof ApiError && error.status === 422 && !isSet) return send(FALLBACK_TIMEZONE);
      })
      .then((updated) => {
        // Unless someone else has signed in meanwhile: the answer is about the player it was sent for.
        if (updated && queryClient.getQueryData<Me>(["me"])?.id === updated.id) queryClient.setQueryData(["me"], updated);
      })
      .catch(() => {});
  }, [userId, stored, isSet, queryClient]);

  return null;
}

/** What is cached was fetched for whoever was signed in at the time: "is this your profile",
 *  your friends, your requests. When that changes on this tab (signing out, or someone else
 *  signing in) all of it is dropped and fetched again, so the next person never sees it. */
function SessionCache() {
  const { isLoaded, userId } = useAuth();
  const queryClient = useQueryClient();
  const last = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!isLoaded) return;
    const current = userId ?? null;
    if (last.current !== undefined && last.current !== current) void queryClient.resetQueries();
    last.current = current;
  }, [isLoaded, userId, queryClient]);
  return null;
}

/** Finishes what an earlier visit could not: queued saves and the guest games waiting to be claimed. */
function PendingSync() {
  const { me } = useMe();
  const signedIn = me !== undefined;
  const toast = useToast();
  const queryClient = useQueryClient();

  useEffect(
    () =>
      onLateEvent(({ outcome, source }) => {
        if (source === "claim") return; // claims are reported together, below
        if (outcome.state === "saved") {
          toast(`Saved your game (score ${outcome.result.score})`);
          void queryClient.invalidateQueries();
        } else if (outcome.state === "rejected") {
          toast(`A game couldn't be saved: ${outcome.message}`, "error");
        }
      }),
    [toast, queryClient],
  );

  useEffect(() => {
    void retryQueuedFinishes();
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    void claimPendingGames().then(({ saved, failed }) => {
      if (saved.length === 1) toast(`Saved your score of ${saved[0].score} to your account`);
      else if (saved.length > 1) toast(`Saved ${saved.length} games to your account`);
      if (saved.length > 0) void queryClient.invalidateQueries();
      if (failed.length === 1) toast(`A game couldn't be saved: ${failed[0]}`, "error");
      else if (failed.length > 1) toast(`${failed.length} games couldn't be saved: ${failed[0]}`, "error");
    });
  }, [signedIn, toast, queryClient]);

  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (count, error) => !(error instanceof ApiError) && count < 2,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <SessionCache />
      <TimezoneSync />
      <PendingSync />
      {children}
      {/* The toasts: bottom centre, three at most, five seconds each (components/ui/sonner.tsx). */}
      <Toaster />
    </QueryClientProvider>
  );
}
