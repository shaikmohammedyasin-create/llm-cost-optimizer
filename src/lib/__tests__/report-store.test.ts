import { describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { rm } from "node:fs/promises";
import { createReport, getReport, isUuid, toPublicReport } from "@/lib/report-store";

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

describe("local fallback store", () => {
  it("keeps every report under concurrent writes", async () => {
    const saved = {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      key: process.env.SUPABASE_SERVICE_ROLE_KEY,
      vercel: process.env.VERCEL,
    };
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.VERCEL = "1";
    const file = path.join(os.tmpdir(), "squeeze-reports.json");
    await rm(file, { force: true });
    try {
      const input = {
        email: null,
        companyName: null,
        role: null,
        monthlySpendBand: null,
        workload: { lines: [] },
        result: {},
        notes: [],
      } as unknown as Parameters<typeof createReport>[0];
      const created = await Promise.all(Array.from({ length: 10 }, () => createReport(input)));
      expect(new Set(created.map((c) => c.id)).size).toBe(10);
      for (const report of created) {
        expect(await getReport(report.id)).not.toBeNull();
      }
    } finally {
      if (saved.url === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      else process.env.NEXT_PUBLIC_SUPABASE_URL = saved.url;
      if (saved.key === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = saved.key;
      if (saved.vercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = saved.vercel;
      await rm(file, { force: true });
    }
  });
});
