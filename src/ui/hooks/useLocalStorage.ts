import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_CALCULATOR_STATE,
  MAX_WORKLOAD_LINES,
  getDefaultModelForProvider,
  getModelById,
} from '../data/mock';
import type { CalculatorState, SavedReport, WorkloadLine } from '../types';

export const STATE_STORAGE_KEY = 'squeeze:v1';
export const REPORTS_STORAGE_KEY = 'squeeze:reports';

/**
 * Drops malformed lines and repairs stale ids from older UI versions: an unknown
 * model falls back to the provider's default, and a model that belongs to a
 * different provider wins (the model select is grouped by provider).
 */
function normalizeWorkloads(workloads: readonly WorkloadLine[]): WorkloadLine[] {
  return workloads
    .filter((line) => line && typeof line.modelId === 'string' && typeof line.provider === 'string')
    .map((line) => {
      const model = getModelById(line.modelId);
      if (!model) {
        const fallback = getDefaultModelForProvider(line.provider);
        return { ...line, modelId: fallback.id, provider: fallback.provider };
      }
      return line.provider === model.provider ? line : { ...line, provider: model.provider };
    })
    .slice(0, MAX_WORKLOAD_LINES);
}

function isValidState(value: unknown): value is CalculatorState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.intakeText === 'string' &&
    Array.isArray(candidate.workloads) &&
    candidate.workloads.length <= MAX_WORKLOAD_LINES &&
    candidate.levers !== null &&
    typeof candidate.levers === 'object' &&
    typeof candidate.email === 'string'
  );
}

export function loadCalculatorState(): CalculatorState {
  if (typeof window === 'undefined') return DEFAULT_CALCULATOR_STATE;
  try {
    const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return DEFAULT_CALCULATOR_STATE;
    const parsed: unknown = JSON.parse(raw);
    if (isValidState(parsed)) {
      return { ...parsed, workloads: normalizeWorkloads(parsed.workloads) };
    }
    return DEFAULT_CALCULATOR_STATE;
  } catch {
    return DEFAULT_CALCULATOR_STATE;
  }
}

export function saveCalculatorState(state: CalculatorState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts.
  }
}

export function useCalculatorStorage(): [
  CalculatorState,
  React.Dispatch<React.SetStateAction<CalculatorState>>,
] {
  const [state, setState] = useState<CalculatorState>(() => loadCalculatorState());

  useEffect(() => {
    saveCalculatorState(state);
  }, [state]);

  return [state, setState];
}

function readReportsMap(): Record<string, SavedReport> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(REPORTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, SavedReport>;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveReportToStorage(report: SavedReport): void {
  if (typeof window === 'undefined') return;
  try {
    const map = readReportsMap();
    map[report.id] = report;
    window.localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors gracefully.
  }
}

export function loadReportFromStorage(id: string): SavedReport | null {
  if (!id) return null;
  const map = readReportsMap();
  return map[id] ?? null;
}

export function listSavedReports(): SavedReport[] {
  const map = readReportsMap();
  return Object.values(map).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function deleteReportFromStorage(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const map = readReportsMap();
    delete map[id];
    window.localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function applyReportToCalculatorState(report: SavedReport): void {
  saveCalculatorState({
    intakeText: report.intakeText,
    workloads: report.workloads.slice(0, MAX_WORKLOAD_LINES),
    levers: { ...report.levers },
    email: report.capturedEmail ?? '',
  });
}

export function useReportsIndex(): {
  reports: SavedReport[];
  saveReport: (report: SavedReport) => void;
  deleteReport: (id: string) => void;
  getReport: (id: string) => SavedReport | null;
} {
  const [reports, setReports] = useState<SavedReport[]>(() => listSavedReports());

  const saveReport = useCallback((report: SavedReport) => {
    saveReportToStorage(report);
    setReports(listSavedReports());
  }, []);

  const deleteReport = useCallback((id: string) => {
    deleteReportFromStorage(id);
    setReports(listSavedReports());
  }, []);

  const getReport = useCallback((id: string) => loadReportFromStorage(id), []);

  return { reports, saveReport, deleteReport, getReport };
}
