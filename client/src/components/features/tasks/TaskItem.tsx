import { Pencil, Trash2, Check, X } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import ActionMenu from '../../ui/ActionMenu'
import DueDateBadge from './DueDateBadge'
import TagBadge from './TagBadge'
import TagInput from './TagInput'
import type { Task, Urgency } from '../../../types'

// Record<Urgency, string> = an object that MUST have one string entry for
// every member of the Urgency union — add a new urgency and the compiler
// demands a color for it here.
const borderColor: Record<Urgency, string> = {
  none:      'border-border',
  overdue:   'border-error',
  today:     'border-primary',
  upcoming:  'border-amber-400',
  completed: 'border-border',
}

const editInputClass = `w-full bg-surface-subtle border rounded-lg px-3 py-2
                        font-body text-base sm:text-sm outline-none transition-colors`

interface TaskItemProps {
  task: Task;
  urgency: Urgency;
  onToggle: (id: string, isCurrentlyCompleted: boolean) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string, title: string, description: string, dueDate: string | null, tags: string[]) => void;
  existingTags?: string[];
}

export default function TaskItem({ task, urgency, onToggle, onDelete, onEdit, existingTags = [] }: TaskItemProps) {
  const { _id, title, description, dueDate, completed, tags } = task

  const [isEditing, setIsEditing]     = useState(false)
  const [editedTitle, setEditedTitle] = useState(title)
  const [editedDesc, setEditedDesc]   = useState(description ?? '')
  const [editedDate, setEditedDate]   = useState(dueDate ?? '')
  const [editedTags, setEditedTags]   = useState(tags ?? [])

  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isEditing && titleRef.current) titleRef.current.focus()
  }, [isEditing])

  const startEdit = () => {
    setEditedTitle(title)
    setEditedDesc(description ?? '')
    setEditedDate(dueDate ?? '')
    setEditedTags(tags ?? [])
    setIsEditing(true)
  }

  const handleSave = () => {
    if (!editedTitle.trim()) return
    onEdit(_id, editedTitle.trim(), editedDesc.trim(), editedDate || null, editedTags)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setEditedTitle(title)
    setEditedDesc(description ?? '')
    setEditedDate(dueDate ?? '')
    setEditedTags(tags ?? [])
    setIsEditing(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') { e.preventDefault(); handleSave() }
    if (e.key === 'Escape') handleCancel()
  }

  const border = borderColor[urgency]

  /* ── Edit mode — expands card in place ───────────────────── */
  if (isEditing) {
    return (
      <div className={`px-4 py-4 rounded-lg border-l-4 bg-surface-subtle/60 ${border}`}>
        <div className="flex flex-col gap-2">
          <input
            ref={titleRef}
            value={editedTitle}
            onChange={e => setEditedTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Task name"
            className={`${editInputClass} border-primary/40 text-text focus:border-primary`}
          />
          <input
            value={editedDesc}
            onChange={e => setEditedDesc(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Description (optional)"
            className={`${editInputClass} border-border text-text-muted text-base sm:text-xs focus:border-primary/50`}
          />
          <input
            type="date"
            value={editedDate}
            onChange={e => setEditedDate(e.target.value)}
            className={`${editInputClass} border-border text-text-muted text-base sm:text-xs scheme-dark focus:border-primary/50`}
          />
          <TagInput
            compact
            value={editedTags}
            onChange={setEditedTags}
            suggestions={existingTags}
          />
        </div>
        <div className="flex justify-end gap-2 mt-3">
          <button
            onClick={handleSave}
            disabled={!editedTitle.trim()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                       bg-primary text-white text-xs font-body font-semibold
                       hover:bg-primary/80 disabled:opacity-40 disabled:cursor-not-allowed
                       transition-colors"
          >
            <Check size={13} /> Save
          </button>
          <button
            onClick={handleCancel}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                       bg-surface-subtle border border-border text-text-muted
                       text-xs font-body hover:text-text transition-colors"
          >
            <X size={13} /> Cancel
          </button>
        </div>
      </div>
    )
  }

  /* ── Normal card view ─────────────────────────────────────── */
  return (
    <div className={`group flex items-start gap-4 px-4 py-4 rounded-lg border-l-4
                     bg-surface-subtle hover:bg-surface-raised transition-colors ${border}`}>

      {/* Circular checkbox */}
      <div
        onClick={() => onToggle(_id, completed)}
        className={`mt-0.5 w-5 h-5 rounded-full shrink-0 cursor-pointer flex items-center
                    justify-center transition-colors
                    ${completed ? 'bg-primary' : 'bg-sidebar/60 border border-border'}`}
      >
        {completed && (
          <svg viewBox="0 0 12 10" fill="none" className="w-3 h-3">
            <path d="M1 5l3.5 3.5L11 1" stroke="white" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>

      {/* Task content */}
      <div className="flex-1 min-w-0">
        <p className={`font-body font-semibold text-text leading-snug
                       ${completed ? 'line-through opacity-50' : ''}`}>
          {title}
        </p>
        {description && (
          <p className={`text-xs text-text-muted font-body mt-0.5
                         ${completed ? 'opacity-50' : ''}`}>
            {description}
          </p>
        )}
        <div className={`mt-2 flex flex-wrap items-center gap-1.5 ${completed ? 'opacity-50' : ''}`}>
          {/* Skip the undated em dash when tags can fill the row instead */}
          {(dueDate || !tags?.length) && <DueDateBadge dueDate={dueDate} />}
          {(tags ?? []).map(tag => <TagBadge key={tag} tag={tag} />)}
        </div>
      </div>

      {/* Three-dot menu */}
      <div className="shrink-0">
        <ActionMenu
          label="Task options"
          items={[
            { label: 'Edit', icon: Pencil, onClick: startEdit },
            { label: 'Delete', icon: Trash2, onClick: () => onDelete(_id), variant: 'danger' },
          ]}
        />
      </div>

    </div>
  )
}
