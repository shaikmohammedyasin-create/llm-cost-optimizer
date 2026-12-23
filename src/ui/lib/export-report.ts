import type { SavedReport } from '../types';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Serializes a SavedReport into a spreadsheet-ready CSV string.
 */
export function buildReportCsv(report: SavedReport): string {
  const headers = [
    'Report ID',
    'Workload',
    'Provider',
    'Model (demo)',
    'Task Type',
    'Quality Requirement',
    'Requests / Month',
    'Input Tokens / Month',
    'Output Tokens / Month',
    'Cache Hit %',
    'Easy Share %',
    'Batch Share %',
    'Baseline USD',
    'Optimized USD',
    'Savings USD',
    'Downgrade Savings USD',
    'Routing Savings USD',
    'Caching Savings USD',
    'Batch Savings USD',
    'Meterline Savings USD',
  ];

  const rows = report.result.lineResults.map((line, idx) => {
    const source = report.workloads[idx];
    return [
      report.id,
      line.label,
      line.provider,
      line.modelName,
      source?.taskType ?? '',
      source?.qualityRequirement ?? '',
      source?.requestsPerMonth ?? 0,
      line.inputTokensPerMonth,
      line.outputTokensPerMonth,
      source?.cacheHitPct ?? 0,
      source?.easySharePct ?? 0,
      source?.batchSharePct ?? 0,
      (line.baselineCents / 100).toFixed(2),
      (line.optimizedCents / 100).toFixed(2),
      (line.savingsCents / 100).toFixed(2),
      (line.downgradeSavingsCents / 100).toFixed(2),
      (line.routingSavingsCents / 100).toFixed(2),
      (line.cachingSavingsCents / 100).toFixed(2),
      (line.batchSavingsCents / 100).toFixed(2),
      (line.meterlineSavingsCents / 100).toFixed(2),
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const totalRow = [
    report.id,
    'TOTAL',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    (report.result.baselineTotalCents / 100).toFixed(2),
    (report.result.optimizedTotalCents / 100).toFixed(2),
    (report.result.totalSavingsCents / 100).toFixed(2),
    '',
    '',
    '',
    '',
    '',
  ]
    .map(escapeCsvCell)
    .join(',');

  return [headers.map(escapeCsvCell).join(','), ...rows, totalRow].join('\n');
}

export function buildReportJson(report: SavedReport): string {
  return JSON.stringify(report, null, 2);
}

export function triggerTextDownload(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
