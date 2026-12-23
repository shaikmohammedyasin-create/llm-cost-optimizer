import { describe, expect, it, beforeEach } from "vitest";
import { rateLimit, resetRateLimits } from "@/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(() => resetRateLimits());

  it("allows requests up to the limit then blocks", () => {
    const t0 = 1_000_000;
    expect(rateLimit("ip-a", 2, 60_000, t0).ok).toBe(true);
    expect(rateLimit("ip-a", 2, 60_000, t0).ok).toBe(true);
    const blocked = rateLimit("ip-a", 2, 60_000, t0);
    expect(blocked.ok).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("tracks each key independently", () => {
    const t0 = 1_000_000;
    expect(rateLimit("ip-a", 1, 60_000, t0).ok).toBe(true);
    expect(rateLimit("ip-b", 1, 60_000, t0).ok).toBe(true);
    expect(rateLimit("ip-a", 1, 60_000, t0).ok).toBe(false);
  });

  it("resets after the window elapses", () => {
    const t0 = 1_000_000;
    expect(rateLimit("ip-a", 1, 60_000, t0).ok).toBe(true);
    expect(rateLimit("ip-a", 1, 60_000, t0 + 59_999).ok).toBe(false);
    expect(rateLimit("ip-a", 1, 60_000, t0 + 60_001).ok).toBe(true);
  });
});
