import { memo, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatUsd } from '../../lib/demo-engine';
import type { CalculationResult } from '../../types';

interface ResultsChartProps {
  result: CalculationResult;
}

interface ChartPoint {
  name: string;
  baseline: number;
  optimized: number;
  baselineCents: number;
  optimizedCents: number;
}

function readEffectiveDark(): boolean {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark') return true;
    if (attr === 'light') return false;
    if (document.documentElement.classList.contains('dark')) return true;
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

function usePrefersDark(): boolean {
  const [dark, setDark] = useState<boolean>(() => readEffectiveDark());

  useEffect(() => {
    const sync = () => setDark(readEffectiveDark());
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    mq?.addEventListener('change', sync);

    return () => {
      observer.disconnect();
      mq?.removeEventListener('change', sync);
    };
  }, []);

  return dark;
}

function truncateLabel(label: string, max = 14): string {
  if (label.length <= max) return label;
  return `${label.slice(0, max - 1)}…`;
}

export const ResultsChart = memo(function ResultsChart({ result }: ResultsChartProps) {
  const isDark = usePrefersDark();
  const [showTable, setShowTable] = useState(false);

  const data = useMemo<ChartPoint[]>(() => {
    if (result.lineResults.length <= 1) {
      return [
        {
          name: 'Monthly total',
          baseline: Math.round(result.baselineTotalCents) / 100,
          optimized: Math.round(result.optimizedTotalCents) / 100,
          baselineCents: result.baselineTotalCents,
          optimizedCents: result.optimizedTotalCents,
        },
      ];
    }
    return result.lineResults.map((line) => ({
      name: truncateLabel(line.label, 14),
      baseline: Math.round(line.baselineCents) / 100,
      optimized: Math.round(line.optimizedCents) / 100,
      baselineCents: line.baselineCents,
      optimizedCents: line.optimizedCents,
    }));
  }, [result.baselineTotalCents, result.lineResults, result.optimizedTotalCents]);

  const colors = useMemo(
    () => ({
      baseline: '#71717a',
      optimized: isDark ? '#34d399' : '#059669',
      grid: isDark ? '#27272a' : '#e4e4e7',
      tick: isDark ? '#a1a1aa' : '#52525b',
      tooltipBg: isDark ? '#18181b' : '#ffffff',
      tooltipBorder: isDark ? '#3f3f46' : '#e4e4e7',
      tooltipText: isDark ? '#ededed' : '#18181b',
    }),
    [isDark],
  );

  const formatYAxis = (value: number) => {
    if (value >= 1000) {
      const k = value / 1000;
      return `$${Number.isInteger(k) ? k : k.toFixed(1)}k`;
    }
    return `$${Math.round(value)}`;
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: colors.baseline }}
              aria-hidden="true"
            />
            Baseline
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: colors.optimized }}
              aria-hidden="true"
            />
            Optimized
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          aria-expanded={showTable}
          className="text-xs font-medium text-foreground-secondary underline-offset-4 hover:text-foreground hover:underline cursor-pointer whitespace-nowrap shrink-0"
        >
          {showTable ? 'Show chart' : 'View data table'}
        </button>
      </div>

      {showTable ? (
        <div className="h-[220px] overflow-auto rounded-lg border border-border">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">
              Monthly baseline vs optimized cost comparison table
            </caption>
            <thead className="sticky top-0 border-b border-border bg-surface-subtle text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Workload
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Baseline
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Optimized
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
              {data.map((row) => (
                <tr key={row.name}>
                  <td className="px-3 py-2 text-foreground">{row.name}</td>
                  <td className="px-3 py-2 text-right text-muted">
                    {formatUsd(row.baselineCents)}
                  </td>
                  <td className="px-3 py-2 text-right font-medium text-accent-text">
                    {formatUsd(row.optimizedCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className="h-[220px] w-full"
          role="img"
          aria-label={`Bar chart comparing baseline monthly cost of ${formatUsd(result.baselineTotalCents)} against optimized monthly cost of ${formatUsd(result.optimizedTotalCents)}, saving ${result.savingsPct} percent.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
              barGap={6}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={colors.grid}
              />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: colors.tick, fontSize: 12, fontFamily: 'DM Sans, sans-serif' }}
                interval={0}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={52}
                tick={{ fill: colors.tick, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                tickFormatter={formatYAxis}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(24,24,27,0.04)' }}
                contentStyle={{
                  backgroundColor: colors.tooltipBg,
                  borderColor: colors.tooltipBorder,
                  borderRadius: '0.5rem',
                  color: colors.tooltipText,
                  fontSize: '12px',
                }}
                formatter={(value: unknown, name: unknown) => {
                  const num = typeof value === 'number' ? value : Number(value) || 0;
                  return [
                    formatUsd(Math.round(num * 100)),
                    name === 'baseline' ? 'Baseline' : 'Optimized',
                  ];
                }}
              />
              <Bar
                dataKey="baseline"
                name="baseline"
                fill={colors.baseline}
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
                isAnimationActive={false}
              />
              <Bar
                dataKey="optimized"
                name="optimized"
                fill={colors.optimized}
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="sr-only">
        Baseline monthly cost is {formatUsd(result.baselineTotalCents)}. Optimized
        monthly cost is {formatUsd(result.optimizedTotalCents)}, saving{' '}
        {formatUsd(result.totalSavingsCents)} ({result.savingsPct}%).
      </p>
    </div>
  );
});
