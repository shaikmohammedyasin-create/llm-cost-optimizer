import { memo, useState } from 'react';
import {
  DEMO_MODELS,
  PROVIDERS,
  QUALITY_OPTIONS,
  TASK_OPTIONS,
  TIER_LABELS,
  getDefaultModelForProvider,
  getModelById,
} from '../../data/mock';
import { formatCompactTokens, formatUsd } from '../../lib/demo-engine';
import type {
  Provider,
  QualityRequirement,
  TaskType,
  TrackedField,
  WorkloadLine,
} from '../../types';
import { Button } from '../ui/Button';
import { FieldWrapper, inputBaseClasses } from '../ui/Field';
import { ChevronDownIcon, CopyIcon, TrashIcon } from '../ui/Icons';

interface WorkloadLineCardProps {
  line: WorkloadLine;
  index: number;
  baselineCents: number;
  canDuplicate: boolean;
  onUpdate: (lineId: string, updated: WorkloadLine) => void;
  onDuplicate: (lineId: string) => void;
  onRemove: (lineId: string) => void;
}

function toNonNegativeInt(raw: string): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed);
}

function markStated(
  line: WorkloadLine,
  fields: TrackedField[],
): WorkloadLine['provenance'] {
  if (!line.provenance) return undefined;
  const next = { ...line.provenance };
  for (const field of fields) {
    if (next[field]) {
      next[field] = 'stated';
    }
  }
  return next;
}

type PctField = 'cacheHitPct' | 'easySharePct' | 'batchSharePct';

export const WorkloadLineCard = memo(function WorkloadLineCard({
  line,
  index,
  baselineCents,
  canDuplicate,
  onUpdate,
  onDuplicate,
  onRemove,
}: WorkloadLineCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [clampedNotice, setClampedNotice] = useState<Partial<Record<PctField, string>>>(
    {},
  );

  const prefix = `wl-${line.id}`;
  const currentModel = getModelById(line.modelId);
  const hasInferredFields = Boolean(
    line.provenance && Object.values(line.provenance).includes('inferred'),
  );

  const patch = (partial: Partial<WorkloadLine>, touched: TrackedField[] = []) => {
    onUpdate(line.id, {
      ...line,
      ...partial,
      provenance: touched.length > 0 ? markStated(line, touched) : line.provenance,
    });
  };

  const handleProviderChange = (nextProvider: Provider) => {
    const fallbackModel = getDefaultModelForProvider(
      nextProvider,
      currentModel?.tier ?? 'balanced',
    );
    patch(
      { provider: nextProvider, modelId: fallbackModel.id },
      ['provider', 'modelId'],
    );
  };

  const handleModelChange = (nextModelId: string) => {
    const matched = getModelById(nextModelId);
    if (!matched) return;
    patch(
      { provider: matched.provider, modelId: matched.id },
      ['provider', 'modelId'],
    );
  };

  const applyRequests = (requestsPerMonth: number) => {
    const safe = Math.max(0, Math.round(requestsPerMonth));
    patch(
      {
        requestsPerMonth: safe,
        inputTokensPerMonth: safe * line.avgInputTokens,
        outputTokensPerMonth: safe * line.avgOutputTokens,
      },
      ['requestsPerMonth', 'inputTokensPerMonth', 'outputTokensPerMonth'],
    );
  };

  const handleAvgInputChange = (raw: string) => {
    const avgInputTokens = toNonNegativeInt(raw);
    patch(
      {
        avgInputTokens,
        inputTokensPerMonth: line.requestsPerMonth * avgInputTokens,
      },
      ['avgInputTokens', 'inputTokensPerMonth'],
    );
  };

  const handleAvgOutputChange = (raw: string) => {
    const avgOutputTokens = toNonNegativeInt(raw);
    patch(
      {
        avgOutputTokens,
        outputTokensPerMonth: line.requestsPerMonth * avgOutputTokens,
      },
      ['avgOutputTokens', 'outputTokensPerMonth'],
    );
  };

  const handleMonthlyInputChange = (raw: string) => {
    const inputTokensPerMonth = toNonNegativeInt(raw);
    const avgInputTokens =
      line.requestsPerMonth > 0
        ? Math.round(inputTokensPerMonth / line.requestsPerMonth)
        : 0;
    patch(
      { inputTokensPerMonth, avgInputTokens },
      ['inputTokensPerMonth', 'avgInputTokens'],
    );
  };

  const handleMonthlyOutputChange = (raw: string) => {
    const outputTokensPerMonth = toNonNegativeInt(raw);
    const avgOutputTokens =
      line.requestsPerMonth > 0
        ? Math.round(outputTokensPerMonth / line.requestsPerMonth)
        : 0;
    patch(
      { outputTokensPerMonth, avgOutputTokens },
      ['outputTokensPerMonth', 'avgOutputTokens'],
    );
  };

  const handlePctChange = (field: PctField, raw: string) => {
    const numeric = Number(raw);
    let next = 0;
    let notice: string | undefined;
    if (!Number.isFinite(numeric)) {
      next = 0;
    } else if (numeric > 100) {
      next = 100;
      notice = 'Clamped to 100% max.';
    } else if (numeric < 0) {
      next = 0;
      notice = 'Clamped to 0% min.';
    } else {
      next = Math.round(numeric);
      notice = undefined;
    }
    setClampedNotice((prev) => ({ ...prev, [field]: notice }));
    patch({ [field]: next }, [field]);
  };

  const displayName = line.label || `Workload ${index + 1}`;

  return (
    <article
      aria-label={`Workload ${index + 1}: ${displayName}`}
      className="rounded-2xl border border-border bg-surface p-5 card-shadow"
    >
      <div
        className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
          collapsed ? '' : 'border-b border-border pb-4'
        }`}
      >
        <div className="flex flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-expanded={!collapsed}
            aria-controls={`${prefix}-body`}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md pr-2 text-left text-sm font-medium text-foreground hover:text-accent-text cursor-pointer transition-colors"
          >
            <ChevronDownIcon
              className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
                collapsed ? '-rotate-90' : ''
              }`}
            />
            <span className="truncate font-semibold">{collapsed ? displayName : `Line ${index + 1}`}</span>
          </button>

          {collapsed ? (
            <span className="text-xs text-muted truncate">
              {line.provider} · <span className="font-data">{currentModel?.name ?? 'demo'}</span> ·{' '}
              <span className="font-data">{formatCompactTokens(line.inputTokensPerMonth)}</span> in
            </span>
          ) : hasInferredFields ? (
            <span className="text-xs font-medium text-warn-text">
              Includes inferred values — review below
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <span className="text-sm font-medium text-foreground font-data mr-1">
            {formatUsd(baselineCents)}
            <span className="font-sans text-xs font-normal text-muted"> / mo</span>
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={!canDuplicate}
              onClick={() => onDuplicate(line.id)}
              aria-label={`Duplicate workload ${displayName}`}
              title={canDuplicate ? 'Duplicate workload line' : 'Maximum of 6 lines reached'}
            >
              <CopyIcon className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Duplicate</span>
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => onRemove(line.id)}
              aria-label={`Remove workload ${displayName}`}
            >
              <TrashIcon className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Remove</span>
            </Button>
          </div>
        </div>
      </div>

      {!collapsed ? (
        <div id={`${prefix}-body`}>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FieldWrapper
              id={`${prefix}-label`}
              label="Workload label"
              className="sm:col-span-2 lg:col-span-1"
            >
              <input
                id={`${prefix}-label`}
                type="text"
                value={line.label}
                onChange={(e) => patch({ label: e.target.value })}
                placeholder="e.g. Support docs Q&A"
                className={inputBaseClasses}
              />
            </FieldWrapper>

            <FieldWrapper
              id={`${prefix}-provider`}
              label="Provider"
              provenance={line.provenance?.provider}
            >
              <select
                id={`${prefix}-provider`}
                value={line.provider}
                onChange={(e) => handleProviderChange(e.target.value as Provider)}
                className={inputBaseClasses}
              >
                {PROVIDERS.map((provider) => (
                  <option key={provider} value={provider}>
                    {provider}
                  </option>
                ))}
              </select>
            </FieldWrapper>

            <FieldWrapper
              id={`${prefix}-model`}
              label="Model (demo tier)"
              provenance={line.provenance?.modelId}
            >
              <select
                id={`${prefix}-model`}
                value={line.modelId}
                onChange={(e) => handleModelChange(e.target.value)}
                className={inputBaseClasses}
              >
                {PROVIDERS.map((provider) => (
                  <optgroup key={provider} label={provider}>
                    {DEMO_MODELS.filter((m) => m.provider === provider).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {TIER_LABELS[m.tier]} ($
                        {(m.inputCentsPer1M / 100).toFixed(2)}/$
                        {(m.outputCentsPer1M / 100).toFixed(2)})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </FieldWrapper>

            <FieldWrapper
              id={`${prefix}-task`}
              label="Task type"
              provenance={line.provenance?.taskType}
            >
              <select
                id={`${prefix}-task`}
                value={line.taskType}
                onChange={(e) =>
                  patch({ taskType: e.target.value as TaskType }, ['taskType'])
                }
                className={inputBaseClasses}
              >
                {TASK_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </FieldWrapper>

            <FieldWrapper
              id={`${prefix}-quality`}
              label="Quality requirement"
              provenance={line.provenance?.qualityRequirement}
              className="sm:col-span-2"
            >
              <select
                id={`${prefix}-quality`}
                value={line.qualityRequirement}
                onChange={(e) =>
                  patch(
                    { qualityRequirement: e.target.value as QualityRequirement },
                    ['qualityRequirement'],
                  )
                }
                className={inputBaseClasses}
              >
                {QUALITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} — {opt.hint}
                  </option>
                ))}
              </select>
            </FieldWrapper>
          </div>

          <fieldset className="mt-5 border-t border-border pt-4">
            <legend className="pr-2 text-xs font-medium uppercase tracking-wide text-muted">
              Monthly volume
            </legend>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FieldWrapper
                id={`${prefix}-requests`}
                label="Requests / month"
                provenance={line.provenance?.requestsPerMonth}
              >
                <input
                  id={`${prefix}-requests`}
                  type="number"
                  min={0}
                  step={1000}
                  value={line.requestsPerMonth}
                  onChange={(e) => applyRequests(toNonNegativeInt(e.target.value))}
                  className={`${inputBaseClasses} font-data`}
                />
                <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => applyRequests(Math.round(line.requestsPerMonth * 0.5))}
                    className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-data text-muted hover:text-foreground cursor-pointer"
                  >
                    ×0.5
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRequests(line.requestsPerMonth * 2)}
                    className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-data text-muted hover:text-foreground cursor-pointer"
                  >
                    ×2
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRequests(100_000)}
                    className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-data text-muted hover:text-foreground cursor-pointer"
                  >
                    100k
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRequests(1_000_000)}
                    className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-data text-muted hover:text-foreground cursor-pointer"
                  >
                    1M
                  </button>
                </div>
              </FieldWrapper>

              <FieldWrapper
                id={`${prefix}-avg-in`}
                label="Avg input tokens"
                provenance={line.provenance?.avgInputTokens}
                hint={`${line.avgInputTokens.toLocaleString('en-US')} / req`}
              >
                <input
                  id={`${prefix}-avg-in`}
                  type="number"
                  min={0}
                  step={100}
                  value={line.avgInputTokens}
                  onChange={(e) => handleAvgInputChange(e.target.value)}
                  className={`${inputBaseClasses} font-data`}
                />
              </FieldWrapper>

              <FieldWrapper
                id={`${prefix}-avg-out`}
                label="Avg output tokens"
                provenance={line.provenance?.avgOutputTokens}
                hint={`${line.avgOutputTokens.toLocaleString('en-US')} / req`}
              >
                <input
                  id={`${prefix}-avg-out`}
                  type="number"
                  min={0}
                  step={50}
                  value={line.avgOutputTokens}
                  onChange={(e) => handleAvgOutputChange(e.target.value)}
                  className={`${inputBaseClasses} font-data`}
                />
              </FieldWrapper>

              <FieldWrapper
                id={`${prefix}-in-total`}
                label="Input tokens / month"
                provenance={line.provenance?.inputTokensPerMonth}
                hint={`${formatCompactTokens(line.inputTokensPerMonth)} tokens / mo`}
              >
                <input
                  id={`${prefix}-in-total`}
                  type="number"
                  min={0}
                  step={100000}
                  value={line.inputTokensPerMonth}
                  onChange={(e) => handleMonthlyInputChange(e.target.value)}
                  className={`${inputBaseClasses} font-data`}
                />
              </FieldWrapper>

              <FieldWrapper
                id={`${prefix}-out-total`}
                label="Output tokens / month"
                provenance={line.provenance?.outputTokensPerMonth}
                hint={`${formatCompactTokens(line.outputTokensPerMonth)} tokens / mo`}
              >
                <input
                  id={`${prefix}-out-total`}
                  type="number"
                  min={0}
                  step={100000}
                  value={line.outputTokensPerMonth}
                  onChange={(e) => handleMonthlyOutputChange(e.target.value)}
                  className={`${inputBaseClasses} font-data`}
                />
              </FieldWrapper>
            </div>
          </fieldset>

          <fieldset className="mt-5 border-t border-border pt-4">
            <legend className="pr-2 text-xs font-medium uppercase tracking-wide text-muted">
              Optimization shares
            </legend>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FieldWrapper
                id={`${prefix}-cache`}
                label="Cache hit %"
                provenance={line.provenance?.cacheHitPct}
                hint={clampedNotice.cacheHitPct}
              >
                <input
                  id={`${prefix}-cache`}
                  type="number"
                  min={0}
                  max={100}
                  value={line.cacheHitPct}
                  onChange={(e) => handlePctChange('cacheHitPct', e.target.value)}
                  className={`${inputBaseClasses} font-data`}
                />
              </FieldWrapper>

              <FieldWrapper
                id={`${prefix}-easy`}
                label="Easy share %"
                provenance={line.provenance?.easySharePct}
                hint={clampedNotice.easySharePct}
              >
                <input
                  id={`${prefix}-easy`}
                  type="number"
                  min={0}
                  max={100}
                  value={line.easySharePct}
                  onChange={(e) => handlePctChange('easySharePct', e.target.value)}
                  className={`${inputBaseClasses} font-data`}
                />
              </FieldWrapper>

              <FieldWrapper
                id={`${prefix}-batch`}
                label="Batch share %"
                provenance={line.provenance?.batchSharePct}
                hint={clampedNotice.batchSharePct}
              >
                <input
                  id={`${prefix}-batch`}
                  type="number"
                  min={0}
                  max={100}
                  value={line.batchSharePct}
                  onChange={(e) => handlePctChange('batchSharePct', e.target.value)}
                  className={`${inputBaseClasses} font-data`}
                />
              </FieldWrapper>
            </div>
          </fieldset>
        </div>
      ) : null}
    </article>
  );
});
