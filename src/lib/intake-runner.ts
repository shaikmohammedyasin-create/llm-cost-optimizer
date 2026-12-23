import { IntakeRequestSchema, IntakeResponseSchema, type IntakeResponse } from "@/lib/schemas";
import {
  INTAKE_MAX_CHARS,
  INTAKE_TIMEOUT_MS,
  canSpend,
  estimateSpendUsd,
  fallbackIntake,
  rateLimit,
  recordSpend,
} from "@/lib/intake";

export type IntakeApiResult =
  | { ok: true; data: IntakeResponse; mode: "llm" | "fallback"; reason?: string }
  | { ok: false; data: IntakeResponse; mode: "fallback"; reason: string };

const SYSTEM_PROMPT = `You extract LLM workload lines from a user's plain-English description.
Return ONLY valid JSON matching this shape:
{"lines":[{"line":{"label":string,"taskType":"chat"|"classification_extraction"|"summarisation"|"code_generation"|"rag_qa"|"agentic_multi_step","qualityRequirement":"must_stay_frontier"|"good_enough_is_fine"|"cheapest_that_works","modelId":string,"requestsPerMonth":integer>=0,"avgInputTokens":integer>=0,"avgOutputTokens":integer>=0,"inputTokensPerMonth":integer>=0,"outputTokensPerMonth":integer>=0,"cacheHitRatePct":0-100,"easySharePct":0-100,"batchSharePct":0-100},"sources":{"label":"stated"|"inferred","taskType":"stated"|"inferred","qualityRequirement":"stated"|"inferred","modelId":"stated"|"inferred","requestsPerMonth":"stated"|"inferred","avgInputTokens":"stated"|"inferred","avgOutputTokens":"stated"|"inferred","inputTokensPerMonth":"stated"|"inferred","outputTokensPerMonth":"stated"|"inferred","cacheHitRatePct":"stated"|"inferred","easySharePct":"stated"|"inferred","batchSharePct":"stated"|"inferred"}}],"notes":[string]}
Rules:
- Use only these modelIds when you can map confidently: gpt-6.3-astra,gpt-6.2-sol,gpt-6-luna,claude-fable-5-2,claude-sonnet-5-5,claude-haiku-5-5,gemini-4-carbon,gemini-3.8-flash,gemini-3.5-flash-lite,mistral-large-4,mistral-5-flash,ministral-3-3b,deepseek-v4-pro,deepseek-flash,llama-3.3-70b-versatile,gpt-oss-120b,llama-3.1-8b-instant.
- If uncertain, pick the closest mid-tier model and mark modelId as inferred.
- Convert requests/day and avg tokens to monthly tokens (30 days) when needed; mark inferred. Keep requestsPerMonth/avgInputTokens/avgOutputTokens when present.
- Never invent prices. Never include fields outside schema.`;

export async function runIntake(descriptionRaw: string, ip: string): Promise<IntakeApiResult> {
  const parsedReq = IntakeRequestSchema.safeParse({ description: descriptionRaw });
  if (!parsedReq.success) {
    return { ok: false, data: fallbackIntake(descriptionRaw || ""), mode: "fallback", reason: "Invalid request." };
  }
  const description = parsedReq.data.description.slice(0, INTAKE_MAX_CHARS);

  const rl = rateLimit(ip);
  if (!rl.ok) {
    return { ok: false, data: fallbackIntake(description), mode: "fallback", reason: "Rate limit exceeded. Use manual form." };
  }

  const est = estimateSpendUsd(description);
  const spend = await canSpend(est);
  if (!spend.ok) {
    return { ok: false, data: fallbackIntake(description), mode: "fallback", reason: "Daily AI intake limit reached. Used manual fallback." };
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return { ok: true, data: fallbackIntake(description), mode: "fallback", reason: "AI intake is currently unavailable - enter or adjust your workload below." };
  }

  const model = process.env.GROQ_INTAKE_MODEL || "openai/gpt-oss-20b";
  const MAX_ATTEMPTS = 2;
  let lastFailure: "unusable" | "timeout" | "unavailable" = "unusable";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: description },
          ],
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        // Auth/model errors will not improve on retry.
        return { ok: true, data: fallbackIntake(description), mode: "fallback", reason: "AI intake is currently unavailable - enter or adjust your workload below." };
      }
      const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const content = (json.choices?.[0]?.message?.content ?? "").trim();
      const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
      let raw: unknown;
      try {
        raw = JSON.parse(cleaned);
      } catch {
        lastFailure = "unusable";
        continue;
      }
      const validated = IntakeResponseSchema.safeParse(raw);
      if (!validated.success) {
        lastFailure = "unusable";
        continue;
      }
      await recordSpend(est);
      return { ok: true, data: validated.data, mode: "llm" };
    } catch (err) {
      lastFailure = err instanceof Error && err.name === "AbortError" ? "timeout" : "unavailable";
    } finally {
      clearTimeout(timeout);
    }
  }

  const reason =
    lastFailure === "timeout"
      ? "AI intake timed out - enter or adjust your workload below."
      : lastFailure === "unavailable"
        ? "AI intake is currently unavailable - enter or adjust your workload below."
        : "AI intake returned an unusable response - enter or adjust your workload below.";
  return { ok: true, data: fallbackIntake(description), mode: "fallback", reason };
}
