import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import type { Metadata } from "next";
import { getReport, toPublicReport } from "@/lib/report-store";
import { formatCents } from "@/lib/cost-engine";
import type { WorkloadResult } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const report = await getReport(id);
  if (!report) return { title: "Report not found - Squeeze" };
  const result = report.result as WorkloadResult;
  const title = `Squeeze report: save ${formatCents(result.savingsCents)}/mo`;
  const description = `Baseline ${formatCents(result.baselineCents)}/mo -> optimized ${formatCents(result.optimisedCents)}/mo. Deterministic LLM cost estimate.`;
  return {
    title,
    description,
    openGraph: { title, description, images: [`/r/${id}/opengraph-image`] },
    twitter: { card: "summary_large_image", title, description, images: [`/r/${id}/opengraph-image`] },
  };
}

export default function ReportPage({ params }: Props) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-10 sm:px-6"><p className="text-sm text-zinc-500">Loading report…</p></main>}>
      <ReportContent params={params} />
    </Suspense>
  );
}

async function ReportContent({ params }: Props) {
  await connection();
  const { id } = await params;
  const stored = await getReport(id);
  if (!stored) notFound();
  const report = toPublicReport(stored);
  const result = report.result as WorkloadResult & { levers?: { downgradeCents:number; routingCents:number; cachingCents:number; batchCents:number; meterlineCents:number; totalSavingsCents:number } };
  const annual = result.savingsCents * 12;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-sm font-semibold tracking-wide text-emerald-700">SQUEEZE REPORT</p>
      <h1 className="mt-3 text-3xl font-semibold text-zinc-950">Estimated LLM savings: {formatCents(result.savingsCents)}<span className="text-lg font-normal text-zinc-500">/mo</span></h1>
      <p className="mt-2 text-zinc-600">Baseline {formatCents(result.baselineCents)}/mo -&gt; optimized {formatCents(result.optimisedCents)}/mo ({formatCents(annual)}/year). Deterministic estimate; no PII included.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4"><p className="text-sm text-zinc-500">Baseline</p><p className="text-2xl font-semibold">{formatCents(result.baselineCents)}</p></div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4"><p className="text-sm text-zinc-500">Optimized</p><p className="text-2xl font-semibold text-emerald-700">{formatCents(result.optimisedCents)}</p></div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4"><p className="text-sm text-zinc-500">Annual savings</p><p className="text-2xl font-semibold">{formatCents(annual)}</p></div>
      </div>

      <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="font-semibold text-zinc-950">Lever savings</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 text-sm text-zinc-700">
          <li>Downgrade: <strong>{formatCents(result.levers?.downgradeCents ?? 0)}</strong></li>
          <li>Routing: <strong>{formatCents(result.levers?.routingCents ?? 0)}</strong></li>
          <li>Caching: <strong>{formatCents(result.levers?.cachingCents ?? 0)}</strong></li>
          <li>Batch: <strong>{formatCents(result.levers?.batchCents ?? 0)}</strong></li>
          <li>Meterline (assumption): <strong>{formatCents(result.levers?.meterlineCents ?? 0)}</strong></li>
        </ul>
      </div>

      <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="font-semibold text-zinc-950">Line breakdown</h2>
        <div className="mt-4 space-y-3">
          {result.lines.map((l, i) => (
            <div key={i} className="flex flex-wrap justify-between gap-2 border-b border-zinc-100 pb-3 text-sm">
              <div><p className="font-medium text-zinc-900">{l.label}</p><p className="text-zinc-500">{l.modelId}</p></div>
              <div className="text-zinc-700">{formatCents(l.baselineCents)} -&gt; <span className="text-emerald-700 font-medium">{formatCents(l.optimisedCents)}</span> (save {formatCents(l.savingsCents)})</div>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-8 text-xs text-zinc-500">Generated {new Date(report.createdAt).toLocaleString()}. No email/company name is stored in this public view. Pricing checked 2026-12-20.</p>
    </main>
  );
}