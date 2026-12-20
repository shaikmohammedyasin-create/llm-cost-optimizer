// Pure types shared by the cost engine and Zod schemas.
// All money math is integer cents; all share math is integer basis points.
// No LLM, no floating point in the pricing path.

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type Tier = "flagship" | "mid" | "smallest";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multi_step";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough_is_fine"
  | "cheapest_that_works";

export interface ModelSpec {
  /** Stable model id, e.g. "gpt-6.3-astra". */
  id: string;
  provider: ProviderId;
  tier: Tier;
  /** Integer cents per 1M input tokens. */
  inputCentsPerMtok: number;
  /** Integer cents per 1M output tokens. */
  outputCentsPerMtok: number;
  /** Cache-READ price in integer cents/MTok, or null if the provider has no prompt caching. */
  cacheReadCentsPerMtok: number | null;
  /** Cache-WRITE price in integer cents/MTok, or null. (Advisory only; write cost is amortised and excluded from the caching lever - documented assumption.) */
  cacheWriteCentsPerMtok: number | null;
  /** Batch discount percentage 0-100 (e.g. 50 = 50% off), or null if no batch API. */
  batchDiscountPct: number | null;
  /** Official pricing source URL. */
  source: string;
  /** YYYY-MM-DD the source was checked. */
  checked: string;
}

export interface WorkloadLine {
  label: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Chosen model id from the registry. */
  modelId: string;
  requestsPerMonth?: number;
  avgInputTokens?: number;
  avgOutputTokens?: number;
  inputTokensPerMonth: number;
  outputTokensPerMonth: number;
  /** 0-100. Percent of input tokens expected to hit prompt cache. */
  cacheHitRatePct: number;
  /** 0-100. Share of requests that are "easy" and can be routed to a smaller model. */
  easySharePct: number;
  /** 0-100. Share of requests that can be batched (async). */
  batchSharePct: number;
}

export interface LeverSettings {
  /** Apply model-downgrade lever (remaining traffic moves down one tier). */
  downgrade: boolean;
  /** Apply routing lever (easyShare routed to smallest same-provider model). */
  routing: boolean;
  /** Apply prompt-caching lever (cacheHitRate on remaining standard input). */
  caching: boolean;
  /** Apply batch lever (batchShare on remaining traffic, clamped vs easyShare). */
  batch: boolean;
  /** 0-100. Meterline flat discount applied ONCE at workload level (labeled assumption). */
  meterlineDiscountPct: number;
}

export interface LeverBreakdown {
  downgradeCents: number;
  routingCents: number;
  cachingCents: number;
  batchCents: number;
  /** Always 0 at line level (meterline is applied at workload level). Present for explicitness. */
  meterlineCents: number;
  totalSavingsCents: number;
}

export interface LineResult {
  label: string;
  modelId: string;
  baselineCents: number;
  optimisedCents: number;
  savingsCents: number;
  levers: LeverBreakdown;
  notes: string[];
}

export interface WorkloadResult {
  lines: LineResult[];
  baselineCents: number;
  optimisedCents: number;
  savingsCents: number;
  levers: LeverBreakdown;
  notes: string[];
}
