interface ProgressBarProps {
  value: number;
  max?: number;
  className?: string;
  showLabel?: boolean;
}

export function ProgressBar({ value, max = 100, className = '', showLabel = true }: ProgressBarProps) {
  const percentage = Math.min(Math.round((value / max) * 100), 100);

  return (
    <div className={`relative ${className}`}>
      <div className="h-[14px] overflow-hidden rounded-full bg-soft">
        <div
          className="h-full rounded-full bg-ink"
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <span className="absolute right-0 -top-6 text-meta font-semibold text-foreground-muted">
          {percentage}%
        </span>
      )}
    </div>
  );
}
