"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MODEL_OPTIONS, buildRegistryIndex, getModel, recommendTopOptions } from "@/data/models";
import { computeWorkload, formatCents } from "@/lib/cost-engine";
import type { LeverSettings, QualityRequirement, TaskType, WorkloadLine } from "@/lib/types";

type LineUI = WorkloadLine & { inferred?: Record<string, boolean> };

const TASK_TYPES: { value: TaskType; label: string }[] = [
  { value: "chat", label: "Chat" },
  { value: "classification_extraction", label: "Classification / extraction" },
  { value: "summarisation", label: "Summarisation" },
  { value: "code_generation", label: "Code generation" },
  { value: "rag_qa", label: "RAG / Q&A" },
  { value: "agentic_multi_step", label: "Agentic / multi-step" },
];

const QUALITY_OPTIONS: { value: QualityRequirement; label: string }[] = [
  { value: "must_stay_frontier", label: "Must stay frontier" },
  { value: "good_enough_is_fine", label: "Good enough is fine" },
  { value: "cheapest_that_works", label: "Cheapest that works" },
];

const DEFAULT_LINE: LineUI = {
  label: "Support chat",
  taskType: "chat",
  qualityRequirement: "good_enough_is_fine",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 100_000,
  avgInputTokens: 100,
  avgOutputTokens: 30,
  inputTokensPerMonth: 10_000_000,
  outputTokensPerMonth: 3_000_000,
  cacheHitRatePct: 20,
  easySharePct: 25,
  batchSharePct: 10,
};

const EXAMPLES = [
  "We run a support bot on GPT-4 class, ~100k requests/month, ~100 input and 30 output tokens per request, 20% repeated prompts.",
  "Anthropic Sonnet for RAG answers: 50k requests/month, 1000 input / 200 output tokens each, 30% easy classification, some batch jobs.",
  "Gemini Flash extraction pipeline, 500k requests/month, 100 input / 20 output tokens, 60% cacheable, 40% batchable overnight.",
];

const STORAGE_KEY = "squeeze:v2";

function migrateLine(raw: unknown): LineUI {
  const base = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const requestsPerMonth = Math.max(0, Math.floor(Number(base.requestsPerMonth ?? 0)));
  const avgInputTokens = Math.max(0, Math.floor(Number(base.avgInputTokens ?? 0)));
  const avgOutputTokens = Math.max(0, Math.floor(Number(base.avgOutputTokens ?? 0)));
  let inputTokensPerMonth = Math.max(0, Math.floor(Number(base.inputTokensPerMonth ?? 0)));
  let outputTokensPerMonth = Math.max(0, Math.floor(Number(base.outputTokensPerMonth ?? 0)));
  if (requestsPerMonth > 0 && (avgInputTokens > 0 || avgOutputTokens > 0)) {
    inputTokensPerMonth = requestsPerMonth * avgInputTokens;
    outputTokensPerMonth = requestsPerMonth * avgOutputTokens;
  }
  const taskType = (typeof base.taskType === "string" ? base.taskType : "chat") as TaskType;
  const qualityRequirement = (typeof base.qualityRequirement === "string" ? base.qualityRequirement : "good_enough_is_fine") as QualityRequirement;
  return {
    label: typeof base.label === "string" && base.label ? base.label : "Workload",
    taskType: TASK_TYPES.some((t) => t.value === taskType) ? taskType : "chat",
    qualityRequirement: QUALITY_OPTIONS.some((q) => q.value === qualityRequirement) ? qualityRequirement : "good_enough_is_fine",
    modelId: typeof base.modelId === "string" && base.modelId ? base.modelId : DEFAULT_LINE.modelId,
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens,
    inputTokensPerMonth,
    outputTokensPerMonth,
    cacheHitRatePct: Math.max(0, Math.min(100, Number(base.cacheHitRatePct ?? 0))),
    easySharePct: Math.max(0, Math.min(100, Number(base.easySharePct ?? 0))),
    batchSharePct: Math.max(0, Math.min(100, Number(base.batchSharePct ?? 0))),
    inferred: (base.inferred && typeof base.inferred === "object") ? base.inferred as Record<string, boolean> : undefined,
  };
}

function loadState(): { lines: LineUI[]; settings: LeverSettings } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("squeeze:v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { lines?: unknown[]; settings?: LeverSettings };
    const lines = Array.isArray(parsed.lines) ? parsed.lines.map(migrateLine) : null;
    if (!lines || !lines.length) return null;
    return { lines, settings: parsed.settings ?? { downgrade: true, routing: true, caching: true, batch: true, meterlineDiscountPct: 10 } };
  } catch {
    return null;
  }
}

function pct(v: number) { return Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0)); }
function n(v: number) { return Math.max(0, Math.floor(Number.isFinite(v) ? v : 0)); }

function reasonForLine(line: WorkloadLine): string {
  const index = buildRegistryIndex();
  const model = getModel(index, line.modelId);
  const reasons: string[] = [];
  if (line.easySharePct > 0) reasons.push(`${line.easySharePct}% looks routable to a smaller model`);
  if (line.cacheHitRatePct > 0 && model?.cacheReadCentsPerMtok != null) reasons.push(`${line.cacheHitRatePct}% prompt cache hit potential`);
  else if (line.cacheHitRatePct > 0) reasons.push("caching requested but selected model has no verified cache-read rate");
  if (line.batchSharePct > 0 && model?.batchDiscountPct != null) reasons.push(`${line.batchSharePct}% can run as batch`);
  else if (line.batchSharePct > 0) reasons.push("batch requested but selected model has no verified batch discount");
  if (model?.tier !== "smallest") reasons.push("some traffic can downgrade one tier");
  if (line.qualityRequirement === "must_stay_frontier") reasons.push("quality floor kept at frontier where needed");
  return reasons.length ? reasons.join("; ") + "." : "No major lever applies with current inputs; adjust levers to test savings.";
}

export function Calculator() {
  const [lines, setLines] = useState<LineUI[]>(() => {
    if (typeof window === "undefined") return [DEFAULT_LINE];
    const saved = loadState();
    return saved?.lines?.length ? saved.lines : [DEFAULT_LINE];
  });
  const [settings, setSettings] = useState<LeverSettings>(() => {
    if (typeof window === "undefined") return { downgrade: true, routing: true, caching: true, batch: true, meterlineDiscountPct: 10 };
    const saved = loadState();
    return saved?.settings ?? { downgrade: true, routing: true, caching: true, batch: true, meterlineDiscountPct: 10 };
  });
  const [description, setDescription] = useState("");
  const [intakeMsg, setIntakeMsg] = useState<string | null>(null);
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [reportUrl, setReportUrl] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, settings }));
  }, [lines, settings]);

  const computed = useMemo(() => {
    try {
      return { ok: true as const, result: computeWorkload(lines, settings) };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Calculation error" };
    }
  }, [lines, settings]);

  const annual = computed.ok ? computed.result.savingsCents * 12 : 0;
  const showMeterline = computed.ok && computed.result.savingsCents > 100000; // > $1000/mo savings
  const showHonest = computed.ok && computed.result.baselineCents > 0 && (computed.result.savingsCents < 5000 || computed.result.savingsCents <= 0); // savings < $50/mo or already efficient

  async function runIntake() {
    setIntakeLoading(true); setIntakeMsg(null);
    try {
      const res = await fetch("/api/intake", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ description }) });
      const data = await res.json();
      const intake = data.data;
      if (intake?.lines?.length) {
        setLines(intake.lines.map((l: { line: Partial<WorkloadLine>; sources?: Record<string, string> }) => ({
          ...migrateLine(l.line),
          inferred: Object.fromEntries(Object.entries(l.sources || {}).map(([k, v]) => [k, v === "inferred"])),
        })));
        setIntakeMsg(data.reason || (data.mode === "llm" ? "AI structured your workload. Review inferred fields before calculating." : "Used local fallback. Review inferred fields before calculating."));
      } else {
        setIntakeMsg(data.reason || "Could not parse. Please fill the form manually.");
      }
    } catch {
      setIntakeMsg("Intake failed. Please fill the form manually.");
    } finally { setIntakeLoading(false); }
  }

  async function saveReport() {
    if (!computed.ok) return;
    setSaveMsg(null); setEmailStatus(null);
    try {
      const res = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines, settings, email: email || undefined, companyName: companyName || undefined, role: role || undefined, monthlySpendBand: monthlySpendBand || undefined }) });
      const data = await res.json();
      if (!res.ok) { setSaveMsg(data.error || "Could not save report."); return; }
      setReportUrl(data.reportUrl);
      setEmailStatus(data.email?.sent ? `Report emailed to ${email}.` : (email ? `Share link created. Email not sent: ${data.email?.reason || "not configured"}.` : "Share link created."));
      setSaveMsg(`Saved (${data.storage} storage).`);
    } catch { setSaveMsg("Could not save report."); }
  }

  function updateLine(i: number, patch: Partial<LineUI>) {
    setLines((prev) => prev.map((l, idx) => {
      if (idx !== i) return l;
      const next = { ...l, ...patch };
      // keep monthly totals derived cleanly when request/token fields are used
      const hasRequestInputs = (next.requestsPerMonth ?? 0) > 0 || (next.avgInputTokens ?? 0) > 0 || (next.avgOutputTokens ?? 0) > 0;
      if (hasRequestInputs && (("requestsPerMonth" in patch) || ("avgInputTokens" in patch) || ("avgOutputTokens" in patch) || next.inputTokensPerMonth === 0 && next.outputTokensPerMonth === 0)) {
        next.inputTokensPerMonth = n(next.requestsPerMonth ?? 0) * n(next.avgInputTokens ?? 0);
        next.outputTokensPerMonth = n(next.requestsPerMonth ?? 0) * n(next.avgOutputTokens ?? 0);
      }
      return next;
    }));
  }
  function addLine() { setLines((prev) => [...prev, { ...DEFAULT_LINE, label: `Workload ${prev.length + 1}` }]); }
  function removeLine(i: number) { setLines((prev) => prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev); }

  const chartData = computed.ok ? [
    { name: "Baseline", usd: computed.result.baselineCents / 100 },
    { name: "Optimized", usd: computed.result.optimisedCents / 100 },
  ] : [];

  const leverChart = computed.ok ? [
    { name: "Downgrade", usd: computed.result.levers.downgradeCents / 100 },
    { name: "Routing", usd: computed.result.levers.routingCents / 100 },
    { name: "Caching", usd: computed.result.levers.cachingCents / 100 },
    { name: "Batch", usd: computed.result.levers.batchCents / 100 },
    { name: "Meterline", usd: computed.result.levers.meterlineCents / 100 },
  ] : [];

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div>
          <p className="text-sm font-medium text-emerald-700">Plain-English intake (optional)</p>
          <h2 className="mt-1 text-xl font-semibold text-zinc-950">Describe your LLM workload</h2>
          <p className="mt-2 text-sm text-zinc-600 max-w-2xl">We&apos;ll structure it into a workload estimate. AI is used only for intake - <strong>never for pricing math</strong>. You review every inferred field before calculation.</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" onClick={() => setDescription(ex)} className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50 text-left">{ex.slice(0, 72)}...</button>
          ))}
        </div>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1500} rows={4} aria-label="Describe your LLM workload" className="mt-4 w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500" placeholder="e.g. We run a support bot on Claude Sonnet, about 100k requests/month at 100 input and 30 output tokens each..." />
        <div className="mt-3 flex items-center gap-3 flex-wrap">
          <button type="button" onClick={runIntake} disabled={intakeLoading || !description.trim()} className="rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50">{intakeLoading ? "Structuring..." : "Structure my workload"}</button>
          <span className="text-xs text-zinc-500">{description.length}/1500 · server-side only · $5/day cap · falls back to manual</span>
        </div>
        {intakeMsg && <p role="status" aria-live="polite" className="mt-3 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900">{intakeMsg}</p>}
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-xl font-semibold text-zinc-950">Workload lines</h2>
            <p className="mt-1 text-sm text-zinc-600">All math is deterministic (integer cents). Edit anything - results update instantly.</p>
          </div>
          <button type="button" onClick={addLine} className="rounded-full border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-50">+ Add line</button>
        </div>
        <div className="mt-6 space-y-6">
          {lines.map((l, i) => (
            <div key={i} className="rounded-xl border border-zinc-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-zinc-900">Line {i + 1}</span>
                  {l.inferred && Object.values(l.inferred).some(Boolean) && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">contains inferred values - review</span>}
                </div>
                {lines.length > 1 && <button type="button" onClick={() => removeLine(i)} className="text-xs text-zinc-500 hover:text-red-600">Remove</button>}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label htmlFor={`line-${i}-label`} className="text-sm"><span className="text-zinc-700">Label {l.inferred?.label && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input id={`line-${i}-label`} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.label} onChange={(e) => updateLine(i, { label: e.target.value })} /></label>
                <label htmlFor={`line-${i}-task-type`} className="text-sm"><span className="text-zinc-700">Task type {l.inferred?.taskType && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span>
                  <select id={`line-${i}-task-type`} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.taskType} onChange={(e) => updateLine(i, { taskType: e.target.value as TaskType })}>
                    {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </label>
                <label htmlFor={`line-${i}-quality`} className="text-sm"><span className="text-zinc-700">Quality requirement {l.inferred?.qualityRequirement && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span>
                  <select id={`line-${i}-quality`} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.qualityRequirement} onChange={(e) => updateLine(i, { qualityRequirement: e.target.value as QualityRequirement })}>
                    {QUALITY_OPTIONS.map((q) => <option key={q.value} value={q.value}>{q.label}</option>)}
                  </select>
                </label>
                <label htmlFor={`line-${i}-model`} className="text-sm"><span className="text-zinc-700">Model {l.inferred?.modelId && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span>
                  <select id={`line-${i}-model`} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.modelId} onChange={(e) => updateLine(i, { modelId: e.target.value })}>
                    {MODEL_OPTIONS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </label>
                <label htmlFor={`line-${i}-requests`} className="text-sm"><span className="text-zinc-700">Requests / month {l.inferred?.requestsPerMonth && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input id={`line-${i}-requests`} type="number" min={0} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.requestsPerMonth ?? 0} onChange={(e) => updateLine(i, { requestsPerMonth: n(Number(e.target.value)) })} /></label>
                <label htmlFor={`line-${i}-avg-input`} className="text-sm"><span className="text-zinc-700">Avg input tokens / request {l.inferred?.avgInputTokens && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input id={`line-${i}-avg-input`} type="number" min={0} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.avgInputTokens ?? 0} onChange={(e) => updateLine(i, { avgInputTokens: n(Number(e.target.value)) })} /></label>
                <label htmlFor={`line-${i}-avg-output`} className="text-sm"><span className="text-zinc-700">Avg output tokens / request {l.inferred?.avgOutputTokens && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input id={`line-${i}-avg-output`} type="number" min={0} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.avgOutputTokens ?? 0} onChange={(e) => updateLine(i, { avgOutputTokens: n(Number(e.target.value)) })} /></label>
                <label htmlFor={`line-${i}-input-month`} className="text-sm"><span className="text-zinc-700">Input tokens / month (derived) {l.inferred?.inputTokensPerMonth && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input id={`line-${i}-input-month`} type="number" min={0} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.inputTokensPerMonth} onChange={(e) => updateLine(i, { inputTokensPerMonth: n(Number(e.target.value)) })} /></label>
                <label htmlFor={`line-${i}-output-month`} className="text-sm"><span className="text-zinc-700">Output tokens / month (derived) {l.inferred?.outputTokensPerMonth && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input id={`line-${i}-output-month`} type="number" min={0} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.outputTokensPerMonth} onChange={(e) => updateLine(i, { outputTokensPerMonth: n(Number(e.target.value)) })} /></label>
                <label htmlFor={`line-${i}-cache-hit`} className="text-sm"><span className="text-zinc-700">Cache hit % {l.inferred?.cacheHitRatePct && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input id={`line-${i}-cache-hit`} type="number" min={0} max={100} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.cacheHitRatePct} onChange={(e) => updateLine(i, { cacheHitRatePct: pct(Number(e.target.value)) })} /></label>
                <label htmlFor={`line-${i}-easy-share`} className="text-sm"><span className="text-zinc-700">Easy/routable % {l.inferred?.easySharePct && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input id={`line-${i}-easy-share`} type="number" min={0} max={100} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.easySharePct} onChange={(e) => updateLine(i, { easySharePct: pct(Number(e.target.value)) })} /></label>
                <label htmlFor={`line-${i}-batch-share`} className="text-sm"><span className="text-zinc-700">Batch-eligible % {l.inferred?.batchSharePct && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input id={`line-${i}-batch-share`} type="number" min={0} max={100} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.batchSharePct} onChange={(e) => updateLine(i, { batchSharePct: pct(Number(e.target.value)) })} /></label>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {(["downgrade","routing","caching","batch"] as const).map((k) => (
            <label key={k} htmlFor={`lever-${k}`} className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm"><input id={`lever-${k}`} type="checkbox" checked={settings[k]} onChange={(e) => setSettings({ ...settings, [k]: e.target.checked })} /><span className="capitalize">{k}</span></label>
          ))}
          <label htmlFor="meterline-discount" className="text-sm rounded-lg border border-zinc-200 px-3 py-2"><span className="text-zinc-700">Meterline discount % (assumption)</span><input id="meterline-discount" type="number" min={0} max={100} className="mt-1 w-full rounded-md border border-zinc-300 px-2 py-1" value={settings.meterlineDiscountPct} onChange={(e) => setSettings({ ...settings, meterlineDiscountPct: pct(Number(e.target.value)) })} /></label>
        </div>
      </section>

      {computed.ok ? (
        <section className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-zinc-950 p-6 text-white"><p className="text-sm text-zinc-300">Baseline</p><p className="mt-2 text-3xl font-semibold">{formatCents(computed.result.baselineCents)}<span className="text-base font-normal text-zinc-300">/mo</span></p></div>
            <div className="rounded-2xl bg-emerald-600 p-6 text-white"><p className="text-sm text-emerald-50">Optimized</p><p className="mt-2 text-3xl font-semibold">{formatCents(computed.result.optimisedCents)}<span className="text-base font-normal text-emerald-50">/mo</span></p></div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6"><p className="text-sm text-emerald-800">Estimated savings</p><p className="mt-2 text-3xl font-semibold text-emerald-950">{formatCents(computed.result.savingsCents)}<span className="text-base font-normal text-emerald-800">/mo</span></p><p className="mt-1 text-sm text-emerald-800">{formatCents(annual)}/year</p></div>
          </div>

          {showHonest && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              <p className="font-medium">Honest take: savings are under $50/mo or your setup is already efficient.</p>
              <p className="mt-1">The estimate is real, but a full optimization workflow may not be worth it yet - focus on correctness first. Want a nudge when prices drop for your stack?</p>
              <div className="mt-3 flex gap-2 flex-wrap">
                <input aria-label="Work email for price-drop alerts" className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm" placeholder="you@company.com (price-drop alerts)" value={email} onChange={(e) => setEmail(e.target.value)} />
                <button type="button" onClick={saveReport} className="rounded-full bg-amber-900 px-4 py-2 text-sm text-white">Tell me when prices drop</button>
              </div>
            </div>
          )}

          {showMeterline && (
            <div className="rounded-2xl border border-zinc-900 bg-zinc-950 p-6 text-white">
              <p className="text-sm font-medium text-emerald-300">You&apos;re likely leaving real money on the table</p>
              <h3 className="mt-2 text-2xl font-semibold">Meterline can apply this automatically</h3>
              <p className="mt-2 max-w-2xl text-sm text-zinc-300">This estimate shows {formatCents(computed.result.savingsCents)}/mo ({formatCents(annual)}/yr) in potential savings. Meterline can route, cache, and enforce spend controls in production with real telemetry.</p>
              <div className="mt-4 flex gap-3 flex-wrap">
                <a href="https://meterline.ai" target="_blank" rel="noreferrer" className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-zinc-950">Talk to Meterline</a>
                <span className="self-center text-xs text-zinc-400">CTA shown because baseline &gt; $1,000/mo.</span>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <h3 className="font-semibold text-zinc-950">Baseline vs optimized</h3>
              <div role="img" aria-label={`Bar chart of monthly cost. ${chartData.map((d) => `${d.name}: ${d.usd.toFixed(2)} US dollars`).join(". ")}`} className="mt-4 h-64 min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={1}>
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis tickFormatter={(v) => `$${v}`} width={56} /><Tooltip formatter={(v) => `$${Number(v ?? 0).toFixed(2)}`} /><Bar dataKey="usd" fill="#059669" radius={[6,6,0,0]} /></BarChart>
                </ResponsiveContainer>
              </div>
              <table className="sr-only">
                <caption>Monthly cost: baseline vs optimized</caption>
                <thead><tr><th scope="col">Category</th><th scope="col">Cost (USD/mo)</th></tr></thead>
                <tbody>{chartData.map((d) => <tr key={d.name}><th scope="row">{d.name}</th><td>{d.usd.toFixed(2)}</td></tr>)}</tbody>
              </table>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <h3 className="font-semibold text-zinc-950">Savings by lever (monthly)</h3>
              <div role="img" aria-label={`Bar chart of monthly savings by lever. ${leverChart.map((d) => `${d.name}: ${d.usd.toFixed(2)} US dollars`).join(". ")}`} className="mt-4 h-64 min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={1}>
                  <BarChart data={leverChart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis tickFormatter={(v) => `$${v}`} width={56} /><Tooltip formatter={(v) => `$${Number(v ?? 0).toFixed(2)}`} /><Bar dataKey="usd" fill="#18181b" radius={[6,6,0,0]} /></BarChart>
                </ResponsiveContainer>
              </div>
              <table className="sr-only">
                <caption>Monthly savings by lever (Meterline lever is a labeled assumption, applied once at workload level)</caption>
                <thead><tr><th scope="col">Lever</th><th scope="col">Savings (USD/mo)</th></tr></thead>
                <tbody>{leverChart.map((d) => <tr key={d.name}><th scope="row">{d.name}</th><td>{d.usd.toFixed(2)}</td></tr>)}</tbody>
              </table>
              <p className="mt-2 text-xs text-zinc-500">Meterline lever is a labeled assumption, applied once at workload level.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h3 className="text-lg font-semibold text-zinc-950">Per-line breakdown</h3>
            <div className="mt-4 space-y-4">
              {computed.result.lines.map((l, i) => {
                const options = recommendTopOptions(lines[i]);
                return (
                  <div key={i} className="rounded-xl border border-zinc-100 bg-zinc-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div><p className="font-medium text-zinc-900">{l.label}</p><p className="text-xs text-zinc-500">{l.modelId} · {lines[i].taskType.replaceAll("_", " ")} · {lines[i].qualityRequirement.replaceAll("_", " ")}</p></div>
                      <div className="text-sm text-zinc-700"><span className="mr-3">Baseline {formatCents(l.baselineCents)}</span><span className="mr-3">Optimized {formatCents(l.optimisedCents)}</span><span className="font-semibold text-emerald-700">Save {formatCents(l.savingsCents)}/mo</span></div>
                    </div>
                    <p className="mt-2 text-sm text-zinc-700"><span className="font-medium">Why:</span> {reasonForLine(lines[i])}</p>
                    <div className="mt-3 text-sm text-zinc-700"><span className="font-medium">Top 3 options:</span>
                      <ul className="mt-2 space-y-2">
                        {options.map((o) => (
                          <li key={o.id} className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-medium text-zinc-900">{o.name} <span className="font-normal text-zinc-500">({o.providerLabel})</span></span>
                              <span className="text-xs text-zinc-600">{o.estimatedMonthlyCost} · {o.qualityTier} · {o.pricing}</span>
                            </div>
                            <p className="mt-1 text-xs text-zinc-600">{o.tradeoff}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                    {l.notes.length > 0 && <ul className="mt-2 list-disc pl-5 text-xs text-zinc-500">{l.notes.map((n, idx) => <li key={idx}>{n}</li>)}</ul>}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h3 className="text-lg font-semibold text-zinc-950">Save / share this report</h3>
            <p className="mt-1 text-sm text-zinc-600">Email capture is optional and happens only after results. The shareable link strips email/company name.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label htmlFor="lead-email" className="text-sm"><span className="text-zinc-700">Work email (optional)</span><input id="lead-email" className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></label>
              <label htmlFor="lead-company" className="text-sm"><span className="text-zinc-700">Company (optional, private)</span><input id="lead-company" className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Acme Inc." /></label>
              <label htmlFor="lead-role" className="text-sm"><span className="text-zinc-700">Role (optional, private)</span><input id="lead-role" className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Founder / Eng / FinOps" /></label>
              <label htmlFor="lead-spend-band" className="text-sm"><span className="text-zinc-700">Monthly LLM spend band (optional)</span>
                <select id="lead-spend-band" className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={monthlySpendBand} onChange={(e) => setMonthlySpendBand(e.target.value)}>
                  <option value="">Select...</option>
                  <option value="under_100">Under $100/mo</option>
                  <option value="100_1000">$100-$1,000/mo</option>
                  <option value="1000_10000">$1,000-$10,000/mo</option>
                  <option value="10000_plus">$10,000+/mo</option>
                </select>
              </label>
            </div>
            <div className="mt-4 flex gap-3 flex-wrap items-center">
              <button type="button" onClick={saveReport} className="rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white">Create share link {email ? "& email report" : ""}</button>
              {reportUrl && <a href={reportUrl} className="text-sm text-emerald-700 underline" target="_blank" rel="noreferrer">{reportUrl}</a>}
            </div>
            {saveMsg && <p role="status" aria-live="polite" className="mt-2 text-sm text-zinc-700">{saveMsg}</p>}
            {emailStatus && <p role="status" aria-live="polite" className="mt-1 text-sm text-zinc-600">{emailStatus}</p>}
          </div>
        </section>
      ) : (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Calculation error: {computed.error}</div>
      )}

      <p className="text-xs text-zinc-500">Pricing checked 2026-12-20 from official vendor pages where available. Estimates are directional; verify against real bills. No LLM is used for cost math.</p>
    </div>
  );
}

