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
    ...rest,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...rest.headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}

const fetcher = <T,>(url: string) => api<T>(url);

const isLive = (m?: MatchJSON) => m?.status === "live" || m?.status === "innings_break";

/** Live-aware polling: fast while a match is live, slow otherwise, paused in background tabs. */
export function useMatches(status?: string, opts: SWRConfiguration = {}) {
  const key = `/api/matches${status ? `?status=${status}` : ""}`;
  return useSWR<{ matches: MatchJSON[] }>(key, fetcher, {
    refreshInterval: (data) => (data?.matches.some(isLive) ? 5000 : 30000),
    revalidateOnFocus: true,
    keepPreviousData: true,
    ...opts,
  });
}

export function useMatch(id?: string) {
  return useSWR<{ match: MatchJSON }>(id ? `/api/matches/${id}` : null, fetcher, {
    refreshInterval: (data) => (isLive(data?.match) ? 4000 : 60000),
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

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}
