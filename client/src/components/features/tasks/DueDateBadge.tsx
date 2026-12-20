import { Calendar } from 'lucide-react';
import { daysOverdue, formatShortDue, getDueStatus } from '../../../utils/dateUtils';

interface DueDateBadgeProps {
  dueDate: string | null | undefined;
  completed?: boolean;
}

export default function DueDateBadge({ dueDate, completed = false }: DueDateBadgeProps) {
  if (!dueDate) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs text-text-muted bg-surface-subtle border border-border">
        No date
      </span>
    );
  }

  const status = completed ? 'none' : getDueStatus(dueDate);

  if (status === 'overdue') {
    const days = daysOverdue(dueDate);
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-error-light border border-error/30 text-error tabular-nums">
        <Calendar size={12} className="shrink-0" />
        {days === 1 ? '1 day overdue' : `${days} days overdue`}
      </span>
    );
  }

  if (status === 'today') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-primary-soft border border-primary/30 text-primary-light tabular-nums">
        <Calendar size={12} className="shrink-0" />
        Today
      </span>
    );
  }

  if (status === 'upcoming') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-soft border border-amber/25 text-amber tabular-nums">
        <Calendar size={12} className="shrink-0" />
        {formatShortDue(dueDate)}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-surface-subtle border border-border text-text-secondary tabular-nums">
      <Calendar size={12} className="shrink-0" />
      {formatShortDue(dueDate)}
    </span>
  );
}
