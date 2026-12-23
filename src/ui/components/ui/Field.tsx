import type { ReactNode } from 'react';
import type { FieldProvenance } from '../../types';

interface FieldWrapperProps {
  id: string;
  label: string;
  provenance?: FieldProvenance;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

export function ProvenanceLabel({ provenance }: { provenance: FieldProvenance }) {
  if (provenance === 'stated') {
    return (
      <span
        className="text-xs font-medium text-accent-text whitespace-nowrap shrink-0"
        title="Explicitly stated in your intake note"
      >
        Stated
      </span>
    );
  }
  return (
    <span
      className="text-xs font-medium text-warn-text whitespace-nowrap shrink-0"
      title="Estimated from your intake note — edit to refine"
    >
      Inferred
    </span>
  );
}

export function FieldWrapper({
  id,
  label,
  provenance,
  hint,
  error,
  children,
  className = '',
}: FieldWrapperProps) {
  return (
    <div className={`min-w-0 ${className}`}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-foreground-secondary">
          {label}
        </label>
        {provenance ? <ProvenanceLabel provenance={provenance} /> : null}
      </div>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-danger-text" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const inputBaseClasses =
  'block w-full min-h-10 rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted transition-colors duration-150 hover:border-muted focus:border-accent';
