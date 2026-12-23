import { MAX_WORKLOAD_LINES } from '../../data/mock';
import type { LineCostResult, WorkloadLine } from '../../types';
import { Button } from '../ui/Button';
import { PlusIcon } from '../ui/Icons';
import { WorkloadLineCard } from './WorkloadLineCard';

interface WorkloadEditorProps {
  workloads: WorkloadLine[];
  lineResults: LineCostResult[];
  onAddBlank: () => void;
  onUpdate: (lineId: string, updated: WorkloadLine) => void;
  onDuplicate: (lineId: string) => void;
  onRemove: (lineId: string) => void;
  onClearAll: () => void;
  onRestoreDemo: () => void;
}

export function WorkloadEditor({
  workloads,
  lineResults,
  onAddBlank,
  onUpdate,
  onDuplicate,
  onRemove,
  onClearAll,
  onRestoreDemo,
}: WorkloadEditorProps) {
  const canAddMore = workloads.length < MAX_WORKLOAD_LINES;
  const baselineById = new Map(lineResults.map((r) => [r.lineId, r.baselineCents]));

  return (
    <section id="workloads" aria-labelledby="workloads-heading" className="scroll-mt-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="workloads-heading"
            className="text-xl font-semibold tracking-tight text-foreground"
          >
            Workloads
          </h2>
          <p className="mt-0.5 text-sm text-muted font-data">
            {workloads.length} / {MAX_WORKLOAD_LINES} lines configured
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workloads.length > 0 ? (
            <>
              <Button variant="ghost" size="sm" onClick={onRestoreDemo}>
                Reset sample
              </Button>
              <Button variant="ghost" size="sm" onClick={onClearAll}>
                Clear all
              </Button>
            </>
          ) : null}
          <Button
            variant="secondary"
            onClick={onAddBlank}
            disabled={!canAddMore}
            className="w-full sm:w-auto"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Add workload line</span>
          </Button>
        </div>
      </div>

      {workloads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-8 text-center">
          <p className="text-sm font-medium text-foreground">No workloads configured yet</p>
          <p className="mt-1 text-sm text-muted">
            Describe a workload above, add a blank line, or restore the sample workload.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button variant="primary" size="sm" onClick={onAddBlank}>
              <PlusIcon className="h-4 w-4" />
              <span>Add workload line</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={onRestoreDemo}>
              Restore sample
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {workloads.map((line, idx) => (
            <WorkloadLineCard
              key={line.id}
              line={line}
              index={idx}
              baselineCents={baselineById.get(line.id) ?? 0}
              canDuplicate={canAddMore}
              onUpdate={onUpdate}
              onDuplicate={onDuplicate}
              onRemove={onRemove}
            />
          ))}
        </div>
      )}
    </section>
  );
}
