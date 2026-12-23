import { describe, expect, it } from "vitest";
import { isUuid, toPublicReport } from "@/lib/report-store";

describe("report id validation", () => {
  it("accepts UUIDs and rejects anything else", () => {
    expect(isUuid("3f2b8c1e-9d4a-4b6f-8e2a-1c5d7f9b0a3e")).toBe(true);
    expect(isUuid("r1")).toBe(false);
    expect(isUuid("")).toBe(false);
    expect(isUuid("../etc/passwd")).toBe(false);
    expect(isUuid("3f2b8c1e9d4a4b6f8e2a1c5d7f9b0a3e")).toBe(false);
  });
});

describe("report PII stripping", () => {
  it("removes email, companyName, role, and spend band from public report", () => {
    const pub = toPublicReport({
      id: "r1",
      createdAt: "2026-12-20T00:00:00.000Z",
      email: "person@example.com",
      companyName: "SecretCo",
      role: "Founder",
      monthlySpendBand: "1000_10000",
      workload: { lines: [] },
      result: { baselineCents: 0 },
      notes: [],
    });
    expect((pub as Record<string, unknown>).email).toBeUndefined();
    expect((pub as Record<string, unknown>).companyName).toBeUndefined();
    expect((pub as Record<string, unknown>).role).toBeUndefined();
    expect((pub as Record<string, unknown>).monthlySpendBand).toBeUndefined();
    expect(pub.id).toBe("r1");
    expect(pub.createdAt).toBe("2026-12-20T00:00:00.000Z");
  });
});
