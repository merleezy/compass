import { useState } from 'react'
import { CirclePlus } from 'lucide-react'
import FormCard from '../../ui/FormCard'
import { getApiError } from '../../../api/client'

interface HabitFormProps {
  onCreate: (name: string, description: string) => void | Promise<void>;
  onClose?: () => void;
}

export default function HabitForm({ onCreate, onClose }: HabitFormProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  // The modal stays open while this is true so the write always has visible
  // feedback; closing first would leave the user staring at an unchanged list.
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit() {
    if (!name.trim() || isSubmitting) return

    setError(null)
    setIsSubmitting(true)
    try {
      await onCreate(name.trim(), description.trim())
      setName('')
      setDescription('')
      onClose?.()
    } catch (err) {
      // Keep the modal open on failure so the typed-in values survive.
      setError(getApiError(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    // e.target is typed as the loose EventTarget, so assert the element type
    // before reading a DOM-element-only property like tagName
    if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <FormCard
      icon={CirclePlus}
      title="New Habit"
      footer="Habit settings can be configured after creation."
    >
      {error && (
        <div className="rounded-lg bg-error-light px-4 py-3 text-sm font-body text-text">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2">
          Habit Name
        </label>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="e.g. Morning Yoga"
          autoFocus
          disabled={isSubmitting}
          className="w-full bg-surface-subtle rounded-lg px-4 py-3 text-base sm:text-sm font-body text-text placeholder:text-text-muted/50 focus:outline-none focus:ring-2 focus:ring-border"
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
          onChange={e => setDescription(e.target.value)}
          placeholder="Define your intention..."
          rows={3}
          disabled={isSubmitting}
          className="w-full bg-surface-subtle rounded-lg px-4 py-3 text-base sm:text-sm font-body text-text placeholder:text-text-muted/50 focus:outline-none focus:ring-2 focus:ring-border resize-none"
        />
      </div>

      <div className="pt-2">
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full bg-primary text-white font-headline font-bold py-3.5 rounded-lg transition-all duration-150 shadow-[0_4px_14px_rgba(0,106,97,0.4)] hover:bg-primary-dark hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(0,106,97,0.5)] active:translate-y-0 disabled:opacity-60 disabled:translate-y-0 disabled:shadow-none flex items-center justify-center gap-2"
        >
          {isSubmitting && (
            <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          )}
          {isSubmitting ? 'Creating...' : 'Create Habit'}
        </button>
      </div>
    </FormCard>
  )
}
