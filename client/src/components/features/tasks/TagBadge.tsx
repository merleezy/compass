import { tagColor } from './tagColors';

export default function TagBadge({ tag }: { tag: string }) {
  const c = tagColor(tag);

  return (
    <span
      title={tag}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
      <span className="truncate max-w-[9rem]">{tag}</span>
    </span>
  );
}
