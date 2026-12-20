import { Menu, Plus } from 'lucide-react';

interface TopBarProps {
  title: string;
  onMenuClick: () => void;
  onQuickAdd: () => void;
}

// Mobile-only compact header. On desktop (lg+), pages start directly with their
// own heading and primary action so no empty 64px chrome eats vertical space.
export default function TopBar({ title, onMenuClick, onQuickAdd }: TopBarProps) {
  return (
    <header
      className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-bg/95 backdrop-blur-sm
                 border-b border-border flex items-center justify-between"
    >
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
        className="inline-flex items-center justify-center w-9 h-9 -ml-1.5 rounded-lg
                   text-text-secondary hover:text-text hover:bg-surface-subtle
                   transition-colors focus-ring"
      >
        <Menu size={20} />
      </button>

      <span className="text-sm font-headline font-semibold text-text truncate">{title}</span>

      <button
        type="button"
        onClick={onQuickAdd}
        aria-label="Quick add"
        className="inline-flex items-center justify-center w-9 h-9 -mr-1.5 rounded-lg
                   bg-primary-soft text-primary-light hover:bg-primary hover:text-white
                   transition-colors focus-ring"
      >
        <Plus size={18} />
      </button>
    </header>
  );
}
