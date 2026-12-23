import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { METERLINE_INFO_ITEMS, SOURCES_NOTE_ITEMS } from '../../data/mock';
import { useTheme, type ThemePreference } from '../../hooks/useTheme';
import { InfoDialog } from './InfoDialog';
import { SqueezeMark } from './Icons';

interface LayoutProps {
  children: ReactNode;
  showCalculatorNav?: boolean;
}

const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

export function Layout({ children, showCalculatorNav = true }: LayoutProps) {
  const [activeDialog, setActiveDialog] = useState<'sources' | 'meterline' | null>(null);
  const [theme, setTheme] = useTheme();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-base font-semibold tracking-tight text-foreground whitespace-nowrap shrink-0 rounded-md"
          >
            <SqueezeMark className="h-5 w-5 text-accent-text" />
            <span>Squeeze</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-5 text-sm font-medium text-muted"
          >
            {showCalculatorNav ? (
              <>
                <a
                  href="#workloads"
                  className="hidden sm:inline-block hover:text-foreground transition-colors whitespace-nowrap shrink-0"
                >
                  Workloads
                </a>
                <a
                  href="#levers"
                  className="hidden sm:inline-block hover:text-foreground transition-colors whitespace-nowrap shrink-0"
                >
                  Levers
                </a>
              </>
            ) : (
              <Link
                href="/"
                className="hover:text-foreground transition-colors whitespace-nowrap shrink-0"
              >
                Calculator
              </Link>
            )}
            <button
              type="button"
              onClick={() => setActiveDialog('sources')}
              className="hover:text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sources
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setActiveDialog('sources')}
            aria-label="Demo data notice â€” view details"
            className="inline-flex items-center rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-foreground-secondary hover:border-border-strong whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            Demo data
          </button>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10"
      >
        {children}
      </main>

      <footer className="mt-12 border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm text-muted">
            Squeeze by Meterline-minded builders. Deterministic estimates, not a bill.
          </p>
          <div className="flex flex-wrap items-center gap-5 text-sm font-medium">
            <div
              role="group"
              aria-label="Color theme"
              className="inline-flex items-center rounded-lg border border-border bg-surface-subtle p-0.5"
            >
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(opt.value)}
                    className={`min-h-7 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-surface text-foreground shadow-sm'
                        : 'text-muted hover:text-foreground'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setActiveDialog('sources')}
              className="text-foreground-secondary underline-offset-4 hover:text-foreground hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sources
            </button>
            <button
              type="button"
              onClick={() => setActiveDialog('meterline')}
              className="text-foreground-secondary underline-offset-4 hover:text-foreground hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Meterline
            </button>
          </div>
        </div>
      </footer>

      <InfoDialog
        open={activeDialog === 'sources'}
        onClose={() => setActiveDialog(null)}
        title="Pricing sources & demo notice"
        items={SOURCES_NOTE_ITEMS}
      />
      <InfoDialog
        open={activeDialog === 'meterline'}
        onClose={() => setActiveDialog(null)}
        title="About Meterline"
        items={METERLINE_INFO_ITEMS}
      />
    </div>
  );
}
