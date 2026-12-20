import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface FormCardProps {
  icon?: LucideIcon;
  title: string;
  footer?: string;
  children: ReactNode;
  // Escape hatch for the caller's layout concerns only (grid placement,
  // margins) - never for restyling the card's own surface.
  className?: string;
}

export default function FormCard({
  icon: Icon,
  title,
  footer,
  children,
  className = '',
}: FormCardProps) {
  return (
    <section className={`bg-surface border border-border rounded-xl p-6 ${className}`}>
      <div className="flex items-center gap-2 mb-5">
        {Icon ? <Icon size={17} className="text-primary-light shrink-0" /> : null}
        <h2 className="text-sm font-headline font-semibold text-text">{title}</h2>
      </div>

      <div className="space-y-4">{children}</div>

      {footer ? <p className="text-xs text-center text-text-muted mt-4">{footer}</p> : null}
    </section>
  );
}
