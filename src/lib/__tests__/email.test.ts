import { describe, expect, it, vi, beforeEach } from "vitest";
import { escapeHtml, sendReportEmail } from "@/lib/email";

vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: vi.fn().mockRejectedValue(new Error("ECONNRESET: internal transport detail")),
    };
  },
}));

const ENV_NAMES = ["RESEND_API_KEY", "EMAIL_FROM", "OPENAI_API_KEY", "SUPABASE_SERVICE_ROLE_KEY"];

describe("escapeHtml", () => {
  it("escapes HTML metacharacters", () => {
    expect(escapeHtml(`<script>alert("x&y")</script>'`)).toBe(
      "&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;&#39;",
    );
  });

  it("leaves plain text untouched", () => {
    expect(escapeHtml("Open your report at https://example.com/r/abc")).toBe(
      "Open your report at https://example.com/r/abc",
    );
  });
});

describe("sendReportEmail", () => {
  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_FROM", "");
  });

  it("reports unsent without leaking env var names into the reason", async () => {
    const res = await sendReportEmail({
      to: "test@example.com",
      reportUrl: "http://localhost:3000/r/abc",
      baselineCents: 100000,
      optimisedCents: 50000,
      savingsCents: 50000,
    });
    expect(res.sent).toBe(false);
    const reason = res.reason ?? "";
    for (const name of ENV_NAMES) {
      expect(reason).not.toContain(name);
    }
    expect(reason.length).toBeGreaterThan(0);
  });

  it("reports a user-safe reason when sending fails, hiding internal error details", async () => {
    vi.stubEnv("RESEND_API_KEY", "test-key");
    const res = await sendReportEmail({
      to: "test@example.com",
      reportUrl: "http://localhost:3000/r/abc",
      baselineCents: 100000,
      optimisedCents: 50000,
      savingsCents: 50000,
    });
    expect(res.sent).toBe(false);
    const reason = res.reason ?? "";
    expect(reason).not.toContain("ECONNRESET");
    for (const name of ENV_NAMES) {
      expect(reason).not.toContain(name);
    }
    expect(reason.length).toBeGreaterThan(0);
  });
});
