import type { ModelSpec, ProviderId, Tier } from "@/lib/types";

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
    inputCentsPerMtok: 10,
    outputCentsPerMtok: 50,
    cacheReadCentsPerMtok: 1,
    cacheWriteCentsPerMtok: 13,
    batchDiscountPct: 50,
    source: OFFICIAL.openai,
    checked: "2026-12-20",
  },

  // Anthropic (verified 2026-12-20, standard service tier)
  {
    id: "claude-fable-5-2",
    provider: "anthropic",
    tier: "flagship",
    inputCentsPerMtok: 800,
    outputCentsPerMtok: 4000,
    cacheReadCentsPerMtok: 20,
    cacheWriteCentsPerMtok: 1000,
    batchDiscountPct: 50,
    source: OFFICIAL.anthropic,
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
    source: OFFICIAL.anthropic,
    checked: "2026-12-20",
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    tier: "smallest",
    inputCentsPerMtok: 10,
    outputCentsPerMtok: 50,
    cacheReadCentsPerMtok: 1,
    cacheWriteCentsPerMtok: 13,
    batchDiscountPct: 50,
    source: OFFICIAL.anthropic,
    checked: "2026-12-20",
  },

  // Google Gemini (verified 2026-12-20)
  {
    id: "gemini-4-carbon",
    provider: "google",
    tier: "flagship",
    inputCentsPerMtok: 400,
    outputCentsPerMtok: 2000,
    cacheReadCentsPerMtok: 20,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: 50,
    source: OFFICIAL.google,
    checked: "2026-12-20",
  },
  {
    id: "gemini-3.8-flash",
    provider: "google",
    tier: "mid",
    inputCentsPerMtok: 75,
    outputCentsPerMtok: 375,
    cacheReadCentsPerMtok: 8,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: 50,
    source: OFFICIAL.google,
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
    source: OFFICIAL.google,
    checked: "2026-12-20",
  },

  // Mistral (verified 2026-12-20 from official pricing page)
  {
    id: "mistral-large-4",
    provider: "mistral",
    tier: "flagship",
    inputCentsPerMtok: 70,
    outputCentsPerMtok: 210,
    cacheReadCentsPerMtok: 7,
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null, // no batch discount shown on official page
    source: OFFICIAL.mistral,
    checked: "2026-12-20",
  },
  {
    id: "mistral-5-flash",
    provider: "mistral",
    tier: "mid",
    inputCentsPerMtok: 21,
    outputCentsPerMtok: 60,
    cacheReadCentsPerMtok: 3, // $0.025/MTok rounds up to 3 cents for integer-cents registry
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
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
    batchDiscountPct: null, // batch unsupported unless verified
    source: OFFICIAL.mistral,
    checked: "2026-12-20",
  },

  // DeepSeek (verified 2026-12-20, peak-hour rates; off-peak is 50% lower).
  // Only 2 active models on official pricing page; no third tier is fabricated.
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    tier: "flagship",
    inputCentsPerMtok: 132,
    outputCentsPerMtok: 396,
    cacheReadCentsPerMtok: 5, // $0.044/MTok rounds up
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
    cacheReadCentsPerMtok: 1, // $0.006/MTok rounds up
    cacheWriteCentsPerMtok: null,
    batchDiscountPct: null,
    source: OFFICIAL.deepseek,
    checked: "2026-12-20",
  },

  // Groq (verified pricing from Groq console models page 2026-12-20).
  // Batch/cache discount support not explicitly confirmed on official pricing page;
  // treated as no-op in engine (null capability flags).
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
  label: `${PROVIDER_LABELS[m.provider]} · ${m.id} (${m.tier})`,
  provider: m.provider,
  tier: m.tier,
}));
