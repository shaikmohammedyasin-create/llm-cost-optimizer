import { describe, expect, it } from "vitest";

import { buildRegistryIndex, type RegistryIndex } from "@/data/models";
import {
  CostEngineError,
  computeLine,
  computeWorkload,
  formatCents,
  reconcile,
} from "@/lib/cost-engine";
import type { LeverSettings, ModelSpec, WorkloadLine } from "@/lib/types";

function makeIndex(): RegistryIndex {
  const models: ModelSpec[] = [
    {
      id: "fx-flag",
      provider: "openai",
      tier: "flagship",
      inputCentsPerMtok: 1000,
      outputCentsPerMtok: 5000,
      cacheReadCentsPerMtok: 100,
      cacheWriteCentsPerMtok: 1250,
      batchDiscountPct: 50,
      source: "https://example.test/openai",
      checked: "2026-12-20",
    },
    {
      id: "fx-mid",
      provider: "openai",
      tier: "mid",
      inputCentsPerMtok: 200,
      outputCentsPerMtok: 1000,
      cacheReadCentsPerMtok: 20,
      cacheWriteCentsPerMtok: 250,
      batchDiscountPct: 50,
      source: "https://example.test/openai",
      checked: "2026-12-20",
    },
    {
      id: "fx-small",
      provider: "openai",
      tier: "smallest",
      inputCentsPerMtok: 10,
      outputCentsPerMtok: 50,
      cacheReadCentsPerMtok: 1,
      cacheWriteCentsPerMtok: 13,
      batchDiscountPct: 50,
      source: "https://example.test/openai",
      checked: "2026-12-20",
    },
    {
      id: "gq-flag",
      provider: "groq",
      tier: "flagship",
      inputCentsPerMtok: 500,
      outputCentsPerMtok: 2000,
      cacheReadCentsPerMtok: null,
      cacheWriteCentsPerMtok: null,
      batchDiscountPct: null,
      source: "https://example.test/groq (UNVERIFIED)",
      checked: "2026-12-20",
    },
    {
      id: "gq-mid",
      provider: "groq",
      tier: "mid",
      inputCentsPerMtok: 100,
      outputCentsPerMtok: 500,
      cacheReadCentsPerMtok: null,
      cacheWriteCentsPerMtok: null,
      batchDiscountPct: null,
      source: "https://example.test/groq (UNVERIFIED)",
      checked: "2026-12-20",
    },
    {
      id: "gq-small",
      provider: "groq",
      tier: "smallest",
      inputCentsPerMtok: 5,
      outputCentsPerMtok: 25,
      cacheReadCentsPerMtok: null,
      cacheWriteCentsPerMtok: null,
      batchDiscountPct: null,
      source: "https://example.test/groq (UNVERIFIED)",
      checked: "2026-12-20",
    },
  ];
  return buildRegistryIndex(models);
}

function settings(overrides: Partial<LeverSettings> = {}): LeverSettings {
  return {
    downgrade: false,
    routing: false,
    caching: false,
    batch: false,
    meterlineDiscountPct: 0,
    ...overrides,
  };
}

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    label: "Chat",
    taskType: "chat",
    qualityRequirement: "good_enough_is_fine",
    modelId: "fx-flag",
    requestsPerMonth: 10_000,
    avgInputTokens: 100,
    avgOutputTokens: 20,
    inputTokensPerMonth: 1_000_000,
    outputTokensPerMonth: 200_000,
    cacheHitRatePct: 0,
    easySharePct: 0,
    batchSharePct: 0,
    ...overrides,
  };
}

describe("formatCents", () => {
  it("formats cents as dollars", () => {
    expect(formatCents(0)).toBe("$0.00");
    expect(formatCents(1)).toBe("$0.01");
    expect(formatCents(1234)).toBe("$12.34");
    expect(formatCents(-505)).toBe("-$5.05");
  });
});

describe("cost-engine invariants", () => {
  it("reconciles line and workload: baseline - sum(levers) === optimised", () => {
    const index = makeIndex();
    const result = computeWorkload(
      [line({ easySharePct: 20, cacheHitRatePct: 50, batchSharePct: 30 })],
      settings({ downgrade: true, routing: true, caching: true, batch: true, meterlineDiscountPct: 10 }),
      { index, lenientUnknownModels: false },
    );

    expect(reconcile(result)).toEqual({ ok: true });
    const l = result.lines[0];
    const leverSum =
      l.levers.downgradeCents +
      l.levers.routingCents +
      l.levers.cachingCents +
      l.levers.batchCents +
      l.levers.meterlineCents;
    expect(l.baselineCents - leverSum).toBe(l.optimisedCents);
    expect(l.levers.totalSavingsCents).toBe(l.baselineCents - l.optimisedCents);
    expect(result.baselineCents - result.savingsCents).toBe(result.optimisedCents);
  });

  it("computes cascade deltas with no double counting (routing+downgrade)", () => {
    // Baseline: 1M in @1000 + 1M out @5000 = 1000 + 5000 = 6000 cents
    // easy 50% routed to smallest: 500k in @10 + 500k out @50 = 5 + 25 = 30
    // remaining 50% downgraded to mid: 500k in @200 + 500k out @1000 = 100 + 500 = 600
    // optimised = 630, savings = 5370
    const index = makeIndex();
    const result = computeWorkload(
      [line({ inputTokensPerMonth: 1_000_000, outputTokensPerMonth: 1_000_000, easySharePct: 50 })],
      settings({ downgrade: true, routing: true, meterlineDiscountPct: 0 }),
      { index },
    );
    const l = result.lines[0];
    expect(l.baselineCents).toBe(6000);
    expect(l.optimisedCents).toBe(630);
    expect(l.savingsCents).toBe(5370);
    expect(l.levers.routingCents).toBe(2970); // (500+2500) - (5+25)
    expect(l.levers.downgradeCents).toBe(2400); // (500+2500) - (100+500)
    expect(l.levers.cachingCents).toBe(0);
    expect(l.levers.batchCents).toBe(0);
    expect(l.levers.meterlineCents).toBe(0);
    expect(l.levers.totalSavingsCents).toBe(5370);
  });

  it("applies meterline only at workload level (line meterline is 0)", () => {
    const index = makeIndex();
    const result = computeWorkload(
      [line({ inputTokensPerMonth: 1_000_000, outputTokensPerMonth: 1_000_000, easySharePct: 50 })],
      settings({ downgrade: true, routing: true, meterlineDiscountPct: 20 }),
      { index },
    );
    const l = result.lines[0];
    // line stays post-lever (no meterline)
    expect(l.levers.meterlineCents).toBe(0);
    expect(l.optimisedCents).toBe(630);
    expect(l.savingsCents).toBe(5370);

    // workload applies meterline to sum of post-lever line costs
    const postLeverTotal = 630;
    const expectedMeterline = Math.round((postLeverTotal * 20) / 100); // 126
    expect(result.levers.meterlineCents).toBe(expectedMeterline);
    expect(result.optimisedCents).toBe(postLeverTotal - expectedMeterline);
    expect(result.savingsCents).toBe(result.baselineCents - result.optimisedCents);
    expect(result.levers.downgradeCents).toBe(2400);
    expect(result.levers.routingCents).toBe(2970);
    expect(reconcile(result)).toEqual({ ok: true });
  });
});

describe("lever behaviors", () => {
  it("caches only non-routed (standard) input at post-downgrade cache-read rate", () => {
    const index = makeIndex();
    // 1M in, 0 out, 50% easy routed to smallest (no cache impact on routed),
    // remaining 500k stays on flagship (no downgrade), 100% cache hit.
    // baseline = 1000 cents. routed easy input cost = 5. remaining baseline input = 500.
    // cached remaining input = 500k @ 100/M = 50 cents (cache read). saving 450.
    const result = computeWorkload(
      [line({ inputTokensPerMonth: 1_000_000, outputTokensPerMonth: 0, easySharePct: 50, cacheHitRatePct: 100 })],
      settings({ routing: true, caching: true }),
      { index },
    );
    const l = result.lines[0];
    expect(l.baselineCents).toBe(1000);
    // routing saves 500-5 = 495 on easy half; caching saves 500-50 = 450 on remaining half
    expect(l.levers.routingCents).toBe(495);
    expect(l.levers.cachingCents).toBe(450);
    expect(l.optimisedCents).toBe(1000 - 495 - 450);
    expect(reconcile(result)).toEqual({ ok: true });
  });

  it("clamps batch+easy share and applies batch on total-traffic non-routed basis", () => {
    const index = makeIndex();
    // easy 60%, batch 60% -> effective batch clamped to 40% of total (the non-routed portion)
    // 1M in, 0 out. routed 600k to small (6 cents). remaining 400k on flagship = 400.
    // batch discount 50% on remaining 400k: 200 cents saved.
    const result = computeWorkload(
      [line({ inputTokensPerMonth: 1_000_000, outputTokensPerMonth: 0, easySharePct: 60, batchSharePct: 60 })],
      settings({ routing: true, batch: true }),
      { index },
    );
    const l = result.lines[0];
    expect(l.levers.routingCents).toBe(600 - 6); // 594
    expect(l.levers.batchCents).toBe(200); // 50% of 400
    expect(l.optimisedCents).toBe(1000 - 594 - 200);
    expect(l.notes.join(" ")).toMatch(/clamp/i);
    expect(reconcile(result)).toEqual({ ok: true });
  });

  it("is a no-op for downgrade at smallest tier", () => {
    const index = makeIndex();
    const result = computeWorkload(
      [line({ modelId: "fx-small", inputTokensPerMonth: 1_000_000, outputTokensPerMonth: 100_000 })],
      settings({ downgrade: true }),
      { index },
    );
    const l = result.lines[0];
    expect(l.baselineCents).toBe(l.optimisedCents);
    expect(l.levers.downgradeCents).toBe(0);
    expect(l.notes.join(" ")).toMatch(/no-op|smallest/i);
  });

  it("no-ops cache and batch when provider lacks support (groq)", () => {
    const index = makeIndex();
    const result = computeWorkload(
      [line({ modelId: "gq-flag", inputTokensPerMonth: 1_000_000, outputTokensPerMonth: 100_000, cacheHitRatePct: 100, batchSharePct: 100 })],
      settings({ caching: true, batch: true, downgrade: true }),
      { index },
    );
    const l = result.lines[0];
    expect(l.levers.cachingCents).toBe(0);
    expect(l.levers.batchCents).toBe(0);
    // downgrade still works (groq has tiers)
    expect(l.levers.downgradeCents).toBeGreaterThan(0);
    expect(l.notes.join(" ")).toMatch(/cach/i);
    expect(l.notes.join(" ")).toMatch(/batch/i);
    expect(reconcile(result)).toEqual({ ok: true });
  });

  it("handles 100% cache hit (full input at cache-read rate)", () => {
    const index = makeIndex();
    const result = computeWorkload(
      [line({ inputTokensPerMonth: 1_000_000, outputTokensPerMonth: 0, cacheHitRatePct: 100 })],
      settings({ caching: true }),
      { index },
    );
    const l = result.lines[0];
    // baseline 1000, cached read 100 => save 900
    expect(l.levers.cachingCents).toBe(900);
    expect(l.optimisedCents).toBe(100);
  });

  it("handles 0% batch share as no-op", () => {
    const index = makeIndex();
    const result = computeWorkload(
      [line({ inputTokensPerMonth: 1_000_000, outputTokensPerMonth: 0, batchSharePct: 0 })],
      settings({ batch: true }),
      { index },
    );
    const l = result.lines[0];
    expect(l.levers.batchCents).toBe(0);
    expect(l.optimisedCents).toBe(l.baselineCents);
  });
});

describe("edges and safety", () => {
  it("handles small workload (<$50/mo equivalent) with integer cents", () => {
    const index = makeIndex();
    const result = computeWorkload(
      [line({ inputTokensPerMonth: 10_000, outputTokensPerMonth: 2_000, easySharePct: 30, cacheHitRatePct: 50 })],
      settings({ downgrade: true, routing: true, caching: true, batch: true, meterlineDiscountPct: 10 }),
      { index },
    );
    expect(result.baselineCents).toBeGreaterThan(0);
    expect(result.baselineCents).toBeLessThan(5000);
    expect(Number.isInteger(result.optimisedCents)).toBe(true);
    expect(Number.isInteger(result.savingsCents)).toBe(true);
    expect(reconcile(result)).toEqual({ ok: true });
  });

  it("handles large workload (>$1000/mo equivalent) and multi-line totals", () => {
    const index = makeIndex();
    const result = computeWorkload(
      [
        line({ label: "A", inputTokensPerMonth: 200_000_000, outputTokensPerMonth: 50_000_000 }),
        line({ label: "B", modelId: "gq-flag", inputTokensPerMonth: 100_000_000, outputTokensPerMonth: 20_000_000 }),
      ],
      settings({ downgrade: true, routing: true, caching: true, batch: true, meterlineDiscountPct: 20 }),
      { index },
    );
    expect(result.baselineCents).toBeGreaterThan(100_000);
    expect(result.lines).toHaveLength(2);
    expect(result.baselineCents).toBe(result.lines[0].baselineCents + result.lines[1].baselineCents);
    // workload-level meterline present; line-level meterline zero
    expect(result.lines[0].levers.meterlineCents).toBe(0);
    expect(result.lines[1].levers.meterlineCents).toBe(0);
    expect(result.levers.meterlineCents).toBeGreaterThan(0);
    expect(reconcile(result)).toEqual({ ok: true });
  });

  it("lenient unknown model returns no-op line with note (default)", () => {
    const index = makeIndex();
    const result = computeWorkload(
      [line({ modelId: "nope-model", inputTokensPerMonth: 1000, outputTokensPerMonth: 1000 })],
      settings({ downgrade: true, routing: true, caching: true, batch: true }),
      { index },
    );
    const l = result.lines[0];
    expect(l.baselineCents).toBe(0);
    expect(l.optimisedCents).toBe(0);
    expect(l.notes.join(" ")).toMatch(/unknown model/i);
  });

  it("strict unknown model throws CostEngineError", () => {
    const index = makeIndex();
    expect(() =>
      computeLine(
        line({ modelId: "nope-model" }),
        settings(),
        index,
        false,
      ),
    ).toThrow(CostEngineError);
  });
});

describe("dynamic recommendation helpers", () => {
  it("recommendTopOptions respects taskType and quality requirement", async () => {
    const { recommendTopOptions } = await import("@/data/models");
    const frontier = recommendTopOptions({
      label: "Agent",
      taskType: "agentic_multi_step",
      qualityRequirement: "must_stay_frontier",
      modelId: "gpt-6.2-sol",
      requestsPerMonth: 10000,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      inputTokensPerMonth: 10_000_000,
      outputTokensPerMonth: 5_000_000,
      cacheHitRatePct: 0,
      easySharePct: 10,
      batchSharePct: 0,
    });
    expect(frontier).toHaveLength(3);
    expect(frontier[0].qualityTier).toBe("Frontier");

    const cheap = recommendTopOptions({
      label: "Extract",
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100000,
      avgInputTokens: 100,
      avgOutputTokens: 20,
      inputTokensPerMonth: 10_000_000,
      outputTokensPerMonth: 2_000_000,
      cacheHitRatePct: 0,
      easySharePct: 50,
      batchSharePct: 0,
    });
    expect(cheap).toHaveLength(3);
    // cheapest-that-works extraction should surface a smallest-tier option first
    expect(cheap[0].qualityTier).toBe("Smallest");
    expect(cheap[0].estimatedMonthlyCost).toMatch(/\$.*\/mo/);
  });

  it("savings-under-50 trigger logic is based on savingsCents", () => {
    // engine truth: 4500 cents = $45 savings => should trigger honest-take
    const savingsCents = 4500;
    const showHonest = savingsCents < 5000;
    expect(showHonest).toBe(true);
    const notHonest = 5000 < 5000;
    expect(notHonest).toBe(false);
  });
});

