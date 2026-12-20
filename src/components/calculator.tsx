"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MODEL_OPTIONS, MODEL_REGISTRY, buildRegistryIndex, getModel } from "@/data/models";
import { computeWorkload, formatCents } from "@/lib/cost-engine";
import type { LeverSettings, WorkloadLine } from "@/lib/types";

type LineUI = WorkloadLine & { inferred?: Record<string, boolean> };

const DEFAULT_LINE: LineUI = {
  label: "Support chat",
  modelId: "gpt-6.2-sol",
  inputTokensPerMonth: 10_000_000,
  outputTokensPerMonth: 3_000_000,
  cacheHitRatePct: 20,
  easySharePct: 25,
  batchSharePct: 10,
};

const EXAMPLES = [
  "We run a support bot on GPT-4 class, ~10M input tokens and 3M output tokens per month, 20% repeated prompts.",
  "Anthropic Sonnet for RAG answers: 5M input / 1M output monthly, 30% easy classification, some batch jobs.",
  "Gemini Flash extraction pipeline, 50M input tokens/month, 10M output, 60% cacheable, 40% batchable overnight.",
];

const STORAGE_KEY = "squeeze:v1";

function loadState(): { lines: LineUI[]; settings: LeverSettings } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function pct(v: number) { return Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0)); }
function tok(v: number) { return Math.max(0, Math.floor(Number.isFinite(v) ? v : 0)); }

function reasonForLine(line: WorkloadLine): string {
  const model = MODEL_REGISTRY.find((m) => m.id === line.modelId);
  const reasons: string[] = [];
  if (line.easySharePct > 0) reasons.push(`${line.easySharePct}% looks routable to a smaller model`);
  if (line.cacheHitRatePct > 0 && model?.cacheReadCentsPerMtok != null) reasons.push(`${line.cacheHitRatePct}% prompt cache hit potential`);
  if (line.batchSharePct > 0 && model?.batchDiscountPct != null) reasons.push(`${line.batchSharePct}% can run as batch`);
  if (model?.tier !== "smallest") reasons.push("some traffic can downgrade one tier");
  return reasons.length ? reasons.join("; ") + "." : "No major lever applies with current inputs; adjust levers to test savings.";
}

function topOptions(modelId: string): string[] {
  const idx = buildRegistryIndex();
  const model = getModel(idx, modelId);
  if (!model) return ["Use a verified model from the registry."];
  const same = MODEL_REGISTRY.filter((m) => m.provider === model.provider);
  const smallest = same.find((m) => m.tier === "smallest");
  const mid = same.find((m) => m.tier === "mid");
  const flagship = same.find((m) => m.tier === "flagship");
  const opts: string[] = [];
  if (flagship) opts.push(`Keep ${flagship.id} for hard/edge cases (quality floor).`);
  if (mid) opts.push(`Default to ${mid.id} for routine traffic after evals.`);
  if (smallest) opts.push(`Route easy share to ${smallest.id} for high-volume simple tasks.`);
  return opts.slice(0, 3);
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
  const showMeterline = computed.ok && computed.result.baselineCents > 100000; // > $1000/mo
  const showHonest = computed.ok && computed.result.baselineCents > 0 && computed.result.baselineCents < 5000; // < $50/mo

  async function runIntake() {
    setIntakeLoading(true); setIntakeMsg(null);
    try {
      const res = await fetch("/api/intake", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ description }) });
      const data = await res.json();
      const intake = data.data;
      if (intake?.lines?.length) {
        setLines(intake.lines.map((l: { line: WorkloadLine; sources?: Record<string, string> }) => ({ ...l.line, inferred: Object.fromEntries(Object.entries(l.sources || {}).map(([k, v]) => [k, v === "inferred"])) })));
        setIntakeMsg(data.reason || (data.mode === "llm" ? "AI structured your workload. Review inferred fields before calculating." : "Used manual fallback. Review inferred fields before calculating."));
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
      const res = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines, settings, email: email || undefined, companyName: companyName || undefined }) });
      const data = await res.json();
      if (!res.ok) { setSaveMsg(data.error || "Could not save report."); return; }
      setReportUrl(data.reportUrl);
      setEmailStatus(data.email?.sent ? `Report emailed to ${email}.` : (email ? `Share link created. Email not sent: ${data.email?.reason || "not configured"}.` : "Share link created."));
      setSaveMsg(`Saved (${data.storage} storage).`);
    } catch { setSaveMsg("Could not save report."); }
  }

  function updateLine(i: number, patch: Partial<LineUI>) {
    setLines((prev) => prev.map((l, idx) => idx === i ? { ...l, ...patch } : l));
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
          <p className="mt-2 text-sm text-zinc-600 max-w-2xl">WeÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ll structure it into a workload estimate. AI is used only for intake ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â <strong>never for pricing math</strong>. You review every inferred field before calculation.</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" onClick={() => setDescription(ex)} className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50 text-left">{ex.slice(0, 72)}ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦</button>
          ))}
        </div>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1500} rows={4} className="mt-4 w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500" placeholder="e.g. We run a support bot on Claude Sonnet, about 8M input tokens and 2M output tokens per month..." />
        <div className="mt-3 flex items-center gap-3 flex-wrap">
          <button type="button" onClick={runIntake} disabled={intakeLoading || !description.trim()} className="rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50">{intakeLoading ? "StructuringÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦" : "Structure my workload"}</button>
          <span className="text-xs text-zinc-500">{description.length}/1500 ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â· server-side only ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â· $5/day cap ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â· falls back to manual</span>
        </div>
        {intakeMsg && <p className="mt-3 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900">{intakeMsg}</p>}
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-xl font-semibold text-zinc-950">Workload lines</h2>
            <p className="mt-1 text-sm text-zinc-600">All math is deterministic (integer cents). Edit anything ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â results update instantly.</p>
          </div>
          <button type="button" onClick={addLine} className="rounded-full border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-50">+ Add line</button>
        </div>
        <div className="mt-6 space-y-6">
          {lines.map((l, i) => (
            <div key={i} className="rounded-xl border border-zinc-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-zinc-900">Line {i + 1}</span>
                  {l.inferred && Object.values(l.inferred).some(Boolean) && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">contains inferred values ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â review</span>}
                </div>
                {lines.length > 1 && <button type="button" onClick={() => removeLine(i)} className="text-xs text-zinc-500 hover:text-red-600">Remove</button>}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-sm"><span className="text-zinc-700">Label {l.inferred?.label && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.label} onChange={(e) => updateLine(i, { label: e.target.value })} /></label>
                <label className="text-sm"><span className="text-zinc-700">Model {l.inferred?.modelId && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span>
                  <select className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.modelId} onChange={(e) => updateLine(i, { modelId: e.target.value })}>
                    {MODEL_OPTIONS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </label>
                <label className="text-sm"><span className="text-zinc-700">Input tokens / month {l.inferred?.inputTokensPerMonth && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input type="number" min={0} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.inputTokensPerMonth} onChange={(e) => updateLine(i, { inputTokensPerMonth: tok(Number(e.target.value)) })} /></label>
                <label className="text-sm"><span className="text-zinc-700">Output tokens / month {l.inferred?.outputTokensPerMonth && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input type="number" min={0} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.outputTokensPerMonth} onChange={(e) => updateLine(i, { outputTokensPerMonth: tok(Number(e.target.value)) })} /></label>
                <label className="text-sm"><span className="text-zinc-700">Cache hit % {l.inferred?.cacheHitRatePct && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input type="number" min={0} max={100} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.cacheHitRatePct} onChange={(e) => updateLine(i, { cacheHitRatePct: pct(Number(e.target.value)) })} /></label>
                <label className="text-sm"><span className="text-zinc-700">Easy/routable % {l.inferred?.easySharePct && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input type="number" min={0} max={100} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.easySharePct} onChange={(e) => updateLine(i, { easySharePct: pct(Number(e.target.value)) })} /></label>
                <label className="text-sm"><span className="text-zinc-700">Batch-eligible % {l.inferred?.batchSharePct && <mark className="ml-1 rounded bg-amber-100 px-1 text-[10px]">inferred</mark>}</span><input type="number" min={0} max={100} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={l.batchSharePct} onChange={(e) => updateLine(i, { batchSharePct: pct(Number(e.target.value)) })} /></label>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {(["downgrade","routing","caching","batch"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm"><input type="checkbox" checked={settings[k]} onChange={(e) => setSettings({ ...settings, [k]: e.target.checked })} /><span className="capitalize">{k}</span></label>
          ))}
          <label className="text-sm rounded-lg border border-zinc-200 px-3 py-2"><span className="text-zinc-700">Meterline discount % (assumption)</span><input type="number" min={0} max={100} className="mt-1 w-full rounded-md border border-zinc-300 px-2 py-1" value={settings.meterlineDiscountPct} onChange={(e) => setSettings({ ...settings, meterlineDiscountPct: pct(Number(e.target.value)) })} /></label>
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
              <p className="font-medium">Honest take: your baseline is under $50/mo.</p>
              <p className="mt-1">The savings are real but small. A full optimization workflow may not be worth it yet ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â focus on correctness first. Want a nudge when prices drop?</p>
              <div className="mt-3 flex gap-2 flex-wrap">
                <input className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm" placeholder="you@company.com (price-drop alerts)" value={email} onChange={(e) => setEmail(e.target.value)} />
                <button type="button" onClick={saveReport} className="rounded-full bg-amber-900 px-4 py-2 text-sm text-white">Save & notify me</button>
              </div>
            </div>
          )}

          {showMeterline && (
            <div className="rounded-2xl border border-zinc-900 bg-zinc-950 p-6 text-white">
              <p className="text-sm font-medium text-emerald-300">YouÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢re likely leaving real money on the table</p>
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
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip formatter={(v) => `$${Number(v ?? 0).toFixed(2)}`} /><Bar dataKey="usd" fill="#059669" radius={[6,6,0,0]} /></BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <h3 className="font-semibold text-zinc-950">Savings by lever (monthly)</h3>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={leverChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip formatter={(v) => `$${Number(v ?? 0).toFixed(2)}`} /><Bar dataKey="usd" fill="#18181b" radius={[6,6,0,0]} /></BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-xs text-zinc-500">Meterline lever is a labeled assumption, applied once at workload level.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h3 className="text-lg font-semibold text-zinc-950">Per-line breakdown</h3>
            <div className="mt-4 space-y-4">
              {computed.result.lines.map((l, i) => (
                <div key={i} className="rounded-xl border border-zinc-100 bg-zinc-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><p className="font-medium text-zinc-900">{l.label}</p><p className="text-xs text-zinc-500">{l.modelId}</p></div>
                    <div className="text-sm text-zinc-700"><span className="mr-3">Baseline {formatCents(l.baselineCents)}</span><span className="mr-3">Optimized {formatCents(l.optimisedCents)}</span><span className="font-semibold text-emerald-700">Save {formatCents(l.savingsCents)}/mo</span></div>
                  </div>
                  <p className="mt-2 text-sm text-zinc-700"><span className="font-medium">Why:</span> {reasonForLine(lines[i])}</p>
                  <div className="mt-2 text-sm text-zinc-700"><span className="font-medium">Top 3 options:</span>
                    <ul className="mt-1 list-disc pl-5">{topOptions(l.modelId).map((o) => <li key={o}>{o}</li>)}</ul>
                  </div>
                  {l.notes.length > 0 && <ul className="mt-2 list-disc pl-5 text-xs text-zinc-500">{l.notes.map((n, idx) => <li key={idx}>{n}</li>)}</ul>}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h3 className="text-lg font-semibold text-zinc-950">Save / share this report</h3>
            <p className="mt-1 text-sm text-zinc-600">Email capture is optional and happens only after results. The shareable link strips email/company name.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm"><span className="text-zinc-700">Work email (optional)</span><input className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></label>
              <label className="text-sm"><span className="text-zinc-700">Company (optional, private)</span><input className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Acme Inc." /></label>
            </div>
            <div className="mt-4 flex gap-3 flex-wrap items-center">
              <button type="button" onClick={saveReport} className="rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white">Create share link {email ? "& email report" : ""}</button>
              {reportUrl && <a href={reportUrl} className="text-sm text-emerald-700 underline" target="_blank" rel="noreferrer">{reportUrl}</a>}
            </div>
            {saveMsg && <p className="mt-2 text-sm text-zinc-700">{saveMsg}</p>}
            {emailStatus && <p className="mt-1 text-sm text-zinc-600">{emailStatus}</p>}
          </div>
        </section>
      ) : (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Calculation error: {computed.error}</div>
      )}

      <p className="text-xs text-zinc-500">Pricing checked 2026-12-20 from official vendor pages where available. Estimates are directional; verify against real bills. No LLM is used for cost math.</p>
    </div>
  );
}