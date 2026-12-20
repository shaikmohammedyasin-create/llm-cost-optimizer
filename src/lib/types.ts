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
  /** Cache-WRITE price in integer cents/MTok, or null. (Advisory only; write cost is amortised and excluded from the caching lever — documented assumption.) */
  cacheWriteCentsPerMtok: number | null;
  /** Batch discount percentage 0–100 (e.g. 50 = 50% off), or null if no batch API. */
  batchDiscountPct: number | null;
  /** Official pricing source URL. */
  source: string;
  /** YYYY-MM-DD the source was checked. */
  checked: string;
}

export interface WorkloadLine {
  label: string;
  modelId: string;
  inputTokensPerMonth: number;
  outputTokensPerMonth: number;
  /** 0–100. Fraction of input tokens that would hit the prompt cache. */
  cacheHitRatePct: number;
  /** 0–100. Fraction of traffic that is "easy" and can be routed to the smallest model. */
  easySharePct: number;
  /** 0–100. Fraction of total traffic that is batch-eligible (total-traffic basis). Clamped so easySharePct + effective batch share <= 100 in the engine. */
  batchSharePct: number;
}

export interface LeverSettings {
  /** Move all non-routed traffic down one tier (same provider). No-op at smallest tier. */
  downgrade: boolean;
  /** Route the easy-share traffic to the smallest model in the provider. */
  routing: boolean;
  /** Price cache-hit input tokens at the cache-READ rate. No-op if provider lacks caching. */
  caching: boolean;
  /** Apply the provider's batch discount to the batch-eligible segment. No-op if provider lacks batch. */
  batch: boolean;
  /**
   * Meterline flat discount on the optimised total. Assumption (not verified pricing) —
   * the lever output is always labelled as an assumption.
   */
  meterlineDiscountPct: number;
}

export interface LeverSavings {
  downgradeCents: number;
  routingCents: number;
  cachingCents: number;
  batchCents: number;
  meterlineCents: number;
  /** Sum of the five levers. Equals baselineCents - optimisedCents exactly. */
  totalSavingsCents: number;
}

export interface LineResult {
  label: string;
  modelId: string;
  baselineCents: number;
  optimisedCents: number;
  savingsCents: number;
  levers: LeverSavings;
  /** Human-readable notes: clamps, unsupported features, assumptions. */
  notes: string[];
}

export interface WorkloadResult {
  baselineCents: number;
  optimisedCents: number;
  savingsCents: number;
  /** Aggregate lever savings across lines (meterline applied once at workload level). */
  levers: LeverSavings;
  lines: LineResult[];
  notes: string[];
}
