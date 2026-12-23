import { useId } from 'react';

interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  meta?: string;
  disabled?: boolean;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  meta,
  disabled = false,
}: ToggleProps) {
  const labelId = useId();
  const descId = useId();

  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span
            id={labelId}
            className="text-sm font-medium text-foreground cursor-pointer"
            onClick={() => {
              if (!disabled) onChange(!checked);
            }}
          >
            {label}
          </span>
          {meta ? (
            <span className="text-xs font-medium text-accent-text font-data">
              {meta}
            </span>
          ) : null}
        </div>
        {description ? (
          <p id={descId} className="mt-0.5 text-xs leading-relaxed text-muted">
            {description}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descId : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          checked
            ? 'border-transparent bg-accent-solid'
            : 'border-border-strong bg-surface-subtle'
        }`}
      >
        <span className="sr-only">{checked ? 'Enabled' : 'Disabled'}</span>
        <span
          aria-hidden="true"
          className={`inline-block h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-6' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}
