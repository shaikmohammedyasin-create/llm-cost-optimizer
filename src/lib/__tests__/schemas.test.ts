import { describe, expect, it } from "vitest";

import { IntakeResponseSchema, WorkloadInputSchema, WorkloadLineInputSchema } from "@/lib/schemas";

describe("LLM intake output schema validation", () => {
  it("accepts valid intake JSON with inferred/stated field marking", () => {
    const payload = {
      lines: [
        {
          line: {
            label: "Support bot",
            taskType: "chat",
            qualityRequirement: "good_enough_is_fine",
            modelId: "gpt-6.3-astra",
            requestsPerMonth: 100000,
            avgInputTokens: 12,
            avgOutputTokens: 3,
            inputTokensPerMonth: 1200000,
            outputTokensPerMonth: 300000,
            cacheHitRatePct: 40,
            easySharePct: 25,
            batchSharePct: 10,
          },
          sources: {
            label: "stated",
            taskType: "stated",
            qualityRequirement: "inferred",
            modelId: "inferred",
            requestsPerMonth: "stated",
            avgInputTokens: "inferred",
            avgOutputTokens: "inferred",
            inputTokensPerMonth: "inferred",
            outputTokensPerMonth: "inferred",
            cacheHitRatePct: "inferred",
            easySharePct: "stated",
            batchSharePct: "inferred",
          },
        },
      ],
      notes: ["Model inferred from 'GPT-4 class' mention; token counts estimated."],
    };

    const parsed = IntakeResponseSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.lines[0].sources.modelId).toBe("inferred");
      expect(parsed.data.lines[0].sources.easySharePct).toBe("stated");
      expect(parsed.data.lines[0].line.inputTokensPerMonth).toBe(1200000);
      expect(parsed.data.lines[0].line.taskType).toBe("chat");
      expect(parsed.data.lines[0].line.qualityRequirement).toBe("good_enough_is_fine");
    }
  });

  it("rejects malformed/hallucinated/out-of-range intake JSON", () => {
    const bad = {
      lines: [
        {
          line: {
            label: "Hallucinated",
            taskType: "nope",
            qualityRequirement: "maybe",
            modelId: "gpt-999-ultra",
            inputTokensPerMonth: -500,
            outputTokensPerMonth: 10.5,
            cacheHitRatePct: 140,
            easySharePct: -1,
            batchSharePct: 999,
          },
          sources: {
            label: "guessed",
            taskType: "guessed",
            qualityRequirement: "guessed",
            modelId: "inferred",
            inputTokensPerMonth: "inferred",
            outputTokensPerMonth: "inferred",
            cacheHitRatePct: "inferred",
            easySharePct: "stated",
            batchSharePct: "inferred",
          },
        },
      ],
      notes: [],
    };

    const parsed = IntakeResponseSchema.safeParse(bad);
    expect(parsed.success).toBe(false);
  });

  it("rejects missing required fields (fallback trigger case)", () => {
    const malformed = { lines: [{ line: { label: "x" } }] };
    expect(IntakeResponseSchema.safeParse(malformed).success).toBe(false);
  });
});

describe("WorkloadInputSchema", () => {
  const line = {
    label: "ok",
    taskType: "chat",
    qualityRequirement: "good_enough_is_fine",
    modelId: "gpt-6.3-astra",
    inputTokensPerMonth: 100,
    outputTokensPerMonth: 0,
    cacheHitRatePct: 0,
    easySharePct: 0,
    batchSharePct: 0,
  } as const;
  const settings = { downgrade: true, routing: true, caching: true, batch: false, meterlineDiscountPct: 0 };

  it("caps workloads at 6 lines", () => {
    expect(WorkloadInputSchema.safeParse({ lines: Array.from({ length: 6 }, () => line), settings }).success).toBe(true);
    expect(WorkloadInputSchema.safeParse({ lines: Array.from({ length: 7 }, () => line), settings }).success).toBe(false);
  });
});

describe("WorkloadLineInputSchema", () => {
  it("enforces integer token counts and 0-100 percentages", () => {
    expect(
      WorkloadLineInputSchema.safeParse({
        label: "ok",
        taskType: "chat",
        qualityRequirement: "good_enough_is_fine",
        modelId: "gpt-6.3-astra",
        inputTokensPerMonth: 1.2,
        outputTokensPerMonth: 0,
        cacheHitRatePct: 0,
        easySharePct: 0,
        batchSharePct: 0,
      }).success,
    ).toBe(false);

    expect(
      WorkloadLineInputSchema.safeParse({
        label: "ok",
        taskType: "chat",
        qualityRequirement: "good_enough_is_fine",
        modelId: "gpt-6.3-astra",
        inputTokensPerMonth: 100,
        outputTokensPerMonth: 0,
        cacheHitRatePct: 101,
        easySharePct: 0,
        batchSharePct: 0,
      }).success,
    ).toBe(false);
  });
});
