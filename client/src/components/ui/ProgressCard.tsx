interface ProgressCardProps {
  completed: number;
  total: number;
  title: string;
}

export default function ProgressCard({ completed, total, title }: ProgressCardProps) {
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  const remaining = total - completed;
  const isComplete = total > 0 && completed === total;

  const barColor = isComplete ? 'bg-primary-light' : 'bg-primary';
  const labelColor = isComplete ? 'text-primary-light' : 'text-text-secondary';
  const labelText = isComplete ? 'All complete for today' : `${percentage}% complete`;

  // Glow lives on the track div (not the fill) so overflow-hidden doesn't clip it
  const trackGlow = isComplete ? 'shadow-[0_0_14px_1px_rgba(94,234,212,0.35)]' : '';

  return (
    <section
      className="bg-surface border border-border rounded-xl p-5 flex flex-col sm:flex-row
                 sm:items-center gap-5"
    >
      <div className="flex items-baseline justify-between sm:block shrink-0">
        <p className="text-xs font-medium text-text-muted mb-1">{title}</p>
        <div className="flex items-baseline gap-1.5 tabular-nums">
          <span className="text-2xl font-headline font-semibold tracking-tight text-text">
            {completed}
          </span>
          <span className="text-sm text-text-muted">/ {total}</span>
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className={`font-medium ${labelColor}`}>{labelText}</span>
          <span className="text-text-muted tabular-nums">
            {isComplete ? '100%' : `${remaining} remaining`}
          </span>
        </div>
        <div
          className={`h-2 w-full bg-progress-track rounded-full overflow-hidden
                      transition-shadow duration-300 ${trackGlow}`}
        >
          <div
            className={`h-full relative overflow-hidden rounded-full transition-all duration-300
                        ${barColor}`}
            style={{ width: `${percentage}%` }}
          >
            {isComplete ? (
              <div
                className="animate-shimmer absolute inset-0
                           bg-gradient-to-r from-transparent via-white/45 to-transparent"
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
