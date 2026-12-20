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
{"lines":[{"line":{"label":string,"modelId":string,"inputTokensPerMonth":integer>=0,"outputTokensPerMonth":integer>=0,"cacheHitRatePct":0-100,"easySharePct":0-100,"batchSharePct":0-100},"sources":{"label":"stated"|"inferred","modelId":"stated"|"inferred","inputTokensPerMonth":"stated"|"inferred","outputTokensPerMonth":"stated"|"inferred","cacheHitRatePct":"stated"|"inferred","easySharePct":"stated"|"inferred","batchSharePct":"stated"|"inferred"}}],"notes":[string]}
Rules:
- Use only these modelIds when you can map confidently: gpt-6.3-astra,gpt-6.2-sol,gpt-6-luna,claude-fable-5-2,claude-sonnet-5-5,claude-haiku-5-5,gemini-4-carbon,gemini-3.8-flash,gemini-3.5-flash-lite,mistral-large-4,mistral-5-flash,ministral-3-3b,deepseek-v4-pro,deepseek-flash,llama-3.3-70b-versatile,gpt-oss-120b,llama-3.1-8b-instant.
- If uncertain, pick the closest mid-tier model and mark modelId as inferred.
- Convert requests/day and avg tokens to monthly tokens (30 days) when needed; mark inferred.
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
    return { ok: false, data: fallbackIntake(description), mode: "fallback", reason: "Daily LLM spend cap reached ($5). Used manual fallback." };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { ok: true, data: fallbackIntake(description), mode: "fallback", reason: "OPENAI_API_KEY not set; manual fallback used." };
  }

  const model = process.env.OPENAI_INTAKE_MODEL || "gpt-4o-mini";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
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
      return { ok: true, data: fallbackIntake(description), mode: "fallback", reason: `LLM request failed (${res.status}); manual fallback used.` };
    }
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = json.choices?.[0]?.message?.content ?? "";
    let raw: unknown;
    try {
      raw = JSON.parse(content);
    } catch {
      return { ok: true, data: fallbackIntake(description), mode: "fallback", reason: "LLM returned invalid JSON; manual fallback used." };
    }
    const validated = IntakeResponseSchema.safeParse(raw);
    if (!validated.success) {
      return { ok: true, data: fallbackIntake(description), mode: "fallback", reason: "LLM output failed schema validation; manual fallback used." };
    }
    await recordSpend(est);
    return { ok: true, data: validated.data, mode: "llm" };
  } catch (err) {
    const reason = err instanceof Error && err.name === "AbortError" ? "LLM timed out; manual fallback used." : "LLM error; manual fallback used.";
    return { ok: true, data: fallbackIntake(description), mode: "fallback", reason };
  } finally {
    clearTimeout(timeout);
  }
}
