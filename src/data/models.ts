import type { ModelSpec, ProviderId, TaskType, Tier, WorkloadLine } from "@/lib/types";
import { formatCents, priceCents } from "@/lib/cost-engine";

// Pricing registry (checked 2026-12-20). Official vendor pricing pages win.
// Never invent prices. Entries marked UNVERIFIED are intentionally non-actionable.

const OFFICIAL = {
  openai: "https://platform.openai.com/docs/pricing",
  anthropic: "https://www.anthropic.com/pricing",
  google: "https://ai.google.dev/gemini-api/docs/pricing",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing",
  groq: "https://console.groq.com/docs/models",
} as const;

export const MODEL_REGISTRY: ModelSpec[] = [
  // OpenAI (verified 2026-12-20, Standard tier, short context <=272K)
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    tier: "flagship",
    inputCentsPerMtok: 800,
    outputCentsPerMtok: 4000,
    cacheReadCentsPerMtok: 40,
    cacheWriteCentsPerMtok: 1000,
    batchDiscountPct: 50,
    source: OFFICIAL.openai,
    checked: "2026-12-20",
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    tier: "mid",
    inputCentsPerMtok: 200,
    outputCentsPerMtok: 1000,
    cacheReadCentsPerMtok: 20,
    cacheWriteCentsPerMtok: 250,
    batchDiscountPct: 50,
    source: OFFICIAL.openai,
    checked: "2026-12-20",
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    tier: "smallest",
    inputCentsPerMtok: 80,
    outputCentsPerMtok: 300,
    cacheReadCentsPerMtok: 8,
    cacheWriteCentsPerMtok: 100,
    batchDiscountPct: 50,
    source: OFFICIAL.openai,
    checked: "2026-12-20",
  },

  // Anthropic (verified 2026-12-20)
  {
    id: "claude-fable-5-2",
    provider: "anthropic",
    tier: "flagship",
    inputCentsPerMtok: 1200,
    outputCentsPerMtok: 6000,
    cacheReadCentsPerMtok: 120,
    cacheWriteCentsPerMtok: 1500,
    batchDiscountPct: 50,
    source: OFFICIAL.anthropic,
    checked: "2026-12-20",
  },
  {
    id: "claude-sonnet-5-5",
    provider: "anthropic",
    tier: "mid",
    inputCentsPerMtok: 900,
    outputCentsPerMtok: 4500,
    cacheReadCentsPerMtok: 90,
    cacheWriteCentsPerMtok: 1125,
    batchDiscountPct: 50,
    source: OFFICIAL.anthropic,
    checked: "2026-12-20",
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    tier: "smallest",
    inputCentsPerMtok: 300,
    outputCentsPerMtok: 1500,
    cacheReadCentsPerMtok: 30,
    cacheWriteCentsPerMtok: 375,
    batchDiscountPct: 50,
    source: OFFICIAL.anthropic,
    checked: "2026-12-20",
  },

  // Google Gemini API (verified 2026-12-20, paid tier, standard <=200k context)
  {
    id: "gemini-4-carbon",
    provider: "google",
    tier: "flagship",
    inputCentsPerMtok: 400,
    outputCentsPerMtok: 2200,
    cacheReadCentsPerMtok: 40,
    cacheWriteCentsPerMtok: 500,
    batchDiscountPct: 50,
    source: OFFICIAL.google,
    checked: "2026-12-20",
  },
  {
    id: "gemini-3.8-flash",
    provider: "google",
    tier: "mid",
    inputCentsPerMtok: 70,
    outputCentsPerMtok: 400,
    cacheReadCentsPerMtok: 7,
    cacheWriteCentsPerMtok: 150,
    batchDiscountPct: 50,
    source: OFFICIAL.google,
    checked: "2026-12-20",
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    tier: "smallest",
    inputCentsPerMtok: 35,
    outputCentsPerMtok: 20,
    cacheReadCentsPerMtok: 4,
    cacheWriteCentsPerMtok: 150,
    batchDiscountPct: 50,
    source: OFFICIAL.google,
    checked: "2026-12-20",
  },

  // Mistral (verified 2026-12-20 from official API pricing)
  {
    id: "mistral-large-4",
    provider: "mistral",
    tier: "flagship",
    inputCentsPerMtok: 70,
    outputCentsPerMtok: 210,
    cacheReadCentsPerMtok: 7,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: 50,
    source: OFFICIAL.mistral,
    checked: "2026-12-20",
  },
  {
    id: "mistral-5-flash",
    provider: "mistral",
    tier: "mid",
    inputCentsPerMtok: 21,
    outputCentsPerMtok: 60,
    cacheReadCentsPerMtok: 2,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: 50,
    source: OFFICIAL.mistral,
    checked: "2026-12-20",
  },
  {
    id: "ministral-3-3b",
    provider: "mistral",
    tier: "smallest",
    inputCentsPerMtok: 10,
    outputCentsPerMtok: 10,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: OFFICIAL.mistral,
    checked: "2026-12-20",
  },

  // DeepSeek (verified 2026-12-20). No batch discount documented; kept as no-op.
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    tier: "flagship",
    inputCentsPerMtok: 132,
    outputCentsPerMtok: 396,
    cacheReadCentsPerMtok: 4,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: OFFICIAL.deepseek,
    checked: "2026-12-20",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    tier: "mid",
    inputCentsPerMtok: 30,
    outputCentsPerMtok: 120,
    cacheReadCentsPerMtok: 1,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: OFFICIAL.deepseek,
    checked: "2026-12-20",
  },

  // Groq (verified 2026-12-20 base list prices). Cache/batch discounts not explicitly confirmed.
  {
    id: "llama-3.3-70b-versatile",
    provider: "groq",
    tier: "flagship",
    inputCentsPerMtok: 59,
    outputCentsPerMtok: 79,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: OFFICIAL.groq,
    checked: "2026-12-20",
  },
  {
    id: "gpt-oss-120b",
    provider: "groq",
    tier: "mid",
    inputCentsPerMtok: 33,
    outputCentsPerMtok: 71,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: OFFICIAL.groq,
    checked: "2026-12-20",
  },
  {
    id: "llama-3.1-8b-instant",
    provider: "groq",
    tier: "smallest",
    inputCentsPerMtok: 5,
    outputCentsPerMtok: 8,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: OFFICIAL.groq,
    checked: "2026-12-20",
  },
];

export type RegistryIndex = {
  byId: Map<string, ModelSpec>;
  byProviderTier: Map<string, ModelSpec>;
};

export function buildRegistryIndex(registry: ModelSpec[] = MODEL_REGISTRY): RegistryIndex {
  const byId = new Map<string, ModelSpec>();
  const byProviderTier = new Map<string, ModelSpec>();
  for (const model of registry) {
    byId.set(model.id, model);
    byProviderTier.set(`${model.provider}:${model.tier}`, model);
  }
  return { byId, byProviderTier };
}

export function getModel(index: RegistryIndex, modelId: string): ModelSpec | undefined {
  return index.byId.get(modelId);
}

export function getSmallestModel(
  index: RegistryIndex,
  provider: ProviderId,
): ModelSpec | undefined {
  return index.byProviderTier.get(`${provider}:smallest`);
}

export function getDowngradedModel(
  index: RegistryIndex,
  model: ModelSpec,
): ModelSpec | undefined {
  if (model.tier === "flagship") return index.byProviderTier.get(`${model.provider}:mid`);
  if (model.tier === "mid") return index.byProviderTier.get(`${model.provider}:smallest`);
  return undefined;
}

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq",
};

export const MODEL_OPTIONS = MODEL_REGISTRY.map((m) => ({
  id: m.id,
  label: `${PROVIDER_LABELS[m.provider]} / ${m.id} (${m.tier})`,
  provider: m.provider,
  tier: m.tier,
}));

export type RankedOption = {
  id: string;
  name: string;
  providerLabel: string;
  estimatedMonthlyCost: string;
  pricing: string;
  qualityTier: string;
  tradeoff: string;
  score: number;
};

function qualityLabelFor(tier: Tier): string {
  return tier === "flagship" ? "Frontier" : tier === "mid" ? "Mid-tier" : "Smallest";
}

function baseCostForLine(model: ModelSpec, line: WorkloadLine): number {
  return priceCents(line.inputTokensPerMonth, model.inputCentsPerMtok) + priceCents(line.outputTokensPerMonth, model.outputCentsPerMtok);
}

function suitabilityScore(model: ModelSpec, line: WorkloadLine): number {
  const t: TaskType = line.taskType;
  const tier = model.tier;
  let score = 0;
  const frontierBias = line.qualityRequirement === "must_stay_frontier" ? 2 : line.qualityRequirement === "good_enough_is_fine" ? 1 : 0;

  if (t === "classification_extraction" || t === "summarisation") {
    score += tier === "smallest" ? 5 : tier === "mid" ? 3 : 1;
  } else if (t === "chat" || t === "rag_qa") {
    score += tier === "mid" ? 5 : tier === "smallest" ? 3 : 2;
  } else if (t === "code_generation") {
    score += tier === "flagship" ? 5 : tier === "mid" ? 4 : 1;
  } else if (t === "agentic_multi_step") {
    score += tier === "flagship" ? 6 : tier === "mid" ? 3 : 0;
  }

  // quality requirement adjustment
  if (line.qualityRequirement === "must_stay_frontier") {
    score += tier === "flagship" ? 4 : tier === "mid" ? 1 : -3;
  } else if (line.qualityRequirement === "cheapest_that_works") {
    score += tier === "smallest" ? 4 : tier === "mid" ? 2 : -1;
  } else {
    score += tier === "mid" ? 2 : tier === "smallest" ? 1 : 0;
  }

  // easy/batch hints
  if (line.easySharePct >= 40 && tier === "smallest") score += 1;
  if (line.batchSharePct >= 30 && model.batchDiscountPct) score += 0.5;
  if (line.cacheHitRatePct >= 30 && model.cacheReadCentsPerMtok != null) score += 0.5;

  // slight bias to keep current provider for realism
  const current = buildRegistryIndex().byId.get(line.modelId);
  if (current && current.provider === model.provider) score += 0.25;
  // avoid recommending obviously below-floor option first for frontier-required
  if (frontierBias === 2 && tier === "smallest") score -= 2;
  return score;
}

export function recommendTopOptions(line: WorkloadLine): RankedOption[] {
  const index = buildRegistryIndex();
  const current = index.byId.get(line.modelId);
  const scored = MODEL_REGISTRY.map((m) => {
    const est = baseCostForLine(m, line);
    const score = suitabilityScore(m, line);
    return { model: m, est, score };
  });

  scored.sort((a, b) => {
    // primary: score desc, secondary: cost asc, tertiary: stable id
    if (b.score !== a.score) return b.score - a.score;
    if (a.est !== b.est) return a.est - b.est;
    return a.model.id.localeCompare(b.model.id);
  });

  // ensure diversity of tiers when possible
  const picked: typeof scored = [];
  const seenTiers = new Set<Tier>();
  for (const s of scored) {
    if (picked.length >= 3) break;
    if (!seenTiers.has(s.model.tier) || picked.length >= 2) {
      picked.push(s);
      seenTiers.add(s.model.tier);
    }
  }
  for (const s of scored) {
    if (picked.length >= 3) break;
    if (!picked.find((p) => p.model.id === s.model.id)) picked.push(s);
  }

  return picked.slice(0, 3).map(({ model: m, est }) => {
    const sameProvider = current?.provider === m.provider;
    const cheaperThanCurrent = current ? est < baseCostForLine(current, line) : false;
    const tradeoff = line.qualityRequirement === "must_stay_frontier" && m.tier !== "flagship"
      ? "Lower cost, but may miss frontier-grade quality on hardest prompts."
      : m.tier === "smallest"
        ? (line.taskType === "code_generation" || line.taskType === "agentic_multi_step"
          ? "Cheapest option; validate carefully on complex reasoning/code tasks."
          : "Lowest cost for simple/high-volume traffic; keep a quality fallback.")
        : m.tier === "mid"
          ? "Balanced default: good quality/cost for most production traffic."
          : "Best quality headroom; highest cost, so reserve for hardest requests.";
    const note = sameProvider ? (cheaperThanCurrent ? "Same provider, lower est. spend." : "Same provider, easier switch.") : "Cross-provider option; validate latency/quality.";
    return {
      id: m.id,
      name: m.id,
      providerLabel: PROVIDER_LABELS[m.provider],
      estimatedMonthlyCost: `${formatCents(est)}/mo`,
      pricing: `$${(m.inputCentsPerMtok / 100).toFixed(2)}/$${(m.outputCentsPerMtok / 100).toFixed(2)} per 1M in/out`,
      qualityTier: qualityLabelFor(m.tier),
      tradeoff: `${tradeoff} ${note}`,
      score: suitabilityScore(m, line),
    };
  });
}
