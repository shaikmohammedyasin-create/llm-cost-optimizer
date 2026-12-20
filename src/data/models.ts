// Model registry: 6 providers × 3 tiers = 18 models.
//
// Pricing status (2026-12-20): OpenAI/Anthropic/Google/DeepSeek partially verified
// from official pricing pages (see .plan/pricing-research.md and PRICING_SOURCES.md).
// Mistral + Groq pricing could not be verified via webfetch on 2026-12-20 and are
// marked UNVERIFIED — do not treat those numbers as official.
// DeepSeek uses peak-hour rates; off-peak is 50% lower (documented assumption).
//
// Capability flags (verified):
// - cache-read: openai, anthropic, google, deepseek
// - batch:      openai, anthropic, google
// - deepseek: no cache-write price listed, no batch price listed
// - mistral/groq: UNVERIFIED (treated as no cache/batch support in engine)

import type { ModelSpec, ProviderId, Tier } from "@/lib/types";

const UNVERIFIED = "UNVERIFIED — pricing not verified from official source on 2026-12-20; placeholder only";

export const MODEL_REGISTRY: ModelSpec[] = [
  // OpenAI (verified 2026-12-20, Standard tier, short context <=272K)
  // Long context (>272K input): 2x short rates (documented). Cache write is advisory (excluded from lever).
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    tier: "flagship",
    inputCentsPerMtok: 800,
    outputCentsPerMtok: 4000,
    cacheReadCentsPerMtok: 40,
    cacheWriteCentsPerMtok: 1000, // 30-min cache write $10.00/MTok (advisory)
    batchDiscountPct: 50,
    source: "https://platform.openai.com/docs/pricing",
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
    source: "https://platform.openai.com/docs/pricing",
    checked: "2026-12-20",
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    tier: "smallest",
    inputCentsPerMtok: 10,
    outputCentsPerMtok: 50,
    cacheReadCentsPerMtok: 1,
    cacheWriteCentsPerMtok: 13, // rounds up from $0.125/MTok
    batchDiscountPct: 50,
    source: "https://platform.openai.com/docs/pricing",
    checked: "2026-12-20",
  },

  // Anthropic (verified 2026-12-20, standard service tier)
  // Haiku 5.5 >100K prompt tier: $0.50/$2.50 input/output (documented footnote).
  {
    id: "claude-fable-5-2",
    provider: "anthropic",
    tier: "flagship",
    inputCentsPerMtok: 800,
    outputCentsPerMtok: 4000,
    cacheReadCentsPerMtok: 20,
    cacheWriteCentsPerMtok: 1000,
    batchDiscountPct: 50,
    source: "https://www.anthropic.com/pricing",
    checked: "2026-12-20",
  },
  {
    id: "claude-sonnet-5-5",
    provider: "anthropic",
    tier: "mid",
    inputCentsPerMtok: 200,
    outputCentsPerMtok: 1000,
    cacheReadCentsPerMtok: 10,
    cacheWriteCentsPerMtok: 250,
    batchDiscountPct: 50,
    source: "https://www.anthropic.com/pricing",
    checked: "2026-12-20",
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    tier: "smallest",
    inputCentsPerMtok: 10,
    outputCentsPerMtok: 50,
    cacheReadCentsPerMtok: 1,
    cacheWriteCentsPerMtok: 13, // rounds up from $0.125/MTok (<=100K prompt)
    batchDiscountPct: 50,
    source: "https://www.anthropic.com/pricing",
    checked: "2026-12-20",
  },

  // Google Gemini (verified 2026-12-20)
  // Gemini 3.8 Flash rates expire 2026-12-31 -> $1.50/$7.50 from 2027-01-01 (documented).
  // Gemini 4 implicit caching only; 2027-01-12 writes bill 1.25x base input (advisory).
  {
    id: "gemini-4-carbon",
    provider: "google",
    tier: "flagship",
    inputCentsPerMtok: 400,
    outputCentsPerMtok: 2000,
    cacheReadCentsPerMtok: 20,
    cacheWriteCentsPerMtok: null, // implicit-only on Gemini 4
    batchDiscountPct: 50,
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    checked: "2026-12-20",
  },
  {
    id: "gemini-3.8-flash",
    provider: "google",
    tier: "mid",
    inputCentsPerMtok: 75,
    outputCentsPerMtok: 375,
    cacheReadCentsPerMtok: 8, // rounds up from $0.075/MTok
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: 50,
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    checked: "2026-12-20",
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    tier: "smallest",
    inputCentsPerMtok: 30,
    outputCentsPerMtok: 250,
    cacheReadCentsPerMtok: 3,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: 50,
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    checked: "2026-12-20",
  },

  // Mistral (UNVERIFIED 2026-12-20) — official pricing page not machine-readable via webfetch.
  {
    id: "mistral-frontier",
    provider: "mistral",
    tier: "flagship",
    inputCentsPerMtok: 200,
    outputCentsPerMtok: 600,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: UNVERIFIED,
    checked: "2026-12-20",
  },
  {
    id: "mistral-medium",
    provider: "mistral",
    tier: "mid",
    inputCentsPerMtok: 40,
    outputCentsPerMtok: 200,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: UNVERIFIED,
    checked: "2026-12-20",
  },
  {
    id: "mistral-small",
    provider: "mistral",
    tier: "smallest",
    inputCentsPerMtok: 10,
    outputCentsPerMtok: 30,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: UNVERIFIED,
    checked: "2026-12-20",
  },

  // DeepSeek (verified 2026-12-20, peak-hour rates; off-peak is 50% lower)
  // No cache-write price listed; no batch pricing listed.
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    tier: "flagship",
    inputCentsPerMtok: 132,
    outputCentsPerMtok: 396,
    cacheReadCentsPerMtok: 5, // rounds up from $0.044/MTok
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: "https://api-docs.deepseek.com/quick_start/pricing",
    checked: "2026-12-20",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    tier: "mid",
    inputCentsPerMtok: 30,
    outputCentsPerMtok: 120,
    cacheReadCentsPerMtok: 1, // rounds up from $0.006/MTok
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: "https://api-docs.deepseek.com/quick_start/pricing",
    checked: "2026-12-20",
  },
  {
    id: "deepseek-v4-mini",
    provider: "deepseek",
    tier: "smallest",
    inputCentsPerMtok: 14,
    outputCentsPerMtok: 28,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: UNVERIFIED,
    checked: "2026-12-20",
  },

  // Groq (UNVERIFIED 2026-12-20) — pricing page not machine-readable via webfetch.
  {
    id: "groq-frontier",
    provider: "groq",
    tier: "flagship",
    inputCentsPerMtok: 200,
    outputCentsPerMtok: 800,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: UNVERIFIED,
    checked: "2026-12-20",
  },
  {
    id: "groq-balanced",
    provider: "groq",
    tier: "mid",
    inputCentsPerMtok: 30,
    outputCentsPerMtok: 100,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: UNVERIFIED,
    checked: "2026-12-20",
  },
  {
    id: "groq-instant",
    provider: "groq",
    tier: "smallest",
    inputCentsPerMtok: 5,
    outputCentsPerMtok: 10,
    cacheReadCentsPerMtok: null,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: UNVERIFIED,
    checked: "2026-12-20",
  },
];

/** Downgrade target: one tier down within the same provider. */
const TIER_DOWN: Record<Tier, Tier> = {
  flagship: "mid",
  mid: "smallest",
  smallest: "smallest",
};

export interface RegistryIndex {
  byId: Map<string, ModelSpec>;
  byProviderAndTier: Map<ProviderId, Partial<Record<Tier, ModelSpec>>>;
}

export function buildRegistryIndex(registry: ModelSpec[] = MODEL_REGISTRY): RegistryIndex {
  const byId = new Map(registry.map((m) => [m.id, m] as const));
  const byProviderAndTier = new Map<ProviderId, Partial<Record<Tier, ModelSpec>>>();
  for (const m of registry) {
    const per = byProviderAndTier.get(m.provider) ?? {};
    per[m.tier] = m;
    byProviderAndTier.set(m.provider, per);
  }
  return { byId, byProviderAndTier };
}

export function getModel(index: RegistryIndex, modelId: string): ModelSpec | undefined {
  return index.byId.get(modelId);
}

export function getDowngradedModel(index: RegistryIndex, model: ModelSpec): ModelSpec {
  return index.byProviderAndTier.get(model.provider)?.[TIER_DOWN[model.tier]] ?? model;
}

export function getSmallestModel(index: RegistryIndex, provider: ProviderId): ModelSpec | undefined {
  return index.byProviderAndTier.get(provider)?.smallest;
}
