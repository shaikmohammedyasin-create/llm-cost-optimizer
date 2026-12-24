import { Suspense, lazy, useState, type FormEvent } from 'react';
import { METERLINE_INFO_ITEMS } from '../../data/mock';
import { formatUsd, validateEmail } from '../../lib/demo-engine';
import type { CalculationResult } from '../../types';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { inputBaseClasses } from '../ui/Field';
import { ArrowRightIcon, ShareIcon } from '../ui/Icons';
import { InfoDialog } from '../ui/InfoDialog';

const LazyResultsChart = lazy(() =>
  import('./ResultsChart').then((mod) => ({ default: mod.ResultsChart })),
);

function ChartSkeleton() {
  return (
    <div
      className="h-[248px] w-full animate-pulse rounded-lg border border-border bg-surface-subtle"
      aria-label="Loading cost comparison chart"
    />
  );
}

interface ResultsPanelProps {
  result: CalculationResult;
  downgradeNote: string | null;
  email: string;
  onEmailChange: (email: string) => void;
  onEmailSubmit: (email: string) => void;
  onSaveShare: () => void;
  canSave: boolean;
}

export function ResultsPanel({
  result,
  downgradeNote,
  email,
  onEmailChange,
  onEmailSubmit,
  onSaveShare,
  canSave,
}: ResultsPanelProps) {
  const [emailError, setEmailError] = useState<string | null>(null);
  const [meterlineOpen, setMeterlineOpen] = useState(false);

  const handleEmailForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateEmail(email)) {
      setEmailError('Enter a valid email address (for example, name@company.com).');
      return;
    }
    setEmailError(null);
    onEmailSubmit(email.trim());
  };

  const activeLevers = result.levers.filter((l) => l.savingsCents > 0);

  return (
    <Card
      as="section"
      ariaLabelledBy="results-heading"
      className="p-5 sm:p-6 lg:sticky lg:top-6 scroll-mt-6"
    >
      <div id="monthly-estimate" className="flex items-baseline justify-between gap-2">
        <h2 id="results-heading" className="text-xl font-semibold tracking-tight text-foreground">
          Monthly estimate
        </h2>
        <span className="text-xs font-medium text-muted">Verified pricing</span>
      </div>

      {!result.hasUsage ? (
        <div className="mt-5 rounded-xl border border-dashed border-border-strong bg-surface-subtle p-6 text-center">
          <p className="text-sm font-medium text-foreground">Waiting for token volume</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Add a workload line or enter monthly requests and tokens to compare baseline vs optimized spend.
          </p>
        </div>
      ) : (
        <>
          {/* Savings headline */}
          <div
            aria-live="polite"
            className="mt-4 rounded-xl border border-accent-border bg-accent-soft px-4 py-3.5"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-accent-text">
              Estimated savings
            </p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-3xl font-semibold tracking-tight text-foreground font-data">
                {formatUsd(result.totalSavingsCents)}
                <span className="ml-1 font-sans text-sm font-normal text-muted">/ mo</span>
              </p>
              <span className="text-sm font-semibold text-accent-text font-data">
                {result.savingsPct}% saved
              </span>
            </div>
          </div>

          {/* Baseline vs Optimized comparison cards */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-surface-subtle px-3.5 py-3">
              <p className="text-xs font-medium text-muted">Baseline</p>
              <p className="mt-1 text-lg font-semibold text-foreground font-data">
                {formatUsd(result.baselineTotalCents)}
                <span className="font-sans text-xs font-normal text-muted"> / mo</span>
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface-subtle px-3.5 py-3">
              <p className="text-xs font-medium text-muted">Optimized</p>
              <p className="mt-1 text-lg font-semibold text-accent-text font-data">
                {formatUsd(result.optimizedTotalCents)}
                <span className="font-sans text-xs font-normal text-muted"> / mo</span>
              </p>
            </div>
          </div>

          {/* Chart */}
          <div className="mt-5">
            <Suspense fallback={<ChartSkeleton />}>
              <LazyResultsChart result={result} />
            </Suspense>
          </div>

          {/* Per-lever callout breakdown */}
          <div className="mt-5 border-t border-border pt-4">
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
              Savings by lever
            </h3>
            <dl className="mt-2.5 divide-y divide-border text-sm">
              {result.levers.map((lever) => (
                <div
                  key={lever.key}
                  className="flex items-start justify-between gap-3 py-2"
                >
                  <dt className="min-w-0 text-foreground-secondary">
                    <span>{lever.label}</span>
                    {!lever.enabled ? (
                      <span className="ml-1.5 text-xs text-muted">(off)</span>
                    ) : null}
                    {lever.key === 'modelDowngrade' &&
                    lever.enabled &&
                    lever.savingsCents === 0 &&
                    downgradeNote ? (
                      <span className="block text-xs text-muted">{downgradeNote}</span>
                    ) : null}
                  </dt>
                  <dd
                    className={`shrink-0 font-data text-xs sm:text-sm font-medium ${
                      lever.savingsCents > 0 ? 'text-accent-text' : 'text-muted'
                    }`}
                  >
                    {lever.savingsCents > 0
                      ? `Saves ${formatUsd(lever.savingsCents)}`
                      : '$0'}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Top 3 opportunities */}
          {result.topOpportunities.length > 0 ? (
            <div className="mt-5 border-t border-border pt-4">
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
                Top {result.topOpportunities.length}{' '}
                {result.topOpportunities.length === 1 ? 'opportunity' : 'opportunities'}
              </h3>
              <ol className="mt-2.5 space-y-2.5">
                {result.topOpportunities.map((opp, index) => (
                  <li
                    key={opp.id}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">
                        {index + 1}. {opp.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">
                        {opp.detail}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold text-accent-text font-data">
                      {formatUsd(opp.savingsCents)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {/* Honest-take note when savings are small */}
          {result.isSmallSavings ? (
            <div className="mt-5 rounded-xl border border-border bg-surface-subtle p-3.5">
              <p className="text-xs font-semibold text-foreground">Honest take</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {activeLevers.length === 0
                  ? 'No optimization levers are reducing spend right now. Try enabling model downgrade, routing, or caching — or keep your setup as is if quality is already tight.'
                  : 'Estimated savings are relatively small at this volume. Engineering time spent on complex routing may cost more than the token savings.'}
              </p>
            </div>
          ) : null}

          {/* Meterline CTA — STRICTLY shown only when monthly savings > $1,000 */}
          {result.showMeterlineCta ? (
            <div
              data-testid="meterline-cta"
              className="mt-5 rounded-xl border border-accent-border bg-accent-soft p-4"
            >
              <p className="text-sm font-semibold text-foreground">
                Optional: Meterline managed discount
              </p>
              <p className="mt-1 text-xs leading-relaxed text-foreground-secondary">
                Your modeled savings exceed $1,000/month. If you prefer not to manage
                volume commitments yourself, Meterline offers an optional managed-discount
                checkout. It is never required.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setMeterlineOpen(true)}
                className="mt-3 w-full sm:w-auto"
              >
                <span>Review Meterline option</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : null}
        </>
      )}

      {/* Save & share primary action */}
      <div className="mt-5 border-t border-border pt-4">
        <Button
          variant="primary"
          onClick={onSaveShare}
          disabled={!canSave}
          className="w-full"
        >
          <ShareIcon className="h-4 w-4" />
          <span>Save &amp; share report</span>
        </Button>
      </div>

      {/* Email capture after results */}
      <form onSubmit={handleEmailForm} noValidate className="mt-5 border-t border-border pt-4">
        <label htmlFor="report-email-input" className="block text-xs font-medium text-foreground-secondary">
          Email me the report
        </label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <input
            id="report-email-input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              onEmailChange(e.target.value);
              if (emailError) setEmailError(null);
            }}
            placeholder="you@company.com"
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? 'report-email-error' : undefined}
            className={`${inputBaseClasses} flex-1`}
          />
          <Button type="submit" variant="secondary" className="sm:w-auto">
            Email me the report
          </Button>
        </div>
        {emailError ? (
          <p id="report-email-error" role="alert" className="mt-1.5 text-xs text-danger-text">
            {emailError}
          </p>
        ) : (
          <p className="mt-1.5 text-xs text-muted">
            We email you a copy of this report. The address is used only for this send.
          </p>
        )}
      </form>

      <InfoDialog
        open={meterlineOpen}
        onClose={() => setMeterlineOpen(false)}
        title="Optional Meterline checkout (demo)"
        items={METERLINE_INFO_ITEMS}
      />
    </Card>
  );
}
