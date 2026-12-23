// Bridges the new UI onto the REAL deterministic cost engine and model registry.
// The UI keeps its own shape (`CalculationResult`); every number comes from
// computeWorkload() in src/lib/cost-engine.ts.

import { computeWorkload } from "@/lib/cost-engine";
import { getModelById, METERLINE_CTA_THRESHOLD_CENTS } from "../data/mock";
import type {
  CalculationResult,
  LeverBreakdown,
  LeverConfig,
  LineCostResult,
  OpportunityItem,
  WorkloadLine,
} from "../types";
import { toApiLines, toApiSettings } from "./api-adapter";

const SMALL_SAVINGS_CENTS_THRESHOLD = 5_000; // $50.00 / month

function emptyResult(levers: LeverConfig): CalculationResult {
  const breakdowns: LeverBreakdown[] = [
    { key: "modelDowngrade", label: "Model downgrade", description: "Moves eligible lines down one tier.", enabled: levers.modelDowngrade, savingsCents: 0 },
    { key: "smartRouting", label: "Smart routing", description: "Routes easy share to the smallest same-provider model.", enabled: levers.smartRouting, savingsCents: 0 },
    { key: "promptCaching", label: "Prompt caching", description: "Applies cache-read pricing to cache-hit input.", enabled: levers.promptCaching, savingsCents: 0 },
    { key: "batchProcessing", label: "Batch processing", description: "Applies batch discounts to eligible async share.", enabled: levers.batchProcessing, savingsCents: 0 },
    { key: "meterline", label: "Meterline discount", description: "Optional managed discount on remaining spend.", enabled: levers.meterlineDiscountPct > 0, savingsCents: 0 },
  ];
  return {
    baselineTotalCents: 0,
    optimizedTotalCents: 0,
    totalSavingsCents: 0,
    savingsPct: 0,
    lineResults: [],
    levers: breakdowns,
    topOpportunities: [],
    showMeterlineCta: false,
    isSmallSavings: false,
    hasUsage: false,
  };
}

export function calculateSavings(
  workloads: readonly WorkloadLine[],
  levers: LeverConfig,
): CalculationResult {
  if (workloads.length === 0) return emptyResult(levers);

  let engine;
  try {
    engine = computeWorkload(toApiLines(workloads), toApiSettings(levers));
  } catch {
    // The UI must never crash on bad input; show the empty state instead.
    return emptyResult(levers);
  }

  const lineResults: LineCostResult[] = engine.lines.map((line, index) => {
    const source = workloads[index];
    return {
      lineId: source?.id ?? `line-${index}`,
      label: line.label,
      provider: getModelById(source?.modelId ?? "")?.provider ?? "OpenAI",
      modelName: line.modelId,
      baselineCents: line.baselineCents,
      optimizedCents: line.optimisedCents,
      savingsCents: line.savingsCents,
      downgradeSavingsCents: line.levers.downgradeCents,
      routingSavingsCents: line.levers.routingCents,
      cachingSavingsCents: line.levers.cachingCents,
      batchSavingsCents: line.levers.batchCents,
      meterlineSavingsCents: line.levers.meterlineCents,
      inputTokensPerMonth: source?.inputTokensPerMonth ?? 0,
      outputTokensPerMonth: source?.outputTokensPerMonth ?? 0,
    };
  });

  const baselineTotalCents = engine.baselineCents;
  const optimizedTotalCents = engine.optimisedCents;
  const totalSavingsCents = engine.savingsCents;
  const savingsPct =
    baselineTotalCents > 0
      ? Math.round((totalSavingsCents * 1000) / baselineTotalCents) / 10
      : 0;

  const leverBreakdowns: LeverBreakdown[] = [
    { key: "modelDowngrade", label: "Model downgrade", description: "Moves eligible lines down one tier.", enabled: levers.modelDowngrade, savingsCents: engine.levers.downgradeCents },
    { key: "smartRouting", label: "Smart routing", description: "Routes easy share to the smallest same-provider model.", enabled: levers.smartRouting, savingsCents: engine.levers.routingCents },
    { key: "promptCaching", label: "Prompt caching", description: "Applies cache-read pricing to cache-hit input.", enabled: levers.promptCaching, savingsCents: engine.levers.cachingCents },
    { key: "batchProcessing", label: "Batch processing", description: "Applies batch discounts to eligible async share.", enabled: levers.batchProcessing, savingsCents: engine.levers.batchCents },
    {
      key: "meterline",
      label: "Meterline discount",
      description: `Optional ${Math.max(0, Math.min(100, Math.round(levers.meterlineDiscountPct)))}% discount on remaining spend.`,
      enabled: levers.meterlineDiscountPct > 0,
      savingsCents: engine.levers.meterlineCents,
    },
  ];

  const topOpportunities: OpportunityItem[] = leverBreakdowns
    .filter((lever) => lever.enabled && lever.savingsCents > 0)
    .map((lever) => ({
      id: `opp-${lever.key}`,
      title: lever.label,
      detail: lever.description,
      savingsCents: lever.savingsCents,
      leverKey: lever.key,
    }))
    .sort((a, b) => b.savingsCents - a.savingsCents)
    .slice(0, 3);

  const hasUsage = baselineTotalCents > 0;

  return {
    baselineTotalCents,
    optimizedTotalCents,
    totalSavingsCents,
    savingsPct,
    lineResults,
    levers: leverBreakdowns,
    topOpportunities,
    showMeterlineCta: totalSavingsCents > METERLINE_CTA_THRESHOLD_CENTS,
    isSmallSavings: hasUsage && totalSavingsCents < SMALL_SAVINGS_CENTS_THRESHOLD,
    hasUsage,
  };
}
