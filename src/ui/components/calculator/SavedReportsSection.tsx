import { memo } from 'react';
import { formatUsd } from '../../lib/demo-engine';
import type { SavedReport } from '../../types';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { TrashIcon } from '../ui/Icons';

interface SavedReportsSectionProps {
  reports: SavedReport[];
  onDelete: (id: string) => void;
  onOpen: (id: string) => void;
}

function formatSavedTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const SavedReportsSection = memo(function SavedReportsSection({
  reports,
  onDelete,
  onOpen,
}: SavedReportsSectionProps) {
  if (reports.length === 0) return null;

  return (
    <Card as="section" ariaLabelledBy="saved-reports-heading" className="p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="saved-reports-heading"
          className="text-xl font-semibold tracking-tight text-foreground"
        >
          Saved reports
        </h2>
        <span className="text-xs text-muted font-data">
          {reports.length} stored locally
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Reopen or remove snapshots saved in this browser.
      </p>

      <ul className="mt-4 divide-y divide-border">
        {reports.map((report) => (
          <li
            key={report.id}
            className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
                <span className="font-data font-semibold text-foreground">
                  {report.id}
                </span>
                <span className="text-xs text-muted">
                  {formatSavedTime(report.createdAt)} · {report.workloads.length}{' '}
                  {report.workloads.length === 1 ? 'line' : 'lines'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted font-data">
                {formatUsd(report.result.baselineTotalCents)} →{' '}
                <span className="text-accent-text font-medium">
                  {formatUsd(report.result.optimizedTotalCents)}
                </span>{' '}
                ({report.result.savingsPct}% saved)
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onOpen(report.id)}
                className="whitespace-nowrap shrink-0"
              >
                Open
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => onDelete(report.id)}
                aria-label={`Delete saved report ${report.id}`}
              >
                <TrashIcon className="h-3.5 w-3.5" />
                <span className="sr-only">Delete</span>
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
});
