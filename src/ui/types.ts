export type Provider =
  | 'OpenAI'
  | 'Anthropic'
  | 'Google'
  | 'Mistral'
  | 'DeepSeek'
  | 'Groq';

export type ModelTier = 'fast' | 'balanced' | 'frontier';

export interface DemoModel {
  id: string;
  provider: Provider;
  name: string;
  tier: ModelTier;
  /** Illustrative demo input price in integer USD cents per 1M tokens. */
  inputCentsPer1M: number;
  /** Illustrative demo output price in integer USD cents per 1M tokens. */
  outputCentsPer1M: number;
}

export type TaskType =
  | 'chat'
  | 'classification'
  | 'summarisation'
  | 'code'
  | 'rag'
  | 'agentic';

export type QualityRequirement = 'frontier' | 'balanced' | 'cheapest';

export type FieldProvenance = 'stated' | 'inferred';

export type TrackedField =
  | 'provider'
  | 'modelId'
  | 'taskType'
  | 'qualityRequirement'
  | 'requestsPerMonth'
  | 'avgInputTokens'
  | 'avgOutputTokens'
  | 'inputTokensPerMonth'
  | 'outputTokensPerMonth'
  | 'cacheHitPct'
  | 'easySharePct'
  | 'batchSharePct';

export type WorkloadProvenance = Partial<Record<TrackedField, FieldProvenance>>;

export interface WorkloadLine {
  id: string;
  label: string;
  provider: Provider;
  modelId: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  inputTokensPerMonth: number;
  outputTokensPerMonth: number;
  cacheHitPct: number;
  easySharePct: number;
  batchSharePct: number;
  /** Tracks which fields were explicitly stated vs inferred from plain-English intake. */
  provenance?: WorkloadProvenance;
}

export interface LeverConfig {
  modelDowngrade: boolean;
  smartRouting: boolean;
  promptCaching: boolean;
  batchProcessing: boolean;
  meterlineDiscountPct: number;
}

export type LeverKey =
  | 'modelDowngrade'
  | 'smartRouting'
  | 'promptCaching'
  | 'batchProcessing'
  | 'meterline';

export interface LeverBreakdown {
  key: LeverKey;
  label: string;
  description: string;
  enabled: boolean;
  savingsCents: number;
}

export interface LineCostResult {
  lineId: string;
  label: string;
  provider: Provider;
  modelName: string;
  baselineCents: number;
  optimizedCents: number;
  savingsCents: number;
  downgradeSavingsCents: number;
  routingSavingsCents: number;
  cachingSavingsCents: number;
  batchSavingsCents: number;
  meterlineSavingsCents: number;
  inputTokensPerMonth: number;
  outputTokensPerMonth: number;
}

export interface OpportunityItem {
  id: string;
  title: string;
  detail: string;
  savingsCents: number;
  leverKey: LeverKey;
}

export interface CalculationResult {
  baselineTotalCents: number;
  optimizedTotalCents: number;
  totalSavingsCents: number;
  savingsPct: number;
  lineResults: LineCostResult[];
  levers: LeverBreakdown[];
  topOpportunities: OpportunityItem[];
  showMeterlineCta: boolean;
  isSmallSavings: boolean;
  hasUsage: boolean;
}

export interface CalculatorState {
  intakeText: string;
  workloads: WorkloadLine[];
  levers: LeverConfig;
  email: string;
}

export interface SavedReport {
  id: string;
  createdAt: string;
  intakeText: string;
  workloads: WorkloadLine[];
  levers: LeverConfig;
  result: CalculationResult;
  capturedEmail?: string;
}

export interface IntakeInference {
  line: WorkloadLine;
  summary: string;
  statedFields: TrackedField[];
  inferredFields: TrackedField[];
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}
