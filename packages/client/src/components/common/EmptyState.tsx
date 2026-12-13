import { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Empty states are one quiet sentence and an optional action. The icon prop is kept for callers but not drawn. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 p-5">
      <p className="text-foreground-muted">
        <span className="font-semibold text-ink">{title}.</span> {description}
      </p>
      {action}
    </div>
  );
}
