import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import api, { getApiError } from '../api/client';
import TaskList from '../components/features/tasks/TaskList';
import TaskForm from '../components/features/tasks/TaskForm';
import Modal from '../components/ui/Modal';
import { useToast } from '../context/ToastContext';
import type { Task, TaskFilters, DueStatus } from '../types';

// Mirrors the urgency logic in TaskList/DueDateBadge (en-CA gives YYYY-MM-DD)
function getDueStatus(dueDate: string | null): DueStatus {
  if (!dueDate) return 'none';
  const today = new Intl.DateTimeFormat('en-CA').format(new Date());
  if (dueDate < today) return 'overdue';
  if (dueDate === today) return 'today';
  return 'upcoming';
}

export default function TasksPage() {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [pendingComplete, setPendingComplete] = useState<Set<string>>(new Set());
  // tags holds lowercase tag names; dueStatus holds 'overdue' | 'today' | 'upcoming' | 'none'
  const [filters, setFilters] = useState<TaskFilters>({ tags: [], dueStatus: [] });
  // Timeout IDs stored in a ref — updating them shouldn't trigger re-renders.
  // ReturnType<typeof setTimeout> stays correct in both browser (number) and
  // Node (Timeout object) typings.
  const timeoutsRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get<Task[]>('/tasks');
      setTasks(data);
    } catch (err) {
      console.error('Failed to fetch tasks', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Deliberately un-caught: a create error propagates to TaskForm, which keeps
  // the modal open and renders it inline next to the fields. Toasts are for
  // failures with no form to return to (toggle, delete, inline edit).
  const handleCreate = async (
    title: string,
    description: string,
    dueDate: string | null,
    tags: string[] = [],
  ) => {
    const { data } = await api.post<Task>('/tasks', { title, description, dueDate, tags });
    // Insert the returned task straight into state. Refetching instead would
    // flip isLoading back on and replace the whole list with the page spinner,
    // which is the flash that made creation feel broken.
    setTasks((prev) => [...prev, data]);
  };

  const handleToggle = async (_id: string, isCurrentlyCompleted: boolean) => {
    // 1. Optimistic Update & Timer Setup
    if (!isCurrentlyCompleted) {
      // Checking off: Mark completed visually, add to pending so it doesn't move immediately
      setTasks((prev) => prev.map((t) => (t._id === _id ? { ...t, completed: true } : t)));
      setPendingComplete((prev) => new Set([...prev, _id]));

      // Start the 2.5s transition window
      timeoutsRef.current[_id] = setTimeout(() => {
        setPendingComplete((prev) => {
          const next = new Set(prev);
          next.delete(_id);
          return next;
        });
        delete timeoutsRef.current[_id];
      }, 2500);
    } else {
      // Unchecking: Reset immediately, cancel active timer
      clearTimeout(timeoutsRef.current[_id]);
      delete timeoutsRef.current[_id];
      setPendingComplete((prev) => {
        const next = new Set(prev);
        next.delete(_id);
        return next;
      });
      setTasks((prev) => prev.map((t) => (t._id === _id ? { ...t, completed: false } : t)));
    }

    // 2. Perform API Call in background
    try {
      const endpoint = isCurrentlyCompleted ? 'uncomplete' : 'complete';
      const { data } = await api.patch<Task>(`/tasks/${_id}/${endpoint}`);

      // Sync state with the final returned data from database
      setTasks((prev) =>
        prev.map((t) => (t._id === _id ? { ...t, completed: data.completed } : t)),
      );
    } catch (err) {
      console.error('Failed to toggle task:', err);
      showToast(getApiError(err));

      // 3. Rollback on Failure
      if (!isCurrentlyCompleted) {
        // Rollback check: cancel timer, remove pending, set completed back to false
        clearTimeout(timeoutsRef.current[_id]);
        delete timeoutsRef.current[_id];
        setPendingComplete((prev) => {
          const next = new Set(prev);
          next.delete(_id);
          return next;
        });
        setTasks((prev) => prev.map((t) => (t._id === _id ? { ...t, completed: false } : t)));
      } else {
        // Rollback uncheck: set completed back to true
        setTasks((prev) => prev.map((t) => (t._id === _id ? { ...t, completed: true } : t)));
      }
    }
  };

  const handleDelete = async (_id: string) => {
    try {
      await api.delete(`/tasks/${_id}`);
      setTasks((prev) => prev.filter((t) => t._id !== _id));
    } catch (err) {
      console.error('Failed to delete task', err);
      showToast(getApiError(err));
    }
  };

  const handleEdit = async (_id: string, title: string, description: string, dueDate: string | null, tags: string[] = []) => {
    try {
      // tags must be sent explicitly — omitting the key would silently
      // preserve old tags server-side, making tag removal impossible
      const { data } = await api.patch<Task>(`/tasks/${_id}`, {
        title,
        description,
        dueDate,
        tags,
      });
      // Same reason as create: patch the one row from the response instead of
      // refetching the list and flashing the page spinner.
      setTasks((prev) => prev.map((t) => (t._id === _id ? data : t)));
    } catch (err) {
      console.error('Failed to edit task', err);
      showToast(getApiError(err));
    }
  };

  // Unique tags across all tasks (case-insensitive, first-seen casing wins),
  // used for input suggestions and the filter panel
  const allTags = useMemo(() => {
    const seen = new Map();
    for (const tag of tasks.flatMap((t) => t.tags ?? [])) {
      const key = tag.toLowerCase();
      if (!seen.has(key)) seen.set(key, tag);
    }
    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  }, [tasks]);

  const hasActiveFilters = filters.tags.length > 0 || filters.dueStatus.length > 0;

  // Filter before TaskList so its urgency grouping works untouched
  const visibleTasks = useMemo(() => {
    if (!hasActiveFilters) return tasks;
    return tasks.filter((task) => {
      const tagMatch =
        filters.tags.length === 0 ||
        (task.tags ?? []).some((t) => filters.tags.includes(t.toLowerCase()));
      const statusMatch =
        filters.dueStatus.length === 0 || filters.dueStatus.includes(getDueStatus(task.dueDate));
      return tagMatch && statusMatch;
    });
  }, [tasks, filters, hasActiveFilters]);

  return (
    <div>
      {/* Page heading */}
      <div className="mb-10">
        <h2 className="text-3xl md:text-4xl font-headline font-extrabold text-text tracking-tight mb-2">
          Tasks
        </h2>
        <p className="text-text-muted font-body italic">Organize your day, master your time.</p>
      </div>

      <div className="space-y-6 lg:space-y-8">
        {isLoading ? (
          <div className="bg-surface rounded-xl p-8 shadow-sm">
            <div className="flex items-center gap-3 text-text-muted">
              <div className="h-5 w-5 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
              <span className="font-body">Loading tasks...</span>
            </div>
          </div>
        ) : (
          <TaskList
            tasks={visibleTasks}
            pendingComplete={pendingComplete}
            onToggle={handleToggle}
            onDelete={handleDelete}
            onEdit={handleEdit}
            showCompleted={showCompleted}
            onToggleCompleted={() => setShowCompleted((s) => !s)}
            onAdd={() => setModalOpen(true)}
            existingTags={allTags}
            filters={filters}
            onFilterChange={setFilters}
            onClearFilters={() => setFilters({ tags: [], dueStatus: [] })}
            hasActiveFilters={hasActiveFilters}
          />
        )}
      </div>

      {modalOpen && (
        <Modal onClose={() => setModalOpen(false)}>
          <TaskForm
            onCreate={handleCreate}
            onClose={() => setModalOpen(false)}
            existingTags={allTags}
          />
        </Modal>
      )}
    </div>
  );
}
