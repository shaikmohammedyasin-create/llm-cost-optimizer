// Best-effort per-IP rate limiter. In-memory means it is per server instance;
// treat it as abuse mitigation, not a hard quota.
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  ip: string,
  limit = 20,
  windowMs = 60_000,
  now = Date.now(),
): { ok: boolean; remaining: number } {
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  if (entry.count >= limit) return { ok: false, remaining: 0 };
  entry.count += 1;
  return { ok: true, remaining: limit - entry.count };
}

/** Test-only: clears all counters so tests don't leak state between cases. */
export function resetRateLimits(): void {
  hits.clear();
}
