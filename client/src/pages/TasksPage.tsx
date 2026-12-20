import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Search, X } from 'lucide-react';
import api, { getApiError } from '../api/client';
import TaskList from '../components/features/tasks/TaskList';
import TaskFilter from '../components/features/tasks/TaskFilter';
import TaskDrawer from '../components/features/tasks/TaskDrawer';
import { tagColor } from '../components/features/tasks/tagColors';
import { useToast } from '../context/ToastContext';
import { useShell } from '../components/layout/shellContext';
import { getDueStatus, getTodayIso, isoOffset } from '../utils/dateUtils';
import type { Task, TaskFilters, DueStatus } from '../types';

const DUE_LABELS: Record<DueStatus, string> = {
  overdue: 'Overdue',
  today: 'Due today',
  upcoming: 'Upcoming',
  none: 'No due date',
};

type QuickDuePreset = 'today' | 'tomorrow' | 'none';

export default function TasksPage() {
  const { showToast } = useToast();
  const { openCreateModal, onTaskCreated, setExistingTags } = useShell();
  const location = useLocation();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCompleted, setShowCompleted] = useState(false);
  const [pendingComplete, setPendingComplete] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<TaskFilters>({ tags: [], dueStatus: [] });
  const [search, setSearch] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDue, setQuickDue] = useState<QuickDuePreset>('today');
  const [isQuickAdding, setIsQuickAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const timeoutsRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const quickInputRef = useRef<HTMLInputElement>(null);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get<Task[]>('/tasks');
      setTasks(data);
    } catch (err) {
      showToast(getApiError(err));
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    const timers = timeoutsRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  // Support global `Q` shortcut navigating here from another page
  useEffect(() => {
    const navState = location.state as { focusQuickAdd?: boolean } | null;
    if (navState?.focusQuickAdd) {
      quickInputRef.current?.focus();
    }
  }, [location.state]);

  // Patch tasks created from global shortcuts (T / Cmd+K / mobile +) directly
  // into state without triggering a loading spinner.
  useEffect(() => {
    return onTaskCreated((task) => {
      setTasks((prev) => (prev.some((t) => t._id === task._id) ? prev : [task, ...prev]));
    });
  }, [onTaskCreated]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed || isQuickAdding) return;

    const dueDate =
      quickDue === 'today' ? getTodayIso() : quickDue === 'tomorrow' ? isoOffset(1) : null;

    setIsQuickAdding(true);
    try {
      const { data } = await api.post<Task>('/tasks', {
        title: trimmed,
        description: '',
        dueDate,
        tags: [],
      });
      setTasks((prev) => [data, ...prev]);
      setQuickTitle('');
      showToast(`Added task "${data.title}"`, 'success');
    } catch (err) {
      showToast(getApiError(err));
    } finally {
      setIsQuickAdding(false);
    }
  };

  const handleToggle = async (_id: string, isCurrentlyCompleted: boolean) => {
    if (!isCurrentlyCompleted) {
      setTasks((prev) => prev.map((t) => (t._id === _id ? { ...t, completed: true } : t)));
      setPendingComplete((prev) => new Set([...prev, _id]));

      timeoutsRef.current[_id] = setTimeout(() => {
        setPendingComplete((prev) => {
          const next = new Set(prev);
          next.delete(_id);
          return next;
        });
        delete timeoutsRef.current[_id];
      }, 2500);
    } else {
      clearTimeout(timeoutsRef.current[_id]);
      delete timeoutsRef.current[_id];
      setPendingComplete((prev) => {
        const next = new Set(prev);
        next.delete(_id);
        return next;
      });
      setTasks((prev) => prev.map((t) => (t._id === _id ? { ...t, completed: false } : t)));
    }

    try {
      const endpoint = isCurrentlyCompleted ? 'uncomplete' : 'complete';
      const { data } = await api.patch<Task>(`/tasks/${_id}/${endpoint}`);
      setTasks((prev) =>
        prev.map((t) => (t._id === _id ? { ...t, completed: data.completed } : t)),
      );
    } catch (err) {
      showToast(getApiError(err));
      if (!isCurrentlyCompleted) {
        clearTimeout(timeoutsRef.current[_id]);
        delete timeoutsRef.current[_id];
        setPendingComplete((prev) => {
          const next = new Set(prev);
          next.delete(_id);
          return next;
        });
        setTasks((prev) => prev.map((t) => (t._id === _id ? { ...t, completed: false } : t)));
      } else {
        setTasks((prev) => prev.map((t) => (t._id === _id ? { ...t, completed: true } : t)));
      }
    }
  };

  const handleDelete = async (_id: string) => {
    try {
      await api.delete(`/tasks/${_id}`);
      clearTimeout(timeoutsRef.current[_id]);
      delete timeoutsRef.current[_id];
      setPendingComplete((prev) => {
        const next = new Set(prev);
        next.delete(_id);
        return next;
      });
      setTasks((prev) => prev.filter((t) => t._id !== _id));
      if (selectedId === _id) setSelectedId(null);
      showToast('Task deleted', 'success');
    } catch (err) {
      showToast(getApiError(err));
    }
  };

  const handleEdit = async (
    _id: string,
    title: string,
    description: string,
    dueDate: string | null,
    tags: string[] = [],
  ) => {
    try {
      const { data } = await api.patch<Task>(`/tasks/${_id}`, {
        title,
        description,
        dueDate,
        tags,
      });
      setTasks((prev) => prev.map((t) => (t._id === _id ? data : t)));
      showToast('Task updated', 'success');
    } catch (err) {
      showToast(getApiError(err));
      throw err;
    }
  };

  const allTags = useMemo(() => {
    const seen = new Map<string, string>();
    for (const tag of tasks.flatMap((t) => t.tags ?? [])) {
      const key = tag.toLowerCase();
      if (!seen.has(key)) seen.set(key, tag);
    }
    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  }, [tasks]);

  useEffect(() => {
    setExistingTags(allTags);
  }, [allTags, setExistingTags]);

  const trimmedQuery = search.trim().toLowerCase();
  const hasActiveFilters =
    filters.tags.length > 0 || filters.dueStatus.length > 0 || trimmedQuery.length > 0;

  const visibleTasks = useMemo(() => {
    if (!hasActiveFilters) return tasks;
    return tasks.filter((task) => {
      const queryMatch =
        !trimmedQuery ||
        task.title.toLowerCase().includes(trimmedQuery) ||
        (task.description ?? '').toLowerCase().includes(trimmedQuery) ||
        (task.tags ?? []).some((t) => t.toLowerCase().includes(trimmedQuery));
      const tagMatch =
        filters.tags.length === 0 ||
        (task.tags ?? []).some((t) => filters.tags.includes(t.toLowerCase()));
      const statusMatch =
        filters.dueStatus.length === 0 || filters.dueStatus.includes(getDueStatus(task.dueDate));
      return queryMatch && tagMatch && statusMatch;
    });
  }, [filters, hasActiveFilters, tasks, trimmedQuery]);

  const clearAllFilters = () => {
    setFilters({ tags: [], dueStatus: [] });
    setSearch('');
  };

  const selectedTask = tasks.find((t) => t._id === selectedId) ?? null;
  const hasFilterChips = filters.dueStatus.length > 0 || filters.tags.length > 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-headline font-semibold tracking-tight text-text">
            Tasks
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Organize what&apos;s next and focus on what matters.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal('task')}
          title="New task (T)"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-headline font-semibold bg-primary text-white hover:bg-primary-hover transition-colors focus-ring"
        >
          <Plus size={14} />
          <span>New task</span>
          <kbd className="hidden sm:inline-block ml-0.5 px-1 rounded bg-white/15 border border-white/25 text-xs font-mono text-white">
            T
          </kbd>
        </button>
      </div>

      {/* Inline quick-add bar with quick due-date presets */}
      <form
        onSubmit={handleQuickAdd}
        className="bg-surface border border-border rounded-xl p-2 flex flex-col sm:flex-row sm:items-center gap-2 focus-within:border-primary/60 transition-colors"
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Plus size={15} className="ml-2 text-text-muted shrink-0" />
          <input
            ref={quickInputRef}
            id="task-quick-input"
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Add a task and press Enter..."
            aria-label="Quick add task"
            disabled={isQuickAdding}
            className="flex-1 min-w-0 bg-transparent py-1.5 text-sm text-text placeholder:text-text-muted focus:outline-none disabled:opacity-60"
          />
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-1.5 pl-2 sm:pl-0">
          <div className="inline-flex items-center gap-1" role="group" aria-label="Quick due date">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'tomorrow', label: 'Tomorrow' },
                { id: 'none', label: 'No date' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setQuickDue(preset.id)}
                className={`px-2 py-1 rounded-md text-xs font-medium border transition-colors focus-ring ${
                  quickDue === preset.id
                    ? 'bg-primary-soft text-primary-light border-primary/30'
                    : 'text-text-muted hover:text-text border-transparent hover:bg-surface-subtle'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={isQuickAdding || !quickTitle.trim()}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-surface-subtle border border-border text-text hover:border-border-strong transition-colors focus-ring disabled:opacity-50 disabled:pointer-events-none"
          >
            {isQuickAdding ? 'Adding...' : 'Add'}
          </button>
        </div>
      </form>

      {/* Search + filter bar and active filter chips */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
            />
            <input
              id="task-search-input"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks or tags..."
              aria-label="Search tasks"
              className="w-full bg-surface border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-text placeholder:text-text-muted input-ring transition-colors"
            />
          </div>
          <TaskFilter
            allTags={allTags}
            filters={filters}
            onChange={setFilters}
            onClear={() => setFilters({ tags: [], dueStatus: [] })}
          />
        </div>

        {hasFilterChips ? (
          <div className="flex flex-wrap items-center gap-2">
            {filters.dueStatus.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    dueStatus: prev.dueStatus.filter((s) => s !== status),
                  }))
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-soft text-primary-light border border-primary/30 hover:bg-primary/25 transition-colors focus-ring"
              >
                Due: {DUE_LABELS[status]}
                <X size={12} />
              </button>
            ))}
            {filters.tags.map((tag) => {
              const c = tagColor(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      tags: prev.tags.filter((t) => t !== tag),
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${c.bg} ${c.text} hover:opacity-85 transition-opacity focus-ring`}
                >
                  #{tag}
                  <X size={12} />
                </button>
              );
            })}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-medium text-text-muted hover:text-text underline underline-offset-2 rounded focus-ring"
            >
              Clear all
            </button>
          </div>
        ) : null}
      </div>

      {isLoading ? (
        <div className="bg-surface border border-border rounded-xl divide-y divide-border overflow-hidden">
          {[0, 1, 2].map((i) => (
            <div key={i} className="px-4 py-4 flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-surface-subtle animate-pulse mt-0.5" />
              <div className="space-y-2 flex-1 max-w-md">
                <div className="h-3.5 rounded bg-surface-subtle animate-pulse w-3/4" />
                <div className="h-3 rounded bg-surface-subtle/70 animate-pulse w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <TaskList
          tasks={visibleTasks}
          pendingComplete={pendingComplete}
          selectedId={selectedId}
          onToggle={handleToggle}
          onOpen={(task) => setSelectedId(task._id)}
          onDelete={handleDelete}
          showCompleted={showCompleted}
          onToggleCompleted={() => setShowCompleted((s) => !s)}
          onClearFilters={clearAllFilters}
          hasActiveFilters={hasActiveFilters}
        />
      )}

      {selectedTask ? (
        <TaskDrawer
          key={selectedTask._id}
          task={selectedTask}
          existingTags={allTags}
          onClose={() => setSelectedId(null)}
          onSave={handleEdit}
          onDelete={handleDelete}
          onToggle={handleToggle}
        />
      ) : null}
    </div>
  );
}
