import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import mongoose from "mongoose";
import { ScoringError } from "./scoring";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (data: unknown, init?: ResponseInit & { cache?: string }) => {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", init?.cache ?? "no-store");
  return NextResponse.json(data, { ...init, headers });
};

/** Short shared-cache window for public live data: CDN absorbs match-day spikes. */
export const LIVE_CACHE = "public, s-maxage=3, stale-while-revalidate=10";
export const SLOW_CACHE = "public, s-maxage=30, stale-while-revalidate=120";

export function errorResponse(err: unknown) {
  if (err instanceof HttpError || err instanceof ScoringError) {
    return json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return json({ error: `${first.path.join(".") || "input"}: ${first.message}`, issues: err.issues }, { status: 400 });
  }
  if (err instanceof mongoose.Error.CastError) return json({ error: "Invalid id" }, { status: 400 });
  if (typeof err === "object" && err && (err as { code?: number }).code === 11000)
    return json({ error: "That name is already taken." }, { status: 409 });
  console.error(err);
  return json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

/** Wrap a route handler so thrown errors become clean JSON responses. */
export function route<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      unstable_rethrow(err); // let Next.js internal control-flow errors (prerender bailouts) through
      return errorResponse(err);
    }
  };
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/**
 * Best-effort in-memory rate limiter (per serverless instance).
 * OTP endpoints additionally enforce a database cooldown, which holds across instances.
 */
const buckets = new Map<string, { count: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return;
  }
  b.count += 1;
  if (b.count > limit) throw new HttpError(429, "Too many requests. Please slow down.");
}
