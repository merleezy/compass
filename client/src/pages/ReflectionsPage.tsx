import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

export default function ReflectionsPage() {
  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-surface-subtle border border-border text-text-muted mb-3">
          Planned for V2
        </span>
        <h1 className="text-2xl sm:text-3xl font-headline font-semibold tracking-tight text-text">
          Reflections
        </h1>
        <p className="text-sm text-text-muted mt-1">
          Structured daily check-ins and weekly reviews in one calm space.
        </p>
      </div>

      <div className="bg-surface border border-border rounded-xl p-8 text-center">
        <span className="w-10 h-10 rounded-xl mx-auto mb-3 flex items-center justify-center bg-primary-soft border border-primary/25 text-primary-light">
          <BookOpen size={18} />
        </span>
        <p className="text-sm font-medium text-text mb-1">Reflections is coming soon</p>
        <p className="text-xs text-text-muted max-w-md mx-auto mb-5">
          Evening reflections and weekly summaries will build on the same focused layout as your
          Dashboard.
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-border bg-surface-subtle text-text hover:border-border-strong transition-colors focus-ring"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
