import { memo } from 'react';
import { formatUsd } from '../../lib/demo-engine';
import type { LeverBreakdown, LeverConfig } from '../../types';
import { Card } from '../ui/Card';
import { inputBaseClasses } from '../ui/Field';
import { ChevronDownIcon } from '../ui/Icons';
import { Toggle } from '../ui/Toggle';

interface LeversPanelProps {
  levers: LeverConfig;
  leverBreakdowns: LeverBreakdown[];
  downgradeNote: string | null;
  onChange: (next: LeverConfig) => void;
}

export const LeversPanel = memo(function LeversPanel({
  levers,
  leverBreakdowns,
  downgradeNote,
  onChange,
}: LeversPanelProps) {
  const savingByKey = new Map(leverBreakdowns.map((l) => [l.key, l.savingsCents]));
  const downgradeSavings = savingByKey.get('modelDowngrade') ?? 0;

  const fmtSaving = (cents: number) =>
    cents > 0 ? `Saves ${formatUsd(cents)}/mo` : undefined;

  return (
    <Card as="section" ariaLabelledBy="levers-heading" className="p-5 sm:p-6 scroll-mt-6">
      <div id="levers">
        <h2 id="levers-heading" className="text-xl font-semibold tracking-tight text-foreground">
          Optimization levers
        </h2>
        <p className="mt-1 text-sm text-muted">
          Applied deterministically in order. Toggle levers to compare impact.
        </p>
      </div>

      <fieldset className="mt-3 divide-y divide-border">
        <legend className="sr-only">Toggle optimization levers</legend>

        <Toggle
          checked={levers.modelDowngrade}
          onChange={(modelDowngrade) => onChange({ ...levers, modelDowngrade })}
          label="Model downgrade"
          meta={levers.modelDowngrade ? fmtSaving(downgradeSavings) : undefined}
          description={
            levers.modelDowngrade && downgradeSavings === 0 && downgradeNote
              ? downgradeNote
              : 'Steps down eligible workloads to balanced or fast demo tiers based on quality requirement.'
          }
        />

        <Toggle
          checked={levers.smartRouting}
          onChange={(smartRouting) => onChange({ ...levers, smartRouting })}
          label="Smart routing"
          meta={levers.smartRouting ? fmtSaving(savingByKey.get('smartRouting') ?? 0) : undefined}
          description="Routes each line's easy-share traffic to the fast tier at 70% net step savings."
        />

        <Toggle
          checked={levers.promptCaching}
          onChange={(promptCaching) => onChange({ ...levers, promptCaching })}
          label="Prompt caching"
          meta={levers.promptCaching ? fmtSaving(savingByKey.get('promptCaching') ?? 0) : undefined}
          description="Applies a 60% discount to the cache-hit share of input token spend."
        />

        <Toggle
          checked={levers.batchProcessing}
          onChange={(batchProcessing) => onChange({ ...levers, batchProcessing })}
          label="Batch processing"
          meta={levers.batchProcessing ? fmtSaving(savingByKey.get('batchProcessing') ?? 0) : undefined}
          description="Applies a 45% discount to the async batch-eligible share of total spend."
        />

        <div className="pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label
              htmlFor="meterline-discount-input"
              className="text-sm font-medium text-foreground"
            >
              Meterline discount (%)
            </label>
            {levers.meterlineDiscountPct > 0 ? (
              <span className="text-xs font-medium text-accent-text font-data">
                {fmtSaving(savingByKey.get('meterline') ?? 0)}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-muted">
            Optional managed discount (0–100%) applied to remaining monthly spend.
          </p>

          <div className="mt-3 flex items-center gap-4">
            <input
              type="range"
              aria-label="Meterline discount percentage slider"
              min={0}
              max={100}
              step={1}
              value={levers.meterlineDiscountPct}
              onChange={(e) =>
                onChange({
                  ...levers,
                  meterlineDiscountPct: Math.max(
                    0,
                    Math.min(100, Math.round(Number(e.target.value) || 0)),
                  ),
                })
              }
              className="h-2 flex-1 cursor-pointer accent-emerald-600 dark:accent-emerald-400"
            />
            <div className="w-24 shrink-0">
              <input
                id="meterline-discount-input"
                type="number"
                min={0}
                max={100}
                step={1}
                value={levers.meterlineDiscountPct}
                onChange={(e) =>
                  onChange({
                    ...levers,
                    meterlineDiscountPct: Math.max(
                      0,
                      Math.min(100, Math.round(Number(e.target.value) || 0)),
                    ),
                  })
                }
                className={`${inputBaseClasses} text-right font-data`}
              />
            </div>
          </div>
        </div>
      </fieldset>

      <details className="group mt-5 rounded-xl border border-border bg-surface-subtle">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-foreground-secondary hover:text-foreground">
          <span>How this demo math works</span>
          <ChevronDownIcon className="h-4 w-4 text-muted transition-transform duration-150 group-open:rotate-180" />
        </summary>
        <div className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted space-y-1.5">
          <p>
            Every calculation runs locally in integer USD cents using{' '}
            <span className="font-data text-foreground-secondary">cost = (tokens / 1M) × rate</span>.
            Levers compound in fixed order so savings are never double-counted:
          </p>
          <ol className="list-decimal pl-4 space-y-1">
            <li>
              <strong className="font-medium text-foreground-secondary">Model downgrade:</strong>{' '}
              steps frontier lines to balanced (or fast) when quality allows.
            </li>
            <li>
              <strong className="font-medium text-foreground-secondary">Smart routing:</strong>{' '}
              moves the easy share to the fast tier at{' '}
              <span className="font-data text-foreground-secondary">70%</span> net step efficiency.
            </li>
            <li>
              <strong className="font-medium text-foreground-secondary">Prompt caching:</strong>{' '}
              applies a <span className="font-data text-foreground-secondary">60%</span> discount to
              the cache-hit share of input spend only.
            </li>
            <li>
              <strong className="font-medium text-foreground-secondary">Batch processing:</strong>{' '}
              applies a <span className="font-data text-foreground-secondary">45%</span> discount to
              the async batch-eligible share of remaining spend.
            </li>
            <li>
              <strong className="font-medium text-foreground-secondary">Meterline discount:</strong>{' '}
              optional <span className="font-data text-foreground-secondary">0–100%</span> discount
              applied to the remainder. CTA appears strictly above{' '}
              <span className="font-data text-foreground-secondary">$1,000/mo</span> saved.
            </li>
          </ol>
        </div>
      </details>
    </Card>
  );
});
