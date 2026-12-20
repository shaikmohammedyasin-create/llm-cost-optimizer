import { z } from "zod";

import type { ProviderId } from "@/lib/types";

/** Shared primitives */
const nonNegativeInt = z.number().int().min(0);
const pct = z.number().min(0).max(100);

export const ProviderIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] satisfies [ProviderId, ...ProviderId[]]);

export const TaskTypeSchema = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
]);

export const QualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough_is_fine",
  "cheapest_that_works",
]);

export const FieldSourceSchema = z.enum(["stated", "inferred"]);
export type FieldSource = z.infer<typeof FieldSourceSchema>;

/** Manual/structured workload line input (used by form + engine). */
export const WorkloadLineInputSchema = z.object({
  label: z.string().min(1).max(120),
  taskType: TaskTypeSchema.default("chat"),
  qualityRequirement: QualityRequirementSchema.default("good_enough_is_fine"),
  modelId: z.string().min(1).max(120),
  requestsPerMonth: nonNegativeInt.optional(),
  avgInputTokens: nonNegativeInt.optional(),
  avgOutputTokens: nonNegativeInt.optional(),
  inputTokensPerMonth: nonNegativeInt,
  outputTokensPerMonth: nonNegativeInt,
  cacheHitRatePct: pct,
  easySharePct: pct,
  batchSharePct: pct,
});
export type WorkloadLineInput = z.infer<typeof WorkloadLineInputSchema>;

export const LeverSettingsSchema = z.object({
  downgrade: z.boolean(),
  routing: z.boolean(),
  caching: z.boolean(),
  batch: z.boolean(),
  meterlineDiscountPct: pct,
});
export type LeverSettingsInput = z.infer<typeof LeverSettingsSchema>;

export const WorkloadInputSchema = z.object({
  lines: z.array(WorkloadLineInputSchema).min(1).max(20),
  settings: LeverSettingsSchema,
});
export type WorkloadInput = z.infer<typeof WorkloadInputSchema>;

/** LLM intake: the model must emit field-level source metadata. */
export const IntakeLineSchema = z.object({
  line: WorkloadLineInputSchema,
  sources: z.object({
    label: FieldSourceSchema,
    taskType: FieldSourceSchema,
    qualityRequirement: FieldSourceSchema,
    modelId: FieldSourceSchema,
    requestsPerMonth: FieldSourceSchema.optional(),
    avgInputTokens: FieldSourceSchema.optional(),
    avgOutputTokens: FieldSourceSchema.optional(),
    inputTokensPerMonth: FieldSourceSchema,
    outputTokensPerMonth: FieldSourceSchema,
    cacheHitRatePct: FieldSourceSchema,
    easySharePct: FieldSourceSchema,
    batchSharePct: FieldSourceSchema,
  }),
});
export type IntakeLine = z.infer<typeof IntakeLineSchema>;

export const IntakeResponseSchema = z.object({
  lines: z.array(IntakeLineSchema).min(1).max(20),
  notes: z.array(z.string().max(300)).max(20).default([]),
});
export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;

export const IntakeRequestSchema = z.object({
  description: z.string().min(1).max(1500),
});
export type IntakeRequest = z.infer<typeof IntakeRequestSchema>;
