'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_CALCULATOR_STATE,
  MAX_WORKLOAD_LINES,
  SEED_WORKLOADS,
  getDefaultModelForProvider,
} from '../data/mock';
import { useCalculatorStorage, useReportsIndex } from '../hooks/useLocalStorage';
import { useToast } from '../hooks/useToast';
import {
  explainZeroDowngrade,
  formatUsd,
  generateReportId,
  inferWorkloadFromText,
} from '../lib/demo-engine';
import { toApiLines, toApiSettings } from '../lib/api-adapter';
import { calculateSavings } from '../lib/real-engine';
import type { LeverConfig, SavedReport, WorkloadLine } from '../types';
import { IntakeBox } from './calculator/IntakeBox';
import { LeversPanel } from './calculator/LeversPanel';
import { ResultsPanel } from './calculator/ResultsPanel';
import { SavedReportsSection } from './calculator/SavedReportsSection';
import { WorkloadEditor } from './calculator/WorkloadEditor';
import { Layout } from './ui/Layout';
import { ToastRegion } from './ui/Toast';

const HERO_BADGES = [
  'No LLM in pricing math',
  'Verified pricing sources',
  'Shareable report',
] as const;

export function LandingPage() {
  const [state, setState] = useCalculatorStorage();
  const { reports, saveReport, deleteReport } = useReportsIndex();
  const router = useRouter();
  const { toasts, showToast: onNotify, dismissToast } = useToast();

  const [intakeStatus, setIntakeStatus] = useState<{
    message: string | null;
    tone: 'idle' | 'success' | 'error';
  }>({ message: null, tone: 'idle' });

  const result = useMemo(
    () => calculateSavings(state.workloads, state.levers),
    [state.workloads, state.levers],
  );

  const downgradeNote = useMemo(
    () => explainZeroDowngrade(state.workloads),
    [state.workloads],
  );

  const handleIntakeChange = useCallback(
    (intakeText: string) => {
      setState((prev) => ({ ...prev, intakeText }));
    },
    [setState],
  );

  const handleIntakeSubmit = useCallback(
    (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) {
        setIntakeStatus({
          message: 'Enter a short workload description or pick an example chip first.',
          tone: 'error',
        });
        return;
      }
      setState((prev) => {
        if (prev.workloads.length >= MAX_WORKLOAD_LINES) {
          setIntakeStatus({
            message: 'Maximum of 6 workload lines reached. Remove one before adding another.',
            tone: 'error',
          });
          return prev;
        }
        const inference = inferWorkloadFromText(trimmed, prev.workloads.length);
        const existingIds = new Set(prev.workloads.map((w) => w.id));
        const uniqueLine: WorkloadLine = existingIds.has(inference.line.id)
          ? { ...inference.line, id: `${inference.line.id}-${Date.now().toString(36)}` }
          : inference.line;

        setIntakeStatus({
          message: inference.summary,
          tone: 'success',
        });

        return {
          ...prev,
          intakeText: trimmed,
          workloads: [...prev.workloads, uniqueLine],
        };
      });
    },
    [setState],
  );

  const handleAddBlank = useCallback(() => {
    setState((prev) => {
      if (prev.workloads.length >= MAX_WORKLOAD_LINES) return prev;
      const model = getDefaultModelForProvider('OpenAI', 'balanced');
      const newLine: WorkloadLine = {
        id: `wl-${Date.now().toString(36)}-${prev.workloads.length + 1}`,
        label: `Workload ${prev.workloads.length + 1}`,
        provider: model.provider,
        modelId: model.id,
        taskType: 'chat',
        qualityRequirement: 'balanced',
        requestsPerMonth: 50_000,
        avgInputTokens: 1_200,
        avgOutputTokens: 300,
        inputTokensPerMonth: 60_000_000,
        outputTokensPerMonth: 15_000_000,
        cacheHitPct: 30,
        easySharePct: 50,
        batchSharePct: 10,
      };
      return { ...prev, workloads: [...prev.workloads, newLine] };
    });
  }, [setState]);

  const handleDuplicateLine = useCallback(
    (lineId: string) => {
      setState((prev) => {
        if (prev.workloads.length >= MAX_WORKLOAD_LINES) return prev;
        const idx = prev.workloads.findIndex((line) => line.id === lineId);
        if (idx === -1) return prev;
        const source = prev.workloads[idx];
        const copy: WorkloadLine = {
          ...source,
          id: `wl-${Date.now().toString(36)}-dup`,
          label: `${source.label || 'Workload'} (copy)`.slice(0, 60),
          provenance: source.provenance ? { ...source.provenance } : undefined,
        };
        const next = [...prev.workloads];
        next.splice(idx + 1, 0, copy);
        return { ...prev, workloads: next };
      });
      onNotify('Duplicated workload line for comparison.', 'info');
    },
    [onNotify, setState],
  );

  const handleUpdateLine = useCallback(
    (lineId: string, updated: WorkloadLine) => {
      setState((prev) => ({
        ...prev,
        workloads: prev.workloads.map((line) => (line.id === lineId ? updated : line)),
      }));
    },
    [setState],
  );

  const handleRemoveLine = useCallback(
    (lineId: string) => {
      setState((prev) => ({
        ...prev,
        workloads: prev.workloads.filter((line) => line.id !== lineId),
      }));
    },
    [setState],
  );

  const handleClearAll = useCallback(() => {
    setState((prev) => ({ ...prev, workloads: [] }));
    onNotify('Cleared all workload lines.', 'info');
  }, [onNotify, setState]);

  const handleRestoreDemo = useCallback(() => {
    setState((prev) => ({
      ...prev,
      workloads: SEED_WORKLOADS.map((line) => ({ ...line })),
      levers: { ...DEFAULT_CALCULATOR_STATE.levers },
    }));
    onNotify('Restored sample workload.', 'info');
  }, [onNotify, setState]);

  const handleLeversChange = useCallback(
    (levers: LeverConfig) => {
      setState((prev) => ({ ...prev, levers }));
    },
    [setState],
  );

  const handleEmailChange = useCallback(
    (email: string) => {
      setState((prev) => ({ ...prev, email }));
    },
    [setState],
  );

  const handleEmailSubmit = useCallback(
    async (validEmail: string) => {
      const reportId = generateReportId(`email-${validEmail}`);
      const report: SavedReport = {
        id: reportId,
        createdAt: new Date().toISOString(),
        intakeText: state.intakeText,
        workloads: state.workloads,
        levers: state.levers,
        result,
        capturedEmail: validEmail,
      };
      saveReport(report);
      setState((prev) => ({ ...prev, email: validEmail }));
      try {
        const res = await fetch('/api/reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lines: toApiLines(state.workloads),
            settings: toApiSettings(state.levers),
            email: validEmail,
          }),
        });
        if (!res.ok) throw new Error(`Report API returned ${res.status}`);
        const data = (await res.json()) as {
          report?: { id?: string };
          email?: { sent?: boolean; reason?: string };
        };
        if (data.report?.id) saveReport({ ...report, id: data.report.id });
        if (data.email?.sent) {
          onNotify(`Report emailed to ${validEmail}.`, 'success');
        } else {
          onNotify(
            data.email?.reason
              ? `Report saved, but email was not sent: ${data.email.reason}`
              : 'Report saved, but email could not be sent right now.',
            'error',
          );
        }
      } catch {
        onNotify('Could not reach the server. The report is kept in this browser only.', 'error');
      }
    },
    [onNotify, result, saveReport, setState, state.intakeText, state.levers, state.workloads],
  );

  const handleSaveShare = useCallback(async () => {
    if (state.workloads.length === 0) return;
    const localId = generateReportId(
      state.workloads.map((w) => w.label).join('-') || 'report',
    );
    const report: SavedReport = {
      id: localId,
      createdAt: new Date().toISOString(),
      intakeText: state.intakeText,
      workloads: state.workloads,
      levers: state.levers,
      result,
      capturedEmail: state.email || undefined,
    };
    saveReport(report);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lines: toApiLines(state.workloads),
          settings: toApiSettings(state.levers),
          email: state.email || '',
        }),
      });
      if (!res.ok) throw new Error(`Report API returned ${res.status}`);
      const data = (await res.json()) as { report: { id: string } };
      saveReport({ ...report, id: data.report.id });
      onNotify('Report saved. Opening your share link.', 'success');
      router.push(`/r/${data.report.id}`);
    } catch {
      onNotify(
        'Could not save the report to the server. It is kept in this browser only.',
        'error',
      );
    }
  }, [onNotify, result, router, saveReport, state]);

  const handleDeleteReport = useCallback(
    (id: string) => {
      deleteReport(id);
      onNotify(`Removed saved report ${id}.`, 'info');
    },
    [deleteReport, onNotify],
  );

  const handleOpenReport = useCallback(
    (id: string) => {
      const saved = reports.find((report) => report.id === id);
      if (!saved) return;
      setState({
        intakeText: saved.intakeText,
        workloads: saved.workloads.slice(0, MAX_WORKLOAD_LINES),
        levers: { ...saved.levers },
        email: saved.capturedEmail ?? '',
      });
      onNotify('Loaded the saved report into the calculator.', 'info');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [onNotify, reports, setState],
  );

  return (
    <Layout showCalculatorNav>
      {/* Hero section — exact requested copy */}
      <section aria-labelledby="hero-heading" className="max-w-3xl pb-8 sm:pb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-text">
          SQUEEZE
        </p>
        <h1
          id="hero-heading"
          className="mt-2.5 text-[40px] leading-[1.08] font-semibold tracking-tight text-foreground sm:text-5xl [text-wrap:balance]"
        >
          See where your LLM spend is leaking.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted max-w-2xl">
          A deterministic cost calculator for real workloads. Model downgrade, routing,
          prompt caching, batching - and an honest Meterline option when it actually makes
          sense.
        </p>

        <ul
          aria-label="Calculator guarantees"
          className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-foreground-secondary"
        >
          {HERO_BADGES.map((badge, index) => (
            <li key={badge} className="inline-flex items-center gap-4">
              {index > 0 ? (
                <span aria-hidden="true" className="hidden sm:inline text-border-strong">
                  /
                </span>
              ) : null}
              <span>{badge}</span>
            </li>
          ))}
        </ul>

        {/* Quick mobile jump link so phone users don't scroll past 6 cards */}
        {result.hasUsage ? (
          <div className="mt-5 lg:hidden">
            <a
              href="#monthly-estimate"
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-accent-border bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent-text transition-colors hover:opacity-90"
            >
              <span>Jump to estimate:</span>
              <span className="font-data font-semibold">
                {formatUsd(result.totalSavingsCents)}/mo saved
              </span>
            </a>
          </div>
        ) : null}
      </section>

      {/* Main two-column calculator workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-6 lg:col-span-7 min-w-0">
          <IntakeBox
            value={state.intakeText}
            onChange={handleIntakeChange}
            onSubmit={handleIntakeSubmit}
            statusMessage={intakeStatus.message}
            statusTone={intakeStatus.tone}
            atCapacity={state.workloads.length >= MAX_WORKLOAD_LINES}
          />

          <WorkloadEditor
            workloads={state.workloads}
            lineResults={result.lineResults}
            onAddBlank={handleAddBlank}
            onUpdate={handleUpdateLine}
            onDuplicate={handleDuplicateLine}
            onRemove={handleRemoveLine}
            onClearAll={handleClearAll}
            onRestoreDemo={handleRestoreDemo}
          />

          <LeversPanel
            levers={state.levers}
            leverBreakdowns={result.levers}
            downgradeNote={downgradeNote}
            onChange={handleLeversChange}
          />

          <SavedReportsSection reports={reports} onDelete={handleDeleteReport} onOpen={handleOpenReport} />
        </div>

        <aside className="lg:col-span-5 min-w-0" aria-label="Cost estimate summary">
          <ResultsPanel
            result={result}
            downgradeNote={downgradeNote}
            email={state.email}
            onEmailChange={handleEmailChange}
            onEmailSubmit={handleEmailSubmit}
            onSaveShare={handleSaveShare}
            canSave={state.workloads.length > 0}
          />
        </aside>
      </div>

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </Layout>
  );
}
