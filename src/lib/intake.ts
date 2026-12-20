import type { IntakeResponse } from "@/lib/schemas";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const INTAKE_MAX_CHARS = 1500;
export const INTAKE_TIMEOUT_MS = 10_000;
export const DAILY_SPEND_CAP_USD = Number(process.env.OPENAI_DAILY_SPEND_CAP_USD || 5);

type Ledger = { date: string; spentUsd: number };

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

async function readLedger(path: string): Promise<Ledger> {
  try {
    const { readFile } = await import("node:fs/promises");
    const raw = await readFile(path, "utf8");
    const data = JSON.parse(raw) as Ledger;
    if (data.date === todayUtc() && typeof data.spentUsd === "number") return data;
  } catch {
    /* reset */
  }
  return { date: todayUtc(), spentUsd: 0 };
}

async function writeLedger(path: string, ledger: Ledger): Promise<void> {
  const { writeFile, mkdir } = await import("node:fs/promises");
  const { dirname } = await import("node:path");
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(ledger), "utf8");
}

function ledgerPath(): string {
  // Prefer OS temp dir for portability (Windows uses TEMP).
  return join(tmpdir(), "squeeze-llm-spend-ledger.json");
}

export async function canSpend(estimatedUsd: number): Promise<{ ok: boolean; spentUsd: number }> {
  const p = ledgerPath();
  const ledger = await readLedger(p);
  const cap = Number(process.env.OPENAI_DAILY_SPEND_CAP_USD || 5);
  const ok = ledger.spentUsd + estimatedUsd <= cap;
  return { ok, spentUsd: ledger.spentUsd };
}

export async function recordSpend(usd: number): Promise<void> {
  const p = ledgerPath();
  const ledger = await readLedger(p);
  ledger.spentUsd += usd;
  await writeLedger(p, ledger);
}

export function estimateSpendUsd(description: string): number {
  // Conservative rough estimate for gpt-4o-mini class: ~$0.15/MTok input + output headroom.
  // 1500 chars ~= 400 tokens in + ~800 tokens out => ~$0.0002; use 0.01 floor for safety.
  const tokens = Math.ceil(description.length / 4);
  const usd = (tokens / 1_000_000) * 0.15 + (800 / 1_000_000) * 0.6;
  return Math.max(0.01, Number(usd.toFixed(4)));
}

// Simple in-memory per-IP rate limiter (best-effort; per-instance).
const hits = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(ip: string, limit = 20, windowMs = 60_000): { ok: boolean; remaining: number } {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  if (entry.count >= limit) return { ok: false, remaining: 0 };
  entry.count += 1;
  return { ok: true, remaining: limit - entry.count };
}

export function fallbackIntake(description: string): IntakeResponse {
  const lower = description.toLowerCase();
  const modelId = lower.includes("claude")
    ? "claude-sonnet-5-5"
    : lower.includes("gemini")
      ? "gemini-3.8-flash"
      : lower.includes("mistral")
        ? "mistral-5-flash"
        : lower.includes("deepseek")
          ? "deepseek-flash"
          : lower.includes("groq") || lower.includes("llama")
            ? "llama-3.3-70b-versatile"
            : "gpt-6.2-sol";
  const reqMatch = lower.match(/(\d+(?:\.\d+)?)\s*(k|m|million)?\s*(?:requests|reqs)\s*\/?\s*(?:month|mo)?/);
  const reqMult = reqMatch?.[2] === "m" || reqMatch?.[2] === "million" ? 1_000_000 : reqMatch?.[2] === "k" ? 1_000 : 1;
  const requestsPerMonth = reqMatch ? Math.round(Number(reqMatch[1]) * reqMult) : 100_000;
  const inPerReq = lower.match(/(\d+(?:\.\d+)?)\s*(?:input\s*)?tokens?\s*(?:\/|per)\s*(?:req|request)/) || lower.match(/(\d+(?:\.\d+)?)\s*input\s*tokens?/);
  const outPerReq = lower.match(/(\d+(?:\.\d+)?)\s*output\s*tokens?\s*(?:\/|per)\s*(?:req|request)/) || lower.match(/(\d+(?:\.\d+)?)\s*output\s*tokens?/);
  const avgInputTokens = inPerReq ? Math.round(Number(inPerReq[1])) : 100;
  const avgOutputTokens = outPerReq ? Math.round(Number(outPerReq[1])) : 30;
  const mTokens = lower.match(/(\d+(?:\.\d+)?)\s*(m|million)\s*(?:input\s*)?tokens?/);
  const inputTokensPerMonth = mTokens ? Math.round(Number(mTokens[1]) * 1_000_000) : requestsPerMonth * avgInputTokens;
  const mOut = lower.match(/(\d+(?:\.\d+)?)\s*(m|million)\s*output\s*tokens?/);
  const outputTokensPerMonth = mOut ? Math.round(Number(mOut[1]) * 1_000_000) : requestsPerMonth * avgOutputTokens;
  const taskType = lower.includes("code") ? "code_generation"
    : lower.includes("rag") || lower.includes("q&a") || lower.includes("question answer") ? "rag_qa"
    : lower.includes("summari") ? "summarisation"
    : lower.includes("classif") || lower.includes("extract") ? "classification_extraction"
    : lower.includes("agent") || lower.includes("multi-step") ? "agentic_multi_step"
    : "chat";
  const qualityRequirement = lower.includes("frontier") || lower.includes("best quality") ? "must_stay_frontier"
    : lower.includes("cheap") ? "cheapest_that_works"
    : "good_enough_is_fine";
  return {
    lines: [
      {
        line: {
          label: "Inferred workload",
          taskType,
          qualityRequirement,
          modelId,
          requestsPerMonth,
          avgInputTokens,
          avgOutputTokens,
          inputTokensPerMonth,
          outputTokensPerMonth,
          cacheHitRatePct: 0,
          easySharePct: 20,
          batchSharePct: 0,
        },
        sources: {
          label: "inferred",
          taskType: "inferred",
          qualityRequirement: "inferred",
          modelId: modelId === "gpt-6.2-sol" && !lower.includes("gpt") ? "inferred" : "stated",
          requestsPerMonth: reqMatch ? "stated" : "inferred",
          avgInputTokens: inPerReq ? "stated" : "inferred",
          avgOutputTokens: outPerReq ? "stated" : "inferred",
          inputTokensPerMonth: mTokens ? "stated" : (reqMatch && inPerReq) ? "inferred" : "inferred",
          outputTokensPerMonth: mOut ? "stated" : (reqMatch && outPerReq) ? "inferred" : "inferred",
          cacheHitRatePct: "inferred",
          easySharePct: "inferred",
          batchSharePct: "inferred",
        },
      },
    ],
    notes: [
      "AI intake unavailable or capped; used a conservative local fallback. Review all inferred fields before calculating.",
    ],
  };
}
