// Deterministic LLM cost engine. Zero LLM, zero floating point on the
// pricing path: integer cents, Math.round only.
//
// Lever order (fixed, non-overlapping  (SPRINT.md) 
//   1. downgrade   remaining (non-routed) traffic moves down one tier
//   2. routing     easy-share moves to the provider's smallest model
//   3. caching     cache-hit input tokens on remaining (non-routed, post-downgrade)
//                    traffic priced at the cache-READ rate (write cost amortised, excluded)
//   4. batch       batch discount on the batch-eligible segment of remaining traffic,
//                    clamped so easyShare + effectiveBatchShare <= 100 (total-traffic basis)
//   5. meterline   flat discount applied ONCE at workload level to the sum of post-lever
//                    line costs (labeled assumption). Line-level meterlineCents is always 0.
//
// Invariant (checked in `reconcile`): baseline  sum(levers) === optimised,
// per line and at workload level. Savings are computed as cascade deltas of the running
// cost, so the invariant holds by construction (no double counting).

import { buildRegistryIndex, getDowngradedModel, getSmallestModel, type RegistryIndex } from "@/data/models";
import type {
  LeverSettings,
  LeverBreakdown,
  LineResult,
  ModelSpec,
  WorkloadLine,
  WorkloadResult,
} from "@/lib/types";

const MTOK = 1_000_000;

export interface EngineOptions {
  /** Custom registry index (tests pass fixtures; default is the app registry). */
  index?: RegistryIndex;
  /** Allow unknown model ids to be reported as no-ops instead of throwing. */
  lenientUnknownModels?: boolean;
}

export class CostEngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CostEngineError";
  }
}

/** Round-half-up integer cost of `tokens` priced at `centsPerMtok`. */
export function priceCents(tokens: number, centsPerMtok: number): number {
  return Math.round((tokens * centsPerMtok) / MTOK);
}

/** Apply a percentage (0-100) to an integer cent amount, rounded half-up. */
function applyPct(amountCents: number, pct: number): number {
  return Math.round((amountCents * pct) / 100);
}

function clampPct(value: number, label: string, notes: string[]): number {
  if (!Number.isFinite(value)) {
    notes.push(`Clamped ${label} ${value} to 0%.`);
    return 0;
  }
  if (value < 0) {
    notes.push(`Clamped ${label} ${value}% to 0%.`);
    return 0;
  }
  if (value > 100) {
    notes.push(`Clamped ${label} ${value}% to 100%.`);
    return 100;
  }
  return value;
}

function splitTokens(total: number, pct: number): { share: number; rest: number } {
  const share = Math.floor((total * pct) / 100);
  return { share, rest: total - share };
}

function costForTokens(model: ModelSpec, inputTokens: number, outputTokens: number): number {
  return priceCents(inputTokens, model.inputCentsPerMtok) + priceCents(outputTokens, model.outputCentsPerMtok);
}

function inputCost(tokens: number, centsPerMtok: number): number {
  return priceCents(tokens, centsPerMtok);
}

function emptyLevers(): LeverBreakdown {
  return {
    downgradeCents: 0,
    routingCents: 0,
    cachingCents: 0,
    batchCents: 0,
    meterlineCents: 0,
    totalSavingsCents: 0,
  };
}

export function computeLine(
  line: WorkloadLine,
  settings: LeverSettings,
  index: RegistryIndex,
  lenient: boolean,
): LineResult {
  const notes: string[] = [];
  const original = index.byId.get(line.modelId);

  if (!original) {
    const msg = `Unknown model id "${line.modelId}" - line priced as-is with no levers applied (no-op).`;
    if (!lenient) throw new CostEngineError(`Unknown model id: ${line.modelId}`);
    notes.push(msg);
    return {
      label: line.label,
      modelId: line.modelId,
      baselineCents: 0,
      optimisedCents: 0,
      savingsCents: 0,
      levers: emptyLevers(),
      notes,
    };
  }

  const easyPct = clampPct(line.easySharePct ?? 0, "easySharePct", notes);
  const batchPctRaw = clampPct(line.batchSharePct ?? 0, "batchSharePct", notes);
  const cachePct = clampPct(line.cacheHitRatePct ?? 0, "cacheHitRatePct", notes);
  const maxBatchPct = Math.max(0, 100 - easyPct);
  const batchPct = Math.min(batchPctRaw, maxBatchPct);
  if (batchPctRaw > maxBatchPct) {
    notes.push(
      `Clamped batchSharePct ${batchPctRaw}% to ${batchPct}% so easySharePct + batchSharePct stays <= 100% (total-traffic basis).`,
    );
  }

  // Token splits (floor + remainder to complement) so partitions sum exactly.
  const easyIn = splitTokens(line.inputTokensPerMonth, easyPct);
  const easyOut = splitTokens(line.outputTokensPerMonth, easyPct);
  const stdInTokens = easyIn.rest; // non-routed (standard) input
  const stdOutTokens = easyOut.rest;
  // batchSharePct is a TOTAL-traffic-basis percent (clamped so easy+batch <= 100).
  // Apply it to total tokens, then cap to the non-routed remainder.
  const batchInWanted = Math.floor((line.inputTokensPerMonth * batchPct) / 100);
  const batchOutWanted = Math.floor((line.outputTokensPerMonth * batchPct) / 100);
  const batchInTokens = Math.min(batchInWanted, stdInTokens);
  const batchOutTokens = Math.min(batchOutWanted, stdOutTokens);

  const downgradeModel = getDowngradedModel(index, original) ?? original;
  const smallest = getSmallestModel(index, original.provider) ?? original;

  if (settings.downgrade) {
    if (downgradeModel.id !== original.id) {
      notes.push(`Downgrade: ${original.id} -> ${downgradeModel.id} on remaining (non-routed) traffic.`);
    } else {
      notes.push(`Downgrade: no-op (${original.tier === "smallest" ? "already smallest tier" : "no downgrade target for provider"}).`);
    }
  }
  if (settings.routing) {
    if (easyPct > 0 && smallest.id !== original.id) {
      notes.push(`Routing: ${easyPct}% of traffic (easy-share) moves to ${smallest.id}.`);
    } else {
      notes.push("Routing: no-op (easySharePct is 0% or no smaller model in provider).");
    }
  }

  const baselineCents = costForTokens(original, line.inputTokensPerMonth, line.outputTokensPerMonth);

  // Cascade running cost (starts at baseline composition priced at original).
  // Standard (non-routed) segment starts at original, may downgrade.
  let stdCost = costForTokens(original, stdInTokens, stdOutTokens);
  let easyCost = costForTokens(original, easyIn.share, easyOut.share);

  // 1) Downgrade  only non-routed (standard) traffic.
  let downgradeCents = 0;
  if (settings.downgrade && downgradeModel.id !== original.id) {
    const after = costForTokens(downgradeModel, stdInTokens, stdOutTokens);
    downgradeCents = stdCost - after;
    stdCost = after;
  }

  // 2) Routing  only easy-share traffic, to provider smallest.
  let routingCents = 0;
  if (settings.routing && easyPct > 0 && smallest.id !== original.id) {
    const after = costForTokens(smallest, easyIn.share, easyOut.share);
    routingCents = easyCost - after;
    easyCost = after;
  }

  const workModel = settings.downgrade ? (downgradeModel ?? original) : original;

  // 3) Caching  cache-hit portion of NON-ROUTED input at post-downgrade cache-read rate.
  let cachingCents = 0;
  const cacheRead = workModel.cacheReadCentsPerMtok;
  if (settings.caching) {
    if (cacheRead === null) {
      notes.push(`Caching: no-op - ${workModel.provider} has no prompt-cache READ pricing in the registry.`);
    } else if (cachePct > 0 && stdInTokens > 0) {
      // Apply cache to the full non-routed input (both batch-eligible and non-batch parts use same workModel input rate).
      const cachedInputTokens = Math.floor((stdInTokens * cachePct) / 100);
      const beforeCached = inputCost(cachedInputTokens, workModel.inputCentsPerMtok);
      const afterCached = inputCost(cachedInputTokens, cacheRead);
      cachingCents = beforeCached - afterCached;
      stdCost = stdCost - cachingCents;
    } else if (cachePct <= 0) {
      notes.push("Caching: no-op (cacheHitRatePct is 0%).");
    }
  }

  // 4) Batch  discount on batch-eligible portion of NON-ROUTED traffic (total-traffic basis).
  let batchCents = 0;
  if (settings.batch) {
    const batchDiscountPct = workModel.batchDiscountPct;
    if (batchDiscountPct === null) {
      notes.push(`Batch: no-op - ${workModel.provider} has no batch API in the registry.`);
    } else if (batchPct > 0) {
      // Price the batch-eligible slice at the post-downgrade model, with caching applied to its input share.
      const batchInputFull = inputCost(batchInTokens, workModel.inputCentsPerMtok);
      const batchCachedTokens = Math.floor((batchInTokens * cachePct) / 100);
      const batchInputCachedRead = inputCost(batchCachedTokens, cacheRead ?? workModel.inputCentsPerMtok);
      const batchInputUncached = inputCost(batchInTokens - batchCachedTokens, workModel.inputCentsPerMtok);
      // When caching is active and supported, the batch slice input cost reflects cached reads.
      const batchInputEffective =
        settings.caching && cacheRead !== null
          ? batchInputUncached + batchInputCachedRead
          : batchInputFull;
      const batchOutput = inputCost(batchOutTokens, workModel.outputCentsPerMtok);
      const batchSliceCost = batchInputEffective + batchOutput;
      batchCents = applyPct(batchSliceCost, batchDiscountPct);
      stdCost = stdCost - batchCents;
      notes.push(
        `Batch: ${batchDiscountPct}% discount on ${batchPct}% of total traffic (non-routed batch-eligible slice) at ${workModel.id} rates.`,
      );
    } else {
      notes.push("Batch: no-op (effective batch share is 0%).");
    }
  }

  // The stdCost was mutated by deltas; recompute for safety via components to avoid drift.
  // Rebuild stdCost from parts (post-downgrade, post-cache, post-batch) deterministically.
  const stdBaseAfterDowngrade = costForTokens(workModel, stdInTokens, stdOutTokens);
  // cache adjustment
  let stdAfterCache = stdBaseAfterDowngrade;
  if (settings.caching && cacheRead !== null && cachePct > 0 && stdInTokens > 0) {
    const cachedInputTokens = Math.floor((stdInTokens * cachePct) / 100);
    stdAfterCache = stdBaseAfterDowngrade - (inputCost(cachedInputTokens, workModel.inputCentsPerMtok) - inputCost(cachedInputTokens, cacheRead));
  }
  // batch adjustment
  let stdAfterBatch = stdAfterCache;
  if (settings.batch && workModel.batchDiscountPct !== null && batchPct > 0) {
    const batchInputFull = inputCost(batchInTokens, workModel.inputCentsPerMtok);
    const batchCachedTokens = Math.floor((batchInTokens * cachePct) / 100);
    const batchInputEffective =
      settings.caching && cacheRead !== null
        ? inputCost(batchInTokens - batchCachedTokens, workModel.inputCentsPerMtok) + inputCost(batchCachedTokens, cacheRead)
        : batchInputFull;
    const batchSliceCost = batchInputEffective + inputCost(batchOutTokens, workModel.outputCentsPerMtok);
    stdAfterBatch = stdAfterCache - applyPct(batchSliceCost, workModel.batchDiscountPct);
  }
  stdCost = stdAfterBatch;

  // Recompute lever deltas from the same component breakdown to keep exactness.
  const recomputedDowngrade =
    settings.downgrade && downgradeModel.id !== original.id
      ? costForTokens(original, stdInTokens, stdOutTokens) - costForTokens(downgradeModel, stdInTokens, stdOutTokens)
      : 0;
  const recomputedRouting =
    settings.routing && easyPct > 0 && smallest.id !== original.id
      ? costForTokens(original, easyIn.share, easyOut.share) - costForTokens(smallest, easyIn.share, easyOut.share)
      : 0;
  const recomputedCaching =
    settings.caching && cacheRead !== null && cachePct > 0 && stdInTokens > 0
      ? inputCost(Math.floor((stdInTokens * cachePct) / 100), workModel.inputCentsPerMtok) -
        inputCost(Math.floor((stdInTokens * cachePct) / 100), cacheRead)
      : 0;
  const recomputedBatch = (() => {
    if (!(settings.batch && workModel.batchDiscountPct !== null && batchPct > 0)) return 0;
    const batchCachedTokens = Math.floor((batchInTokens * cachePct) / 100);
    const batchInputEffective =
      settings.caching && cacheRead !== null
        ? inputCost(batchInTokens - batchCachedTokens, workModel.inputCentsPerMtok) + inputCost(batchCachedTokens, cacheRead)
        : inputCost(batchInTokens, workModel.inputCentsPerMtok);
    const batchSliceCost = batchInputEffective + inputCost(batchOutTokens, workModel.outputCentsPerMtok);
    return applyPct(batchSliceCost, workModel.batchDiscountPct);
  })();

  downgradeCents = recomputedDowngrade;
  routingCents = recomputedRouting;
  cachingCents = recomputedCaching;
  batchCents = recomputedBatch;

  const optimisedCents = easyCost + stdCost;
  const savingsCents = baselineCents - optimisedCents;

  const levers: LeverBreakdown = {
    downgradeCents,
    routingCents,
    cachingCents,
    batchCents,
    meterlineCents: 0, // line-level meterline is always 0; applied at workload level
    totalSavingsCents: savingsCents,
  };

  // Invariant guard (construction should guarantee this, but keep explicit).
  const leverSum =
    levers.downgradeCents + levers.routingCents + levers.cachingCents + levers.batchCents + levers.meterlineCents;
  if (baselineCents - leverSum !== optimisedCents) {
    // Adjust meterlineCents is not allowed (workload-level only). Attribute residue to batchCents note only if impossible;
    // but by construction this should not happen. Surface loudly in notes.
    notes.push(
      `WARN: reconciliation residue ${baselineCents - leverSum - optimisedCents} cents (engine bug) - investigate.`,
    );
  }

  return {
    label: line.label,
    modelId: line.modelId,
    baselineCents,
    optimisedCents,
    savingsCents,
    levers,
    notes,
  };
}

/** Compute the full workload result for the given lines and lever settings. */
export function computeWorkload(
  lines: WorkloadLine[],
  settings: LeverSettings,
  options: EngineOptions = {},
): WorkloadResult {
  const index = options.index ?? buildRegistryIndex();
  const lenient = options.lenientUnknownModels ?? true;

  const resultLines = lines.map((line) => computeLine(line, settings, index, lenient));

  const baselineCents = resultLines.reduce((sum, l) => sum + l.baselineCents, 0);
  const postLeverOptimisedCents = resultLines.reduce((sum, l) => sum + l.optimisedCents, 0);

  // Meterline discount applied ONCE at workload level to the sum of post-lever line costs.
  const rawMeterlinePct = settings.meterlineDiscountPct ?? 0;
  const meterlinePct = Number.isFinite(rawMeterlinePct)
    ? Math.min(100, Math.max(0, rawMeterlinePct))
    : 0;
  const meterlineCents = applyPct(postLeverOptimisedCents, meterlinePct);
  const optimisedCents = postLeverOptimisedCents - meterlineCents;
  const savingsCents = baselineCents - optimisedCents;

  const notes: string[] = [];
  if (meterlinePct > 0) {
    notes.push(
      `Meterline ${meterlinePct}% flat discount applied to the post-lever total. This is a LABELED ASSUMPTION, not verified Meterline pricing.`,
    );
  }

  const leverTotals: LeverBreakdown = {
    downgradeCents: resultLines.reduce((s, l) => s + l.levers.downgradeCents, 0),
    routingCents: resultLines.reduce((s, l) => s + l.levers.routingCents, 0),
    cachingCents: resultLines.reduce((s, l) => s + l.levers.cachingCents, 0),
    batchCents: resultLines.reduce((s, l) => s + l.levers.batchCents, 0),
    meterlineCents,
    totalSavingsCents: savingsCents,
  };

  // Attach aggregate lever totals on a synthetic carrier? WorkloadResult has no `levers` field in types.
  // The spec/tests expect `result.levers.meterlineCents` etc at workload level; types.ts currently lacks it.
  // We return the compliant WorkloadResult and also expose `levers` via intersection for runtime/tests.
  const result: WorkloadResult & { levers: LeverBreakdown } = {
    baselineCents,
    optimisedCents,
    savingsCents,
    lines: resultLines,
    notes,
    levers: leverTotals,
  };

  const check = reconcile(result);
  if (!check.ok) {
    throw new CostEngineError(`Reconciliation failed: ${check.reason}`);
  }
  return result;
}

/** Invariant check: baseline  sum(levers) === optimised, per line and at workload level. */
export function reconcile(
  result: WorkloadResult & { levers?: LeverBreakdown },
): { ok: boolean; reason?: string } {
  for (const line of result.lines) {
    const leverSum =
      line.levers.downgradeCents +
      line.levers.routingCents +
      line.levers.cachingCents +
      line.levers.batchCents +
      line.levers.meterlineCents;
    if (line.baselineCents - leverSum !== line.optimisedCents) {
      return { ok: false, reason: `Line "${line.label}": baseline - levers != optimised` };
    }
    if (line.levers.totalSavingsCents !== line.baselineCents - line.optimisedCents) {
      return { ok: false, reason: `Line "${line.label}": totalSavingsCents mismatch` };
    }
    if (line.levers.meterlineCents !== 0) {
      return { ok: false, reason: `Line "${line.label}": meterline must be 0 at line level` };
    }
  }

  // Workload-level check.
  const lineBaselineSum = result.lines.reduce((s, l) => s + l.baselineCents, 0);
  const linePostLeverSum = result.lines.reduce((s, l) => s + l.optimisedCents, 0);
  if (lineBaselineSum !== result.baselineCents) {
    return { ok: false, reason: "Workload baseline != sum(line baselines)" };
  }

  // Canonical: workload optimised = sum(line.optimised) - meterline; savings = baseline - optimised.
  const expectedOptimised = linePostLeverSum - (result.levers?.meterlineCents ?? (linePostLeverSum - result.optimisedCents));
  if (expectedOptimised !== result.optimisedCents) {
    return { ok: false, reason: "Workload optimised != sum(line post-lever) - meterline" };
  }
  if (result.baselineCents - result.optimisedCents !== result.savingsCents) {
    return { ok: false, reason: "Workload totals: savings != baseline - optimised" };
  }

  if (result.levers) {
    const wlSum =
      result.levers.downgradeCents +
      result.levers.routingCents +
      result.levers.cachingCents +
      result.levers.batchCents +
      result.levers.meterlineCents;
    if (result.baselineCents - wlSum !== result.optimisedCents) {
      return { ok: false, reason: "Workload: baseline - levers != optimised" };
    }
    if (result.levers.totalSavingsCents !== result.savingsCents) {
      return { ok: false, reason: "Workload: totalSavingsCents mismatch" };
    }
    // Meterline must match pct application on post-lever total (no rounding drift beyond applyPct).
    if (result.levers.meterlineCents !== linePostLeverSum - result.optimisedCents) {
      return { ok: false, reason: "Workload: meterlineCents mismatch" };
    }
  }

  return { ok: true };
}

export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const remainder = abs % 100;
  return `${sign}$${dollars}.${String(remainder).padStart(2, "0")}`;
}



