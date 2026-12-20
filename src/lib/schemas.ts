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

export const FieldSourceSchema = z.enum(["stated", "inferred"]);
export type FieldSource = z.infer<typeof FieldSourceSchema>;

/** Manual/structured workload line input (used by form + engine). */
export const WorkloadLineInputSchema = z.object({
  label: z.string().min(1).max(120),
  modelId: z.string().min(1).max(120),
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

/** Per-field provenance for LLM intake output. */
export const WorkloadLineSourcesSchema = z.object({
  label: FieldSourceSchema,
  modelId: FieldSourceSchema,
  inputTokensPerMonth: FieldSourceSchema,
  outputTokensPerMonth: FieldSourceSchema,
  cacheHitRatePct: FieldSourceSchema,
  easySharePct: FieldSourceSchema,
  batchSharePct: FieldSourceSchema,
});
export type WorkloadLineSources = z.infer<typeof WorkloadLineSourcesSchema>;

export const IntakeLineSchema = z.object({
  line: WorkloadLineInputSchema,
  sources: WorkloadLineSourcesSchema,
});
export type IntakeLine = z.infer<typeof IntakeLineSchema>;

/**
 * LLM intake response contract (server-side only).
 * - `lines[].sources.*` marks each field as inferred vs explicitly stated.
 * - The UI must surface inferred values for review before calculation.
 */
export const IntakeResponseSchema = z.object({
  lines: z.array(IntakeLineSchema).min(1).max(10),
  notes: z.array(z.string().max(500)).max(20).default([]),
});
export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;

export const IntakeRequestSchema = z.object({
  description: z.string().min(1).max(1500),
});
export type IntakeRequest = z.infer<typeof IntakeRequestSchema>;
