import { useState } from "react";
import { CirclePlus } from "lucide-react";
import FormCard from "../../ui/FormCard";
import TagInput from "./TagInput";
import { getApiError } from "../../../api/client";

interface TaskFormProps {
  // Returns a promise so the form can show progress and hold the modal open
  // until the write actually lands.
  onCreate: (
    title: string,
    description: string,
    dueDate: string | null,
    tags: string[],
  ) => void | Promise<void>;
  onClose: () => void;
  existingTags?: string[];
}

export default function TaskForm({ onCreate, onClose, existingTags = [] }: TaskFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  // useState([]) alone infers never[] (an array nothing can go into), so the
  // generic spells out what the array will hold
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (!title.trim() || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      // Previously this fired and closed immediately, so a slow request looked
      // like nothing had happened. Awaiting lets the button show progress.
      await onCreate(title.trim(), description.trim(), dueDate || null, tags);
      onClose();
    } catch (err) {
      // Keep the modal open on failure so the typed-in values survive.
      setError(getApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") {
      e.preventDefault();
      handleSubmit();
    }
  }

  const inputClass = `w-full bg-surface-subtle rounded-lg px-4 py-3 text-base sm:text-sm
                      font-body text-text placeholder:text-text-muted/50
                      focus:outline-none focus:ring-2 focus:ring-border`;

  return (
    <FormCard
      icon={CirclePlus}
      title="New Task"
      footer="Add a due date to unlock priority grouping."
    >
      {error && (
        <div className="rounded-lg bg-error-light px-4 py-3 text-sm font-body text-text">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2">
          Task Name
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="e.g. Review pull requests"
          autoFocus
          disabled={isSubmitting}
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2">
          Description
          <span className="normal-case tracking-normal ml-1 font-normal">
            (optional)
          </span>
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add any notes..."
          rows={3}
          disabled={isSubmitting}
          className={`${inputClass} resize-none`}
        />
      </div>

      <div>
        <label className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2">
          Due Date
          <span className="normal-case tracking-normal ml-1 font-normal">
            (optional)
          </span>
        </label>
        {/* scheme-dark tells the browser to render the native date picker in dark mode */}
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          disabled={isSubmitting}
          className={`${inputClass} scheme-dark`}
        />
      </div>

      <div>
        <label className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2">
          Tags
          <span className="normal-case tracking-normal ml-1 font-normal">
            (optional)
          </span>
        </label>
        <TagInput value={tags} onChange={setTags} suggestions={existingTags} />
      </div>

      <div className="pt-2">
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full bg-primary text-white font-headline font-bold py-3.5 rounded-lg
                     flex items-center justify-center gap-2
                     transition-all duration-150 shadow-[0_4px_14px_rgba(0,106,97,0.4)]
                     hover:bg-primary-dark hover:-translate-y-0.5
                     hover:shadow-[0_6px_20px_rgba(0,106,97,0.5)] active:translate-y-0
                     disabled:opacity-60 disabled:translate-y-0 disabled:shadow-none"
        >
          {isSubmitting && (
            <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          )}
          {isSubmitting ? "Creating..." : "Create Task"}
        </button>
      </div>
    </FormCard>
  );
}
