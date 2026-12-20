import { describe, expect, it } from "vitest";
import { toPublicReport } from "@/lib/report-store";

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
