import type {
  CalculatorState,
  DemoModel,
  LeverConfig,
  ModelTier,
  Provider,
  QualityRequirement,
  TaskType,
  TrackedField,
  WorkloadLine,
} from '../types';
import type { ProviderId, Tier as EngineTier } from '@/lib/types';
import { MODEL_REGISTRY } from '@/data/models';

export const PROVIDERS: readonly Provider[] = [
  'OpenAI',
  'Anthropic',
  'Google',
  'Mistral',
  'DeepSeek',
  'Groq',
] as const;

export const TIER_LABELS: Record<ModelTier, string> = {
  fast: 'Fast tier',
  balanced: 'Balanced tier',
  frontier: 'Frontier tier',
};

export const TASK_OPTIONS: readonly { value: TaskType; label: string }[] = [
  { value: 'chat', label: 'Chat' },
  { value: 'classification', label: 'Classification / extraction' },
  { value: 'summarisation', label: 'Summarisation' },
  { value: 'code', label: 'Code generation' },
  { value: 'rag', label: 'RAG Q&A' },
  { value: 'agentic', label: 'Agentic multi-step' },
] as const;

export const QUALITY_OPTIONS: readonly {
  value: QualityRequirement;
  label: string;
  hint: string;
}[] = [
  {
    value: 'frontier',
    label: 'Must stay frontier',
    hint: 'No model downgrade applied.',
  },
  {
    value: 'balanced',
    label: 'Good enough is fine',
    hint: 'Eligible for balanced-tier downgrade.',
  },
  {
    value: 'cheapest',
    label: 'Cheapest that works',
    hint: 'Eligible for fast-tier downgrade.',
  },
] as const;

export const FIELD_LABELS: Record<TrackedField, string> = {
  provider: 'Provider',
  modelId: 'Model',
  taskType: 'Task type',
  qualityRequirement: 'Quality',
  requestsPerMonth: 'Requests / month',
  avgInputTokens: 'Avg input tokens',
  avgOutputTokens: 'Avg output tokens',
  inputTokensPerMonth: 'Input tokens / mo',
  outputTokensPerMonth: 'Output tokens / mo',
  cacheHitPct: 'Cache hit %',
  easySharePct: 'Easy share %',
  batchSharePct: 'Batch share %',
};

/**
 * Real model catalog (built from the verified registry) and verified rates (USD cents per 1M tokens).
 * These do NOT represent real provider pricing or model names.
 */
const PROVIDER_LABELS: Record<ProviderId, Provider> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google',
  mistral: 'Mistral',
  deepseek: 'DeepSeek',
  groq: 'Groq',
};

const TIER_MAP: Record<EngineTier, ModelTier> = {
  flagship: 'frontier',
  mid: 'balanced',
  smallest: 'fast',
};

/**
 * The REAL model registry (src/data/models.ts) exposed in the UI's shape.
 * Prices are the verified integer cents-per-1M-token values; nothing here
 * is invented.
 */
export const DEMO_MODELS: readonly DemoModel[] = MODEL_REGISTRY.map((model) => ({
  id: model.id,
  provider: PROVIDER_LABELS[model.provider],
  name: model.id,
  tier: TIER_MAP[model.tier],
  inputCentsPer1M: model.inputCentsPerMtok,
  outputCentsPer1M: model.outputCentsPerMtok,
}));
export const INTAKE_EXAMPLES: readonly string[] = [
  '3 agents on GPT for 40k requests/month',
  'Claude Sonnet, 2M input tokens, RAG',
  'Summarize 120k tickets monthly on Google, batch friendly',
  'Code review copilot on DeepSeek, 250k requests/month, 40% cache hit',
] as const;

export const DEFAULT_LEVERS: LeverConfig = {
  modelDowngrade: true,
  smartRouting: true,
  promptCaching: true,
  batchProcessing: false,
  meterlineDiscountPct: 0,
};

export const MAX_WORKLOAD_LINES = 6;
export const MAX_INTAKE_LENGTH = 1500;
export const METERLINE_CTA_THRESHOLD_CENTS = 100_000; // $1,000.00 / month

export const SEED_WORKLOADS: readonly WorkloadLine[] = [
  {
    id: 'seed-support-rag',
    label: 'Support docs Q&A',
    provider: 'OpenAI',
    modelId: 'gpt-6.2-sol',
    taskType: 'rag',
    qualityRequirement: 'balanced',
    requestsPerMonth: 120_000,
    avgInputTokens: 1_800,
    avgOutputTokens: 320,
    inputTokensPerMonth: 216_000_000,
    outputTokensPerMonth: 38_400_000,
    cacheHitPct: 45,
    easySharePct: 55,
    batchSharePct: 10,
  },
] as const;

export const DEFAULT_CALCULATOR_STATE: CalculatorState = {
  intakeText: '',
  workloads: SEED_WORKLOADS.map((line) => ({ ...line })),
  levers: { ...DEFAULT_LEVERS },
  email: '',
};

export const SOURCES_NOTE_ITEMS: readonly {
  title: string;
  body: string;
}[] = [
  {
    title: 'Demo pricing registry only',
    body: 'Pricing comes from the verified registry (src/data/models.ts), checked 2026-12-20 against official vendor pages. Batch and cache discounts are applied only where the provider publishes a verified rate.',
  },
  {
    title: 'Deterministic integer-cents math',
    body: 'Every estimate is computed synchronously in TypeScript using integer cents and explicit lever percentages. No LLM is ever invoked in the pricing path.',
  },
  {
    title: 'Production registry contract',
    body: 'In a live deployment, each model price links to a dated provider rate card and records input, output, cached read, and batch discounts separately.',
  },
] as const;

export const METERLINE_INFO_ITEMS: readonly {
  title: string;
  body: string;
}[] = [
  {
    title: 'Optional managed discount layer',
    body: 'Meterline aggregates committed token volume when teams want lower per-token rates without rewriting application code. It is always optional.',
  },
  {
    title: 'Why the threshold exists',
    body: 'Squeeze only surfaces the Meterline checkout option when estimated monthly savings exceed $1,000. Below that mark, model selection, routing, and caching usually cover the win directly.',
  },
  {
    title: 'Demo boundary',
    body: 'No checkout, billing, or external submission exists in this preview. Every change stays inside your browser localStorage.',
  },
] as const;

export function getModelById(modelId: string): DemoModel | undefined {
  return DEMO_MODELS.find((m) => m.id === modelId);
}

export function getModelsForProvider(provider: Provider): DemoModel[] {
  return DEMO_MODELS.filter((m) => m.provider === provider);
}

export function getDefaultModelForProvider(
  provider: Provider,
  tier: ModelTier = 'balanced',
): DemoModel {
  const match = DEMO_MODELS.find((m) => m.provider === provider && m.tier === tier);
  if (match) return match;
  return DEMO_MODELS.find((m) => m.provider === provider) ?? DEMO_MODELS[0];
}
