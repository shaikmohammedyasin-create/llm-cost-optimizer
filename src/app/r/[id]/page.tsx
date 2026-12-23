import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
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

function ReportSkeleton() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6" aria-busy="true" aria-label="Loading report">
      <div className="h-4 w-24 animate-pulse rounded bg-surface-subtle" />
      <div className="mt-4 h-10 w-2/3 animate-pulse rounded-xl bg-surface-subtle" />
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-2xl bg-surface-subtle" />
        <div className="h-24 animate-pulse rounded-2xl bg-surface-subtle" />
        <div className="h-24 animate-pulse rounded-2xl bg-surface-subtle" />
      </div>
      <div className="mt-6 h-64 animate-pulse rounded-2xl bg-surface-subtle" />
    </main>
  );
}

export default function ReportPage({ params }: Props) {
  return (
    <Suspense fallback={<ReportSkeleton />}>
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
  const result = report.result as WorkloadResult & {
    levers?: {
      downgradeCents: number;
      routingCents: number;
      cachingCents: number;
      batchCents: number;
      meterlineCents: number;
      totalSavingsCents: number;
    };
  };
  const annual = result.savingsCents * 12;
  const savingsPct =
    result.baselineCents > 0 ? Math.round((result.savingsCents * 1000) / result.baselineCents) / 10 : 0;

  const leverRows: { label: string; cents: number }[] = [
    { label: "Model downgrade", cents: result.levers?.downgradeCents ?? 0 },
    { label: "Smart routing", cents: result.levers?.routingCents ?? 0 },
    { label: "Prompt caching", cents: result.levers?.cachingCents ?? 0 },
    { label: "Batch processing", cents: result.levers?.batchCents ?? 0 },
    { label: "Meterline (labeled assumption)", cents: result.levers?.meterlineCents ?? 0 },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 rounded-md text-base font-semibold tracking-tight">
            <span aria-hidden="true" className="text-accent-text">⫶</span>
            <span>Squeeze</span>
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            Open the calculator
          </Link>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-text">Squeeze report</p>
        <h1 className="mt-2.5 text-3xl font-semibold tracking-tight sm:text-4xl">
          Estimated LLM savings: {formatCents(result.savingsCents)}
          <span className="text-lg font-normal text-muted">/mo</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          Baseline {formatCents(result.baselineCents)}/mo → optimized {formatCents(result.optimisedCents)}/mo
          ({formatCents(annual)}/year). Deterministic estimate; no PII included in this public view.
        </p>

        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-4 card-shadow">
            <p className="text-xs font-medium text-muted">Baseline</p>
            <p className="mt-1 font-data text-2xl font-semibold">{formatCents(result.baselineCents)}</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-4 card-shadow">
            <p className="text-xs font-medium text-muted">Optimized</p>
            <p className="mt-1 font-data text-2xl font-semibold text-accent-text">
              {formatCents(result.optimisedCents)}
            </p>
          </div>
          <div className="rounded-2xl border border-accent-border bg-accent-soft p-4 card-shadow">
            <p className="text-xs font-medium text-accent-text">Savings ({savingsPct}%)</p>
            <p className="mt-1 font-data text-2xl font-semibold">{formatCents(result.savingsCents)}</p>
          </div>
        </div>

        <section
          aria-labelledby="levers-heading"
          className="mt-6 rounded-2xl border border-border bg-surface p-5 card-shadow sm:p-6"
        >
          <h2 id="levers-heading" className="text-lg font-semibold tracking-tight">
            Lever savings
          </h2>
          <dl className="mt-3 divide-y divide-border text-sm">
            {leverRows.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 py-2">
                <dt className="text-foreground-secondary">{row.label}</dt>
                <dd className={`font-data font-medium ${row.cents > 0 ? "text-accent-text" : "text-muted"}`}>
                  {formatCents(row.cents)}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-labelledby="lines-heading"
          className="mt-6 rounded-2xl border border-border bg-surface p-5 card-shadow sm:p-6"
        >
          <h2 id="lines-heading" className="text-lg font-semibold tracking-tight">
            Line breakdown
          </h2>
          <ul className="mt-3 divide-y divide-border">
            {result.lines.map((line, index) => (
              <li key={index} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{line.label}</p>
                  <p className="font-data text-xs text-muted">{line.modelId}</p>
                </div>
                <div className="font-data text-foreground-secondary">
                  {formatCents(line.baselineCents)} →{" "}
                  <span className="font-medium text-accent-text">{formatCents(line.optimisedCents)}</span>{" "}
                  <span className="text-xs text-muted">(save {formatCents(line.savingsCents)})</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {result.notes.length > 0 ? (
          <section
            aria-labelledby="notes-heading"
            className="mt-6 rounded-2xl border border-border bg-surface-subtle p-5 sm:p-6"
          >
            <h2 id="notes-heading" className="text-sm font-semibold">
              Assumptions
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted">
              {result.notes.map((note, index) => (
                <li key={index}>{note}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="mt-8 text-xs leading-relaxed text-muted">
          Generated {new Date(report.createdAt).toLocaleString()}. No email, company name, role, or spend band is
          stored in this public view. Pricing checked 2026-12-20 against official vendor pages.
        </p>
      </main>

      <footer className="border-t border-border bg-surface no-print">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-muted sm:px-6">
          <p>Squeeze by Meterline-minded builders. Deterministic estimates, not a bill.</p>
          <div className="flex gap-4 font-medium">
            <Link href="/" className="hover:text-foreground">Calculator</Link>
            <a href="https://meterline.ai" target="_blank" rel="noreferrer" className="hover:text-foreground">Meterline</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
