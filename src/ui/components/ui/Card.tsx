import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article';
  ariaLabel?: string;
  ariaLabelledBy?: string;
}

export function Card({
  children,
  className = '',
  as = 'div',
  ariaLabel,
  ariaLabelledBy,
}: CardProps) {
  const Tag = as;
  return (
    <Tag
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={`rounded-2xl border border-border bg-surface card-shadow ${className}`}
    >
      {children}
    </Tag>
  );
}
