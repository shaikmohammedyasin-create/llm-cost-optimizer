// Illustrative math for the UI. Replace with the real pricing registry and engine.

import {
  DEMO_MODELS,
  METERLINE_CTA_THRESHOLD_CENTS,
  getDefaultModelForProvider,
  getModelById,
} from '../data/mock';
import type {
  CalculationResult,
  DemoModel,
  IntakeInference,
  LeverBreakdown,
  LeverConfig,
  LineCostResult,
  ModelTier,
  OpportunityItem,
  Provider,
  QualityRequirement,
  TaskType,
  TrackedField,
  WorkloadLine,
  WorkloadProvenance,
} from '../types';

/**
 * Documented illustrative lever parameters (integer basis points / percentages).
 * - Model downgrade: moves frontier -> balanced (for "balanced" quality) or
 *   frontier/balanced -> fast (for "cheapest" quality).
 * - Smart routing: routes `easySharePct` of remaining traffic to the provider's
 *   fast tier at 70% of the step savings (leaving headroom for classifier overhead).
 * - Prompt caching: applies a 60% discount to `cacheHitPct` of input token cost.
 * - Batch processing: applies a 45% discount to `batchSharePct` of total token cost.
 * - Meterline discount: applies `meterlineDiscountPct` (0-100) to the remaining cost.
 */
const ROUTING_EFFICIENCY_PCT = 70;
const CACHE_INPUT_DISCOUNT_PCT = 60;
const BATCH_TOTAL_DISCOUNT_PCT = 45;
const SMALL_SAVINGS_PCT_THRESHOLD = 10;
const SMALL_SAVINGS_CENTS_THRESHOLD = 5_000; // $50.00 / month

const TOKENS_PER_MILLION = 1_000_000;

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function pctOf(cents: number, pct: number): number {
  if (cents <= 0 || pct <= 0) return 0;
  return Math.round((cents * clampInt(pct, 0, 100)) / 100);
}

/**
 * Computes monthly token cost in integer USD cents for given tokens and rate card.
 */
export function computeTokenCostCents(
  inputTokens: number,
  outputTokens: number,
  inputCentsPer1M: number,
  outputCentsPer1M: number,
): { inputCents: number; outputCents: number; totalCents: number } {
  const safeInput = Math.max(0, Math.round(inputTokens));
  const safeOutput = Math.max(0, Math.round(outputTokens));
  const inputCents = Math.round((safeInput * inputCentsPer1M) / TOKENS_PER_MILLION);
  const outputCents = Math.round((safeOutput * outputCentsPer1M) / TOKENS_PER_MILLION);
  return {
    inputCents,
    outputCents,
    totalCents: inputCents + outputCents,
  };
}

function resolveDowngradeModel(
  current: DemoModel,
  quality: QualityRequirement,
): DemoModel {
  if (quality === 'frontier') return current;
  const targetTier: ModelTier = quality === 'cheapest' ? 'fast' : 'balanced';
  if (current.tier === 'fast') return current;
  if (current.tier === 'balanced' && targetTier === 'balanced') return current;
  return getDefaultModelForProvider(current.provider, targetTier);
}

/**
 * Calculates deterministic monthly cost and savings for a single workload line.
 */
export function calculateWorkloadCost(
  line: WorkloadLine,
  levers: LeverConfig,
): LineCostResult {
  const model = getModelById(line.modelId) ?? getDefaultModelForProvider(line.provider);
  const inputTokens = Math.max(0, Math.round(line.inputTokensPerMonth));
  const outputTokens = Math.max(0, Math.round(line.outputTokensPerMonth));

  const baseline = computeTokenCostCents(
    inputTokens,
    outputTokens,
    model.inputCentsPer1M,
    model.outputCentsPer1M,
  );

  let workingInputCents = baseline.inputCents;
  let workingOutputCents = baseline.outputCents;
  let activeModel = model;

  // 1. Model downgrade
  let downgradeSavingsCents = 0;
  if (levers.modelDowngrade) {
    const candidate = resolveDowngradeModel(model, line.qualityRequirement);
    if (candidate.id !== model.id) {
      const downgraded = computeTokenCostCents(
        inputTokens,
        outputTokens,
        candidate.inputCentsPer1M,
        candidate.outputCentsPer1M,
      );
      if (downgraded.totalCents < workingInputCents + workingOutputCents) {
        downgradeSavingsCents =
          workingInputCents + workingOutputCents - downgraded.totalCents;
        workingInputCents = downgraded.inputCents;
        workingOutputCents = downgraded.outputCents;
        activeModel = candidate;
      }
    }
  }

  // 2. Smart routing (sends `easySharePct` to provider fast tier with routing overhead)
  let routingSavingsCents = 0;
  if (levers.smartRouting && activeModel.tier !== 'fast' && line.easySharePct > 0) {
    const fastModel = getDefaultModelForProvider(activeModel.provider, 'fast');
    const fastCost = computeTokenCostCents(
      inputTokens,
      outputTokens,
      fastModel.inputCentsPer1M,
      fastModel.outputCentsPer1M,
    );
    const currentTotal = workingInputCents + workingOutputCents;
    const rawDiff = Math.max(0, currentTotal - fastCost.totalCents);
    const easyPct = clampInt(line.easySharePct, 0, 100);
    const routedDiff = Math.round(
      (rawDiff * easyPct * ROUTING_EFFICIENCY_PCT) / 10_000,
    );
    if (routedDiff > 0 && currentTotal > 0) {
      const inputShare = Math.round((routedDiff * workingInputCents) / currentTotal);
      const outputShare = routedDiff - inputShare;
      routingSavingsCents = routedDiff;
      workingInputCents = Math.max(0, workingInputCents - inputShare);
      workingOutputCents = Math.max(0, workingOutputCents - outputShare);
    }
  }

  // 3. Prompt caching (discount applies to input tokens only)
  let cachingSavingsCents = 0;
  if (levers.promptCaching && line.cacheHitPct > 0 && workingInputCents > 0) {
    const cachedSlice = pctOf(workingInputCents, line.cacheHitPct);
    cachingSavingsCents = pctOf(cachedSlice, CACHE_INPUT_DISCOUNT_PCT);
    workingInputCents = Math.max(0, workingInputCents - cachingSavingsCents);
  }

  // 4. Batch processing (discount applies to remaining eligible share)
  let batchSavingsCents = 0;
  const afterCachingTotal = workingInputCents + workingOutputCents;
  if (levers.batchProcessing && line.batchSharePct > 0 && afterCachingTotal > 0) {
    const batchSlice = pctOf(afterCachingTotal, line.batchSharePct);
    batchSavingsCents = pctOf(batchSlice, BATCH_TOTAL_DISCOUNT_PCT);
  }

  const afterBatchTotal = Math.max(0, afterCachingTotal - batchSavingsCents);

  // 5. Optional Meterline discount (0-100%)
  const clampedDiscount = clampInt(levers.meterlineDiscountPct, 0, 100);
  const meterlineSavingsCents =
    clampedDiscount > 0 ? pctOf(afterBatchTotal, clampedDiscount) : 0;

  const optimizedCents = Math.max(0, afterBatchTotal - meterlineSavingsCents);
  const savingsCents = Math.max(0, baseline.totalCents - optimizedCents);

  return {
    lineId: line.id,
    label: line.label || 'Untitled workload',
    provider: line.provider,
    modelName: model.name,
    baselineCents: baseline.totalCents,
    optimizedCents,
    savingsCents,
    downgradeSavingsCents,
    routingSavingsCents,
    cachingSavingsCents,
    batchSavingsCents,
    meterlineSavingsCents,
    inputTokensPerMonth: inputTokens,
    outputTokensPerMonth: outputTokens,
  };
}

/**
 * Computes full report totals, per-lever breakdown, and top 3 opportunities.
 */
export function calculateSavings(
  workloads: readonly WorkloadLine[],
  levers: LeverConfig,
): CalculationResult {
  const lineResults = workloads.map((line) => calculateWorkloadCost(line, levers));

  const baselineTotalCents = lineResults.reduce((sum, r) => sum + r.baselineCents, 0);
  const optimizedTotalCents = lineResults.reduce((sum, r) => sum + r.optimizedCents, 0);
  const totalSavingsCents = Math.max(0, baselineTotalCents - optimizedTotalCents);
  const savingsPct =
    baselineTotalCents > 0
      ? Math.round((totalSavingsCents * 1000) / baselineTotalCents) / 10
      : 0;

  const downgradeTotal = lineResults.reduce((s, r) => s + r.downgradeSavingsCents, 0);
  const routingTotal = lineResults.reduce((s, r) => s + r.routingSavingsCents, 0);
  const cachingTotal = lineResults.reduce((s, r) => s + r.cachingSavingsCents, 0);
  const batchTotal = lineResults.reduce((s, r) => s + r.batchSavingsCents, 0);
  const meterlineTotal = lineResults.reduce((s, r) => s + r.meterlineSavingsCents, 0);

  const leverBreakdowns: LeverBreakdown[] = [
    {
      key: 'modelDowngrade',
      label: 'Model downgrade',
      description: 'Moves eligible lines to balanced or fast demo tiers.',
      enabled: levers.modelDowngrade,
      savingsCents: downgradeTotal,
    },
    {
      key: 'smartRouting',
      label: 'Smart routing',
      description: 'Sends easy share to fast tier (70% net step efficiency).',
      enabled: levers.smartRouting,
      savingsCents: routingTotal,
    },
    {
      key: 'promptCaching',
      label: 'Prompt caching',
      description: 'Applies 60% input discount to cache-hit share.',
      enabled: levers.promptCaching,
      savingsCents: cachingTotal,
    },
    {
      key: 'batchProcessing',
      label: 'Batch processing',
      description: 'Applies 45% discount to async batch-eligible share.',
      enabled: levers.batchProcessing,
      savingsCents: batchTotal,
    },
    {
      key: 'meterline',
      label: 'Meterline discount',
      description: `Optional ${clampInt(levers.meterlineDiscountPct, 0, 100)}% discount on remaining spend.`,
      enabled: clampInt(levers.meterlineDiscountPct, 0, 100) > 0,
      savingsCents: meterlineTotal,
    },
  ];

  // Build top 3 opportunities sorted strictly by integer-cent savings descending
  const opportunityCandidates: OpportunityItem[] = leverBreakdowns
    .filter((l) => l.enabled && l.savingsCents > 0)
    .map((l) => ({
      id: `opp-${l.key}`,
      title: l.label,
      detail: l.description,
      savingsCents: l.savingsCents,
      leverKey: l.key,
    }))
    .sort((a, b) => b.savingsCents - a.savingsCents)
    .slice(0, 3);

  const hasUsage = baselineTotalCents > 0;
  const showMeterlineCta = totalSavingsCents > METERLINE_CTA_THRESHOLD_CENTS;
  const isSmallSavings =
    hasUsage &&
    (savingsPct <= SMALL_SAVINGS_PCT_THRESHOLD ||
      totalSavingsCents <= SMALL_SAVINGS_CENTS_THRESHOLD);

  return {
    baselineTotalCents,
    optimizedTotalCents,
    totalSavingsCents,
    savingsPct,
    lineResults,
    levers: leverBreakdowns,
    topOpportunities: opportunityCandidates,
    showMeterlineCta,
    isSmallSavings,
    hasUsage,
  };
}

/**
 * Returns a short plain-language reason when Model downgrade is enabled but saves $0.
 */
export function explainZeroDowngrade(workloads: readonly WorkloadLine[]): string | null {
  if (workloads.length === 0) return null;
  const models = workloads.map(
    (w) => getModelById(w.modelId) ?? getDefaultModelForProvider(w.provider),
  );
  if (models.every((m) => m.tier === 'fast')) {
    return 'All lines are already on the fast tier.';
  }
  if (workloads.every((w) => w.qualityRequirement === 'frontier')) {
    return 'All lines are locked to "Must stay frontier".';
  }
  const hasBalancedBlocked = workloads.some(
    (w, i) => models[i].tier === 'balanced' && w.qualityRequirement === 'balanced',
  );
  if (hasBalancedBlocked) {
    return 'Balanced lines need "Cheapest that works" to step down to fast tier.';
  }
  return 'No eligible tier downgrade found for the current lines.';
}

/**
 * Formats integer cents as a clean USD currency string without floating-point drift.
 */
export function formatUsd(cents: number, options?: { showDecimals?: boolean }): string {
  const safe = Math.round(cents);
  const abs = Math.abs(safe);
  const rem = abs % 100;
  const showDecimals = options?.showDecimals ?? (abs > 0 && abs < 10_000 && rem !== 0);
  const sign = safe < 0 ? '-' : '';
  if (!showDecimals) {
    const roundedDollars = Math.round(abs / 100);
    return `${sign}$${roundedDollars.toLocaleString('en-US')}`;
  }
  const dollars = Math.floor(abs / 100);
  return `${sign}$${dollars.toLocaleString('en-US')}.${String(rem).padStart(2, '0')}`;
}

export function formatNumber(value: number): string {
  return Math.max(0, Math.round(value)).toLocaleString('en-US');
}

export function formatCompactTokens(tokens: number): string {
  const safe = Math.max(0, Math.round(tokens));
  if (safe >= 1_000_000_000) return `${(safe / 1_000_000_000).toFixed(1)}B`;
  if (safe >= 1_000_000) return `${(safe / 1_000_000).toFixed(1)}M`;
  if (safe >= 1_000) return `${(safe / 1_000).toFixed(0)}k`;
  return String(safe);
}

function parseMagnitudeNumber(rawNum: string, suffix?: string): number {
  const base = Number.parseFloat(rawNum.replace(/,/g, ''));
  if (!Number.isFinite(base)) return 0;
  const lower = (suffix ?? '').toLowerCase();
  if (lower === 'b' || lower === 'billion') return Math.round(base * 1_000_000_000);
  if (lower === 'm' || lower === 'million') return Math.round(base * 1_000_000);
  if (lower === 'k' || lower === 'thousand') return Math.round(base * 1_000);
  return Math.round(base);
}

function inferProvider(text: string): { provider: Provider; stated: boolean } {
  if (/\b(claude|anthropic|sonnet|opus|haiku)\b/i.test(text)) {
    return { provider: 'Anthropic', stated: true };
  }
  if (/\b(gemini|google|vertex|palm)\b/i.test(text)) {
    return { provider: 'Google', stated: true };
  }
  if (/\b(mistral|mixtral|pixtral|codestral)\b/i.test(text)) {
    return { provider: 'Mistral', stated: true };
  }
  if (/\b(deepseek)\b/i.test(text)) {
    return { provider: 'DeepSeek', stated: true };
  }
  if (/\b(groq|llama\s*on\s*groq)\b/i.test(text)) {
    return { provider: 'Groq', stated: true };
  }
  if (/\b(openai|gpt|chatgpt|o1|o3|o4)\b/i.test(text)) {
    return { provider: 'OpenAI', stated: true };
  }
  return { provider: 'OpenAI', stated: false };
}

function inferTaskType(text: string): { taskType: TaskType; stated: boolean } {
  if (/\b(agent|agents|agentic|multi-step|workflow|autonomous)\b/i.test(text)) {
    return { taskType: 'agentic', stated: true };
  }
  if (/\b(rag|retrieval|vector|knowledge\s*base|docs\s*q&a|q&a)\b/i.test(text)) {
    return { taskType: 'rag', stated: true };
  }
  if (/\b(code|coding|copilot|pr\s*review|refactor|developer)\b/i.test(text)) {
    return { taskType: 'code', stated: true };
  }
  if (/\b(summari[sz]e|summary|summaries|summarisation|summarization|digest)\b/i.test(text)) {
    return { taskType: 'summarisation', stated: true };
  }
  if (/\b(classif|extract|triage|tag|label|moderation|route|routing)\b/i.test(text)) {
    return { taskType: 'classification', stated: true };
  }
  if (/\b(chat|chatbot|support\s*bot|assistant|conversation)\b/i.test(text)) {
    return { taskType: 'chat', stated: true };
  }
  return { taskType: 'chat', stated: false };
}

function inferTierFromText(text: string): ModelTier {
  if (/\b(opus|frontier|largest|flagship|max\s*quality|pro|gpt-?4|o1|o3)\b/i.test(text)) {
    return 'frontier';
  }
  if (/\b(haiku|mini|flash|nano|fast|small|tiny|cheap|lite)\b/i.test(text)) {
    return 'fast';
  }
  return 'balanced';
}

function inferQuality(text: string, taskType: TaskType): {
  quality: QualityRequirement;
  stated: boolean;
} {
  if (/\b(must\s*stay\s*frontier|frontier\s*only|highest\s*quality|critical|zero\s*regression)\b/i.test(text)) {
    return { quality: 'frontier', stated: true };
  }
  if (/\b(cheapest|lowest\s*cost|budget|fast\s*enough)\b/i.test(text)) {
    return { quality: 'cheapest', stated: true };
  }
  if (/\b(good\s*enough|balanced|fine)\b/i.test(text)) {
    return { quality: 'balanced', stated: true };
  }
  if (taskType === 'classification') return { quality: 'cheapest', stated: false };
  if (taskType === 'code') return { quality: 'frontier', stated: false };
  return { quality: 'balanced', stated: false };
}

function taskDefaults(taskType: TaskType): {
  avgInput: number;
  avgOutput: number;
  cachePct: number;
  easyPct: number;
  batchPct: number;
  label: string;
} {
  switch (taskType) {
    case 'agentic':
      return {
        avgInput: 3_200,
        avgOutput: 700,
        cachePct: 50,
        easyPct: 40,
        batchPct: 10,
        label: 'Multi-step agent',
      };
    case 'rag':
      return {
        avgInput: 2_400,
        avgOutput: 350,
        cachePct: 55,
        easyPct: 50,
        batchPct: 10,
        label: 'RAG Q&A pipeline',
      };
    case 'code':
      return {
        avgInput: 2_800,
        avgOutput: 650,
        cachePct: 40,
        easyPct: 30,
        batchPct: 5,
        label: 'Code assistant',
      };
    case 'summarisation':
      return {
        avgInput: 2_000,
        avgOutput: 250,
        cachePct: 20,
        easyPct: 60,
        batchPct: 65,
        label: 'Document summarisation',
      };
    case 'classification':
      return {
        avgInput: 800,
        avgOutput: 120,
        cachePct: 35,
        easyPct: 80,
        batchPct: 50,
        label: 'Classification & extraction',
      };
    default:
      return {
        avgInput: 1_200,
        avgOutput: 300,
        cachePct: 30,
        easyPct: 50,
        batchPct: 10,
        label: 'Chat assistant',
      };
  }
}

function buildLineId(prefix: string, seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${prefix}-${(hash >>> 0).toString(36)}`;
}

/**
 * Deterministic local intake parser using regex keyword matching.
 * Never calls an LLM or network service. Marks each field as "stated" or "inferred".
 */
export function inferWorkloadFromText(
  rawText: string,
  existingCount: number,
): IntakeInference {
  const text = rawText.trim();
  const provenance: WorkloadProvenance = {};

  const providerMatch = inferProvider(text);
  provenance.provider = providerMatch.stated ? 'stated' : 'inferred';

  const taskMatch = inferTaskType(text);
  provenance.taskType = taskMatch.stated ? 'stated' : 'inferred';

  const defaults = taskDefaults(taskMatch.taskType);

  const modelTier = inferTierFromText(text);
  const model = getDefaultModelForProvider(providerMatch.provider, modelTier);
  provenance.modelId =
    providerMatch.stated && modelTier !== 'balanced' ? 'stated' : 'inferred';

  const qualityMatch = inferQuality(text, taskMatch.taskType);
  provenance.qualityRequirement = qualityMatch.stated ? 'stated' : 'inferred';

  // Detect optional multiplier like "3 agents"
  const agentCountMatch = text.match(/\b(\d+)\s+agents?\b/i);
  const multiplier = agentCountMatch ? clampInt(Number(agentCountMatch[1]), 1, 20) : 1;

  // Match explicit requests/month
  const reqRegex =
    /\b([\d,.]+)\s*(k|m|b|million|thousand|billion)?\s*(?:req(?:uest)?s?|calls?|tickets?|messages?|queries?|runs?)(?:\s*(?:\/|\s*per\s*|\s*a\s*)?(?:mo(?:nth)?|monthly))?/i;
  const reqMatch = text.match(reqRegex);

  // Match explicit input tokens
  const inputTokRegex =
    /\b([\d,.]+)\s*(k|m|b|million|thousand|billion)?\s*(?:input|prompt)\s*tokens?\b/i;
  const inputTokMatch = text.match(inputTokRegex);

  // Match explicit output tokens
  const outputTokRegex =
    /\b([\d,.]+)\s*(k|m|b|million|thousand|billion)?\s*(?:output|completion)\s*tokens?\b/i;
  const outputTokMatch = text.match(outputTokRegex);

  // Match generic tokens
  const genericTokRegex = /\b([\d,.]+)\s*(k|m|b|million|thousand|billion)?\s*tokens?\b/i;
  const genericTokMatch =
    !inputTokMatch && !outputTokMatch ? text.match(genericTokRegex) : null;

  // Cache hit percentage
  const cacheMatch = text.match(/\b(\d{1,3})\s*%\s*(?:cache|cached|cache\s*hit)/i);
  const cacheHitPct = cacheMatch ? clampInt(Number(cacheMatch[1]), 0, 100) : defaults.cachePct;
  provenance.cacheHitPct = cacheMatch ? 'stated' : 'inferred';

  // Batch friendly / percentage
  const batchPctMatch = text.match(/\b(\d{1,3})\s*%\s*(?:batch|async)/i);
  const batchKeyword = /\b(batch|async|offline|overnight)\b/i.test(text);
  const batchSharePct = batchPctMatch
    ? clampInt(Number(batchPctMatch[1]), 0, 100)
    : batchKeyword
      ? 75
      : defaults.batchPct;
  provenance.batchSharePct = batchPctMatch || batchKeyword ? 'stated' : 'inferred';

  provenance.easySharePct = 'inferred';

  let requestsPerMonth = 50_000;
  let avgInputTokens = defaults.avgInput;
  let avgOutputTokens = defaults.avgOutput;
  let inputTokensPerMonth = requestsPerMonth * avgInputTokens;
  let outputTokensPerMonth = requestsPerMonth * avgOutputTokens;

  if (reqMatch) {
    requestsPerMonth = Math.max(
      1,
      parseMagnitudeNumber(reqMatch[1], reqMatch[2]) * multiplier,
    );
    provenance.requestsPerMonth = 'stated';
  } else {
    provenance.requestsPerMonth = 'inferred';
  }

  if (inputTokMatch) {
    inputTokensPerMonth = Math.max(0, parseMagnitudeNumber(inputTokMatch[1], inputTokMatch[2]));
    provenance.inputTokensPerMonth = 'stated';
    if (!reqMatch) {
      requestsPerMonth = Math.max(1, Math.round(inputTokensPerMonth / defaults.avgInput));
      provenance.requestsPerMonth = 'inferred';
    }
    avgInputTokens = Math.max(0, Math.round(inputTokensPerMonth / Math.max(1, requestsPerMonth)));
    provenance.avgInputTokens = 'inferred';
  } else if (genericTokMatch) {
    inputTokensPerMonth = Math.max(
      0,
      parseMagnitudeNumber(genericTokMatch[1], genericTokMatch[2]),
    );
    provenance.inputTokensPerMonth = 'stated';
    if (!reqMatch) {
      requestsPerMonth = Math.max(1, Math.round(inputTokensPerMonth / defaults.avgInput));
      provenance.requestsPerMonth = 'inferred';
    }
    avgInputTokens = Math.max(0, Math.round(inputTokensPerMonth / Math.max(1, requestsPerMonth)));
    provenance.avgInputTokens = 'inferred';
  } else {
    inputTokensPerMonth = requestsPerMonth * avgInputTokens;
    provenance.avgInputTokens = 'inferred';
    provenance.inputTokensPerMonth = 'inferred';
  }

  if (outputTokMatch) {
    outputTokensPerMonth = Math.max(
      0,
      parseMagnitudeNumber(outputTokMatch[1], outputTokMatch[2]),
    );
    provenance.outputTokensPerMonth = 'stated';
    avgOutputTokens = Math.max(
      0,
      Math.round(outputTokensPerMonth / Math.max(1, requestsPerMonth)),
    );
    provenance.avgOutputTokens = 'inferred';
  } else {
    outputTokensPerMonth = requestsPerMonth * avgOutputTokens;
    provenance.avgOutputTokens = 'inferred';
    provenance.outputTokensPerMonth = 'inferred';
  }

  const labelPrefix = agentCountMatch ? `${multiplier}x ` : '';
  const line: WorkloadLine = {
    id: buildLineId('wl', `${text}-${existingCount}`),
    label: `${labelPrefix}${defaults.label}`.slice(0, 60),
    provider: providerMatch.provider,
    modelId: model.id,
    taskType: taskMatch.taskType,
    qualityRequirement: qualityMatch.quality,
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens,
    inputTokensPerMonth,
    outputTokensPerMonth,
    cacheHitPct,
    easySharePct: defaults.easyPct,
    batchSharePct,
    provenance,
  };

  const allTracked = Object.keys(provenance) as TrackedField[];
  const statedFields = allTracked.filter((f) => provenance[f] === 'stated');
  const inferredFields = allTracked.filter((f) => provenance[f] === 'inferred');

  const summary = `Added "${line.label}" (${line.provider} · ${model.name}) with ${statedFields.length} stated and ${inferredFields.length} inferred fields.`;

  return {
    line,
    summary,
    statedFields,
    inferredFields,
  };
}

export function validateEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function generateReportId(seedInput: string): string {
  const base = buildLineId('rep', `${seedInput}-${Date.now()}`);
  const timePart = Date.now().toString(36).slice(-4);
  return `${base.slice(4, 9)}${timePart}`;
}

export function getCheapestDemoModel(): DemoModel {
  return [...DEMO_MODELS].sort((a, b) => a.inputCentsPer1M - b.inputCentsPer1M)[0];
}
