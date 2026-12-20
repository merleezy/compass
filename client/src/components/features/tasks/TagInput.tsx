import { useState, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import { tagColor } from './tagColors';

interface TagInputProps {
  id?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  disabled?: boolean;
}

export default function TagInput({
  id,
  value,
  onChange,
  suggestions = [],
  disabled = false,
}: TagInputProps) {
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const matches = suggestions.filter(
    (s) =>
      !value.some((v) => v.toLowerCase() === s.toLowerCase()) &&
      s.toLowerCase().includes(input.trim().toLowerCase()),
  );

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const addTag = (raw: string) => {
    const tag = raw.trim();
    setInput('');
    setHighlight(-1);
    if (!tag) return;
    if (value.some((v) => v.toLowerCase() === tag.toLowerCase())) return;
    onChange([...value, tag]);
  };

  const removeTag = (tag: string) => onChange(value.filter((v) => v !== tag));

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (open && highlight >= 0 && highlight < matches.length) addTag(matches[highlight]);
      else addTag(input);
    } else if (e.key === ',') {
      e.preventDefault();
      addTag(input);
    } else if (e.key === 'Backspace' && input === '' && value.length > 0) {
      removeTag(value[value.length - 1]);
    } else if (e.key === 'ArrowDown' && matches.length > 0) {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => (h + 1) % matches.length);
    } else if (e.key === 'ArrowUp' && matches.length > 0) {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => (h <= 0 ? matches.length - 1 : h - 1));
    } else if (e.key === 'Escape' && open) {
      e.stopPropagation();
      setOpen(false);
      setHighlight(-1);
    }
  };

  const handleBlur = () => {
    if (input.trim()) addTag(input);
    setOpen(false);
    setHighlight(-1);
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        onClick={() => inputRef.current?.focus()}
        className={`w-full flex flex-wrap items-center gap-1.5 cursor-text bg-surface-subtle border border-border rounded-lg px-2.5 py-2 transition-colors focus-within:border-primary focus-within:shadow-[0_0_0_3px_var(--color-primary-soft)] ${
          disabled ? 'opacity-60 pointer-events-none' : ''
        }`}
      >
        {value.map((tag) => {
          const c = tagColor(tag);
          return (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text}`}
            >
              <span className="truncate max-w-[9rem]">{tag}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeTag(tag);
                }}
                aria-label={`Remove tag ${tag}`}
                className="p-0.5 rounded-full hover:bg-black/20 transition-colors focus-ring"
              >
                <X size={12} />
              </button>
            </span>
          );
        })}
        <input
          id={id}
          ref={inputRef}
          type="text"
          value={input}
          disabled={disabled}
          onChange={(e) => {
            setInput(e.target.value);
            setOpen(true);
            setHighlight(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={value.length === 0 ? 'Add tags...' : ''}
          className="flex-1 min-w-24 bg-transparent outline-none text-xs text-text placeholder:text-text-muted py-0.5"
        />
      </div>

      {open && matches.length > 0 ? (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-44 overflow-y-auto bg-surface border border-border rounded-xl shadow-2xl p-1 animate-fade-in">
          {matches.map((s, i) => (
            <button
              key={s}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                addTag(s);
              }}
              onMouseEnter={() => setHighlight(i)}
              className={`flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                i === highlight
                  ? 'bg-surface-subtle text-text'
                  : 'text-text-secondary hover:bg-surface-subtle hover:text-text'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full bg-current shrink-0 ${tagColor(s).text}`} />
              <span className="truncate">{s}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
