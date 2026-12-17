"use client";
import useSWR, { type SWRConfiguration } from "swr";
import type { MatchJSON, TeamJSON, TournamentStats } from "./types";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, init: Omit<RequestInit, "body"> & { token?: string | null; body?: unknown } = {}): Promise<T> {
  const { token, body, ...rest } = init;
  const res = await fetch(url, {
    cache: "no-store", // never let the browser serve a stale score
    ...rest,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...rest.headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string } | null)?.error || `Request failed (${res.status})`);
  // A 200 with an empty / non-JSON body (proxy hiccup) must surface as a normal, retryable error - never as undefined data.
  if (data === null || typeof data !== "object") throw new ApiError(502, "Unexpected response from the server. Retrying...");
  return data as T;
}

const fetcher = <T,>(url: string) => api<T>(url);

const isLive = (m?: MatchJSON) => m?.status === "live" || m?.status === "innings_break";

/** Number of score/match writes currently in flight. Polling is paused while this is > 0 so a background refetch can never race a save. */
let pendingWrites = 0;
export async function trackWrite<T>(fn: () => Promise<T>): Promise<T> {
  pendingWrites++;
  try {
    return await fn();
  } finally {
    pendingWrites--;
  }
}
const idle = () => pendingWrites === 0;

/** Newest copy of each match we have seen. A slower/stale poll response (CDN, in-flight request) can never overwrite a newer saved score. */
const newest = new Map<string, MatchJSON>();
export function rememberMatch(m: MatchJSON) {
  const k = newest.get(m._id);
  if (!k || !k.updatedAt || !m.updatedAt || m.updatedAt >= k.updatedAt) newest.set(m._id, m);
  return m;
}
function freshest(m: MatchJSON) {
  const k = newest.get(m._id);
  if (k?.updatedAt && m.updatedAt && m.updatedAt < k.updatedAt) return k;
  newest.set(m._id, m);
  return m;
}

const liveOpts: SWRConfiguration = { errorRetryCount: 5, errorRetryInterval: 3000, shouldRetryOnError: true, dedupingInterval: 1000 };

/** Live-aware polling: fast while a match is live, slow otherwise, paused in background tabs. */
export function useMatches(status?: string, opts: SWRConfiguration & { fresh?: boolean } = {}) {
  const { fresh, ...swr } = opts;
  const qs = [status ? `status=${status}` : "", fresh ? "fresh=1" : ""].filter(Boolean).join("&");
  const key = `/api/matches${qs ? `?${qs}` : ""}`;
  return useSWR<{ matches: MatchJSON[] }>(key, async (u: string) => {
    const r = await api<{ matches: MatchJSON[] }>(u);
    return { matches: (r.matches ?? []).map(freshest) };
  }, {
    ...liveOpts,
    refreshInterval: (data) => (!idle() ? 0 : data?.matches?.some(isLive) ? 5000 : 30000),
    revalidateOnFocus: true,
    keepPreviousData: true,
    ...swr,
  });
}

/** `fresh` (admin scoring) bypasses the CDN cache so the console always sees its own latest write. */
export function useMatch(id?: string, opts: { fresh?: boolean } = {}) {
  const key = id ? `/api/matches/${id}${opts.fresh ? "?fresh=1" : ""}` : null;
  return useSWR<{ match: MatchJSON }>(key, async (u: string) => {
    const r = await api<{ match: MatchJSON }>(u);
    if (!r.match) throw new ApiError(502, "Unexpected response from the server. Retrying...");
    return { match: freshest(r.match) };
  }, {
    ...liveOpts,
    refreshInterval: (data) => (!idle() ? 0 : isLive(data?.match) ? (opts.fresh ? 3000 : 4000) : 60000),
    keepPreviousData: true,
  });
}

export function useTeams() {
  return useSWR<{ teams: TeamJSON[] }>("/api/teams", fetcher, { refreshInterval: 60000 });
}

export function useStats(minBalls: number) {
  return useSWR<TournamentStats>(`/api/stats?minBalls=${minBalls}`, fetcher, { refreshInterval: 20000, keepPreviousData: true });
}

export function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export { cn } from "./cn";
