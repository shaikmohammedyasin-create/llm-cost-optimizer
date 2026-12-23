import { useEffect, useId, useRef } from 'react';
import { Button } from './Button';
import { CloseIcon } from './Icons';

interface InfoDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  items: readonly { title: string; body: string }[];
}

export function InfoDialog({ open, onClose, title, items }: InfoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/50"
    >
      <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
        <h2 id={titleId} className="text-lg font-semibold text-foreground">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title} dialog`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-subtle hover:text-foreground cursor-pointer"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
      <div className="divide-y divide-border px-6 py-2">
        {items.map((item) => (
          <div key={item.title} className="py-4">
            <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{item.body}</p>
          </div>
        ))}
      </div>
      <div className="flex justify-end border-t border-border px-6 py-3.5">
        <Button variant="primary" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
    </dialog>
  );
}
