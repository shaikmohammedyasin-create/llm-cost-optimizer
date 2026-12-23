import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import os from "node:os";
import path from "node:path";
import { mkdir, rm, writeFile } from "node:fs/promises";

import { runIntake } from "@/lib/intake-runner";
import { canSpend, fallbackIntake, rateLimit } from "@/lib/intake";

const originalFetch = global.fetch;
const ledgerFile = path.join(os.tmpdir(), "squeeze-llm-spend-ledger.json");

describe("intake runner", () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    delete process.env.GROQ_API_KEY;
    process.env.INTAKE_DAILY_SPEND_CAP_USD = "5";
    await rm(ledgerFile, { force: true });
  });
  afterEach(async () => {
    global.fetch = originalFetch;
    await rm(ledgerFile, { force: true });
  });

  it("falls back when GROQ_API_KEY is not set", async () => {
    const res = await runIntake("We use Claude Sonnet for 2M input tokens/month", "1.2.3.4");
    expect(res.mode).toBe("fallback");
    expect(res.data.lines.length).toBeGreaterThan(0);
    expect(res.data.lines[0].sources.modelId).toBeDefined();
    expect(res.reason).toMatch(/AI intake is currently unavailable/i);
  });

  it("returns schema-validated LLM output when model responds with valid JSON", async () => {
    process.env.GROQ_API_KEY = "test";
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              lines: [{
                line: { label: "Chat", taskType: "chat", qualityRequirement: "good_enough_is_fine", modelId: "gpt-6.2-sol", requestsPerMonth: 1000, avgInputTokens: 1, avgOutputTokens: 1, inputTokensPerMonth: 1000, outputTokensPerMonth: 200, cacheHitRatePct: 10, easySharePct: 20, batchSharePct: 0 },
                sources: { label: "stated", taskType: "stated", qualityRequirement: "inferred", modelId: "stated", requestsPerMonth: "stated", avgInputTokens: "inferred", avgOutputTokens: "inferred", inputTokensPerMonth: "stated", outputTokensPerMonth: "inferred", cacheHitRatePct: "inferred", easySharePct: "inferred", batchSharePct: "inferred" }
              }],
              notes: ["ok"]
            })
          }
        }]
      }),
    }) as unknown as typeof fetch;

    const res = await runIntake("Use gpt-6.2-sol for 1000 input tokens", "2.2.2.2");
    expect(res.mode).toBe("llm");
    expect(res.data.lines[0].line.modelId).toBe("gpt-6.2-sol");
    expect(res.data.lines[0].sources.outputTokensPerMonth).toBe("inferred");
  });

  it("falls back when LLM returns invalid JSON", async () => {
    process.env.GROQ_API_KEY = "test";
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: "not json" } }] }),
    }) as unknown as typeof fetch;

    const res = await runIntake("something", "3.3.3.3");
    expect(res.mode).toBe("fallback");
    expect(res.reason).toMatch(/unusable response/i);
  });

  it("falls back when LLM output fails schema validation", async () => {
    process.env.GROQ_API_KEY = "test";
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: JSON.stringify({ lines: [{ nope: true }] }) } }] }),
    }) as unknown as typeof fetch;

    const res = await runIntake("something", "4.4.4.4");
    expect(res.mode).toBe("fallback");
    expect(res.reason).toMatch(/unusable response/i);
  });

  it("retries once when the first model response is unusable", async () => {
    process.env.GROQ_API_KEY = "test";
    const valid = JSON.stringify({
      lines: [{
        line: { label: "Chat", taskType: "chat", qualityRequirement: "good_enough_is_fine", modelId: "gpt-6.2-sol", requestsPerMonth: 1000, avgInputTokens: 1, avgOutputTokens: 1, inputTokensPerMonth: 1000, outputTokensPerMonth: 200, cacheHitRatePct: 10, easySharePct: 20, batchSharePct: 0 },
        sources: { label: "stated", taskType: "stated", qualityRequirement: "inferred", modelId: "stated", requestsPerMonth: "stated", avgInputTokens: "inferred", avgOutputTokens: "inferred", inputTokensPerMonth: "stated", outputTokensPerMonth: "inferred", cacheHitRatePct: "inferred", easySharePct: "inferred", batchSharePct: "inferred" }
      }],
      notes: ["retry ok"]
    });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ choices: [{ message: { content: "not json" } }] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ choices: [{ message: { content: valid } }] }) });
    global.fetch = fetchMock as unknown as typeof fetch;

    const res = await runIntake("Use gpt-6.2-sol for 1000 input tokens", "7.7.7.7");
    expect(res.mode).toBe("llm");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("accepts JSON wrapped in a markdown code fence", async () => {
    process.env.GROQ_API_KEY = "test";
    const valid = {
      lines: [{
        line: { label: "Chat", taskType: "chat", qualityRequirement: "good_enough_is_fine", modelId: "gpt-6.2-sol", requestsPerMonth: 1000, avgInputTokens: 1, avgOutputTokens: 1, inputTokensPerMonth: 1000, outputTokensPerMonth: 200, cacheHitRatePct: 10, easySharePct: 20, batchSharePct: 0 },
        sources: { label: "stated", taskType: "stated", qualityRequirement: "inferred", modelId: "stated", requestsPerMonth: "stated", avgInputTokens: "inferred", avgOutputTokens: "inferred", inputTokensPerMonth: "stated", outputTokensPerMonth: "inferred", cacheHitRatePct: "inferred", easySharePct: "inferred", batchSharePct: "inferred" }
      }],
      notes: []
    };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: "```json\n" + JSON.stringify(valid) + "\n```" } }] }),
    }) as unknown as typeof fetch;

    const res = await runIntake("Use gpt-6.2-sol", "8.8.8.8");
    expect(res.mode).toBe("llm");
  });

  it("falls back on timeout/abort", async () => {
    process.env.GROQ_API_KEY = "test";
    global.fetch = vi.fn().mockRejectedValue(Object.assign(new Error("aborted"), { name: "AbortError" })) as unknown as typeof fetch;
    const res = await runIntake("something", "5.5.5.5");
    expect(res.mode).toBe("fallback");
    expect(res.reason).toMatch(/timed out/i);
  });

  it("falls back when daily spend cap is reached (over-cap)", async () => {
    process.env.GROQ_API_KEY = "test";
    const today = new Date().toISOString().slice(0, 10);
    await mkdir(path.dirname(ledgerFile), { recursive: true });
    await writeFile(ledgerFile, JSON.stringify({ date: today, spentUsd: 5 }), "utf8");
    const res = await runIntake("We use GPT for 1M tokens", "6.6.6.6");
    expect(res.mode).toBe("fallback");
    expect(res.reason).toMatch(/limit reached/i);
  });
});

describe("intake helpers", () => {
  it("fallbackIntake marks unknown fields as inferred and parses token hint", () => {
    const out = fallbackIntake("We run Gemini with 2 million tokens per month");
    expect(out.lines[0].line.modelId).toBe("gemini-3.8-flash");
    expect(out.lines[0].sources.modelId).toBe("stated");
    expect(out.lines[0].line.inputTokensPerMonth).toBe(2_000_000);
    expect(out.lines[0].sources.inputTokensPerMonth).toBe("stated");
    expect(out.lines[0].sources.cacheHitRatePct).toBe("inferred");
  });

  it("rateLimit blocks after limit", () => {
    const ip = "9.9.9.9";
    let last = { ok: true, remaining: 0 };
    for (let i = 0; i < 3; i++) last = rateLimit(ip, 2, 60_000);
    expect(last.ok).toBe(false);
  });

  it("canSpend respects ledger", async () => {
    await rm(ledgerFile, { force: true });
    const ok = await canSpend(1);
    expect(ok.ok).toBe(true);
  });
});
