import { memo, type FormEvent } from 'react';
import { INTAKE_EXAMPLES, MAX_INTAKE_LENGTH } from '../../data/mock';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ArrowRightIcon } from '../ui/Icons';

interface IntakeBoxProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
  statusMessage: string | null;
  statusTone?: 'idle' | 'success' | 'error';
  atCapacity: boolean;
}

export const IntakeBox = memo(function IntakeBox({
  value,
  onChange,
  onSubmit,
  statusMessage,
  statusTone = 'idle',
  atCapacity,
}: IntakeBoxProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(value);
  };

  return (
    <Card as="section" ariaLabelledBy="intake-heading" className="p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="intake-heading" className="text-xl font-semibold tracking-tight text-foreground">
          Describe a workload
        </h2>
        <span className="text-xs text-muted font-data">
          {value.length} / {MAX_INTAKE_LENGTH}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Local keyword matching extracts provider, volume, and task type. No LLM is called.
      </p>

      <form onSubmit={handleSubmit} className="mt-4">
        <label htmlFor="intake-textarea" className="sr-only">
          Describe your LLM workload in plain English
        </label>
        <textarea
          id="intake-textarea"
          rows={3}
          maxLength={MAX_INTAKE_LENGTH}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. 3 agents on GPT for 40k requests/month, 50% cache hit"
          className="block w-full resize-y rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted transition-colors duration-150 hover:border-muted focus:border-accent"
        />

        <div className="mt-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
            Examples
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {INTAKE_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => onChange(example)}
                className="min-h-8 rounded-lg border border-border bg-surface-subtle px-2.5 py-1 text-left text-xs text-foreground-secondary transition-colors duration-150 hover:border-border-strong hover:text-foreground cursor-pointer"
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            aria-live="polite"
            className={`min-h-5 text-xs leading-relaxed ${
              statusTone === 'error'
                ? 'text-danger-text'
                : statusTone === 'success'
                  ? 'text-accent-text'
                  : 'text-muted'
            }`}
          >
            {statusMessage ??
              (atCapacity
                ? 'Maximum of 6 workload lines reached. Remove one to add another.'
                : 'Fields inferred from text are visibly labeled so you can adjust them.')}
          </div>
          <Button
            type="submit"
            variant="primary"
            disabled={atCapacity}
            className="w-full sm:w-auto"
          >
            <span>Add from description</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </Card>
  );
});
