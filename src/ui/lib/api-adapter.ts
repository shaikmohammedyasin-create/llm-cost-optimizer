// Maps the new UI's types onto the real engine's input contract.

import type {
  LeverSettings,
  QualityRequirement as EngineQuality,
  TaskType as EngineTask,
  WorkloadLine as EngineLine,
} from "@/lib/types";
import type { LeverConfig, QualityRequirement, TaskType, WorkloadLine } from "../types";

export const TASK_TO_ENGINE: Record<TaskType, EngineTask> = {
  chat: "chat",
  classification: "classification_extraction",
  summarisation: "summarisation",
  code: "code_generation",
  rag: "rag_qa",
  agentic: "agentic_multi_step",
};

export const QUALITY_TO_ENGINE: Record<QualityRequirement, EngineQuality> = {
  frontier: "must_stay_frontier",
  balanced: "good_enough_is_fine",
  cheapest: "cheapest_that_works",
};

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function clampTokens(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

export function toApiLines(workloads: readonly WorkloadLine[]): EngineLine[] {
  return workloads.map((line) => ({
    label: line.label.slice(0, 120) || "Workload",
    taskType: TASK_TO_ENGINE[line.taskType],
    qualityRequirement: QUALITY_TO_ENGINE[line.qualityRequirement],
    modelId: line.modelId,
    requestsPerMonth: clampTokens(line.requestsPerMonth),
    avgInputTokens: clampTokens(line.avgInputTokens),
    avgOutputTokens: clampTokens(line.avgOutputTokens),
    inputTokensPerMonth: clampTokens(line.inputTokensPerMonth),
    outputTokensPerMonth: clampTokens(line.outputTokensPerMonth),
    cacheHitRatePct: clampPct(line.cacheHitPct),
    easySharePct: clampPct(line.easySharePct),
    batchSharePct: clampPct(line.batchSharePct),
  }));
}

export function toApiSettings(levers: LeverConfig): LeverSettings {
  return {
    downgrade: levers.modelDowngrade,
    routing: levers.smartRouting,
    caching: levers.promptCaching,
    batch: levers.batchProcessing,
    meterlineDiscountPct: clampPct(levers.meterlineDiscountPct),
  };
}
