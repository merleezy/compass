import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Flame, Plus, Sparkles, Undo2, X } from 'lucide-react';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useShell } from '../components/layout/shellContext';
import { StreakBadge } from '../components/features/habits/HabitItem';
import HabitDrawer from '../components/features/habits/HabitDrawer';
import DueDateBadge from '../components/features/tasks/DueDateBadge';
import TagBadge from '../components/features/tasks/TagBadge';
import TaskDrawer from '../components/features/tasks/TaskDrawer';
import { formatLongDate, getDueStatus, getGreeting, getTodayIso } from '../utils/dateUtils';
import type { Habit, Task } from '../types';

function readStoredIntention(storageKey: string): string {
  try {
    return window.localStorage.getItem(storageKey) ?? '';
  } catch {
    return '';
  }
}

function writeStoredIntention(storageKey: string, value: string): void {
  try {
    if (value) window.localStorage.setItem(storageKey, value);
    else window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage quota or privacy-mode errors cleanly
  }
}

export default function HomePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { openCreateModal, onHabitCreated, onTaskCreated, setExistingTags } = useShell();

  const today = getTodayIso();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const intentionKey = `compass:intention:${user?.id ?? 'anon'}:${today}`;

  const [habits, setHabits] = useState<Habit[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingComplete, setPendingComplete] = useState<Set<string>>(new Set());
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const [savedIntention, setSavedIntention] = useState(() => readStoredIntention(intentionKey));
  const [intentionDraft, setIntentionDraft] = useState(() => readStoredIntention(intentionKey));
  const [intentionSaved, setIntentionSaved] = useState(false);

  const intentionInputRef = useRef<HTMLInputElement>(null);
  const intentionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const taskTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const revertingIntentionRef = useRef(false);

  const fetchOverview = useCallback(async () => {
    setIsLoading(true);
    try {
      const [habitsRes, tasksRes] = await Promise.all([
        api.get<Habit[]>('/habits/today', { params: { tz } }),
        api.get<Task[]>('/tasks'),
      ]);
      setHabits(habitsRes.data);
      setTasks(tasksRes.data);
    } catch (err) {
      showToast(getApiError(err));
    } finally {
      setIsLoading(false);
    }
  }, [showToast, tz]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    const timers = taskTimersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
      if (intentionTimerRef.current) clearTimeout(intentionTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const unsubHabit = onHabitCreated((habit) => {
      setHabits((prev) => (prev.some((h) => h._id === habit._id) ? prev : [...prev, habit]));
    });
    const unsubTask = onTaskCreated((task) => {
      setTasks((prev) => (prev.some((t) => t._id === task._id) ? prev : [task, ...prev]));
    });
    return () => {
      unsubHabit();
      unsubTask();
    };
  }, [onHabitCreated, onTaskCreated]);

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

  const flashIntentionSaved = () => {
    setIntentionSaved(true);
    if (intentionTimerRef.current) clearTimeout(intentionTimerRef.current);
    intentionTimerRef.current = setTimeout(() => setIntentionSaved(false), 2000);
  };

  const commitIntention = (forceFlash = false) => {
    const trimmed = intentionDraft.trim();
    const changed = trimmed !== savedIntention;
    setSavedIntention(trimmed);
    setIntentionDraft(trimmed);
    writeStoredIntention(intentionKey, trimmed);
    if (changed || forceFlash) flashIntentionSaved();
  };

  const handleToggleHabit = async (habitId: string, isCurrentlyCompleted: boolean) => {
    setHabits((prev) =>
      prev.map((h) => (h._id === habitId ? { ...h, completedToday: !isCurrentlyCompleted } : h)),
    );

    try {
      const res = isCurrentlyCompleted
        ? await api.delete(`/habits/${habitId}/log`, { params: { tz } })
        : await api.post(`/habits/${habitId}/log`, null, { params: { tz } });

      if (typeof res.data.currentStreak === 'number') {
        setHabits((prev) =>
          prev.map((h) =>
            h._id === habitId
              ? {
                  ...h,
                  currentStreak: res.data.currentStreak,
                  longestStreak: Math.max(h.longestStreak, res.data.currentStreak),
                }
              : h,
          ),
        );
      }
    } catch (err) {
      showToast(getApiError(err));
      setHabits((prev) =>
        prev.map((h) => (h._id === habitId ? { ...h, completedToday: isCurrentlyCompleted } : h)),
      );
    }
  };

  const handleSaveHabit = async (habitId: string, name: string, description: string) => {
    try {
      const { data } = await api.put<Habit>(`/habits/${habitId}`, { name, description });
      setHabits((prev) =>
        prev.map((h) =>
          h._id === habitId ? { ...h, name: data.name, description: data.description } : h,
        ),
      );
      showToast('Habit updated', 'success');
    } catch (err) {
      showToast(getApiError(err));
      throw err;
    }
  };

  const handleDeleteHabit = async (habitId: string) => {
    try {
      await api.delete(`/habits/${habitId}`);
      setHabits((prev) => prev.filter((h) => h._id !== habitId));
      if (selectedHabitId === habitId) setSelectedHabitId(null);
      showToast('Habit deleted', 'success');
    } catch (err) {
      showToast(getApiError(err));
    }
  };

  const handleToggleTask = async (taskId: string, isCurrentlyCompleted: boolean) => {
    if (!isCurrentlyCompleted) {
      setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, completed: true } : t)));
      setPendingComplete((prev) => new Set([...prev, taskId]));

      taskTimersRef.current[taskId] = setTimeout(() => {
        setPendingComplete((prev) => {
          const next = new Set(prev);
          next.delete(taskId);
          return next;
        });
        delete taskTimersRef.current[taskId];
      }, 2500);
    } else {
      clearTimeout(taskTimersRef.current[taskId]);
      delete taskTimersRef.current[taskId];
      setPendingComplete((prev) => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, completed: false } : t)));
    }

    try {
      const endpoint = isCurrentlyCompleted ? 'uncomplete' : 'complete';
      const { data } = await api.patch<Task>(`/tasks/${taskId}/${endpoint}`);
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, completed: data.completed } : t)),
      );
    } catch (err) {
      showToast(getApiError(err));
      if (!isCurrentlyCompleted) {
        clearTimeout(taskTimersRef.current[taskId]);
        delete taskTimersRef.current[taskId];
        setPendingComplete((prev) => {
          const next = new Set(prev);
          next.delete(taskId);
          return next;
        });
        setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, completed: false } : t)));
      } else {
        setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, completed: true } : t)));
      }
    }
  };

  const handleSaveTask = async (
    taskId: string,
    title: string,
    description: string,
    dueDate: string | null,
    tags: string[],
  ) => {
    try {
      const { data } = await api.patch<Task>(`/tasks/${taskId}`, {
        title,
        description,
        dueDate,
        tags,
      });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data : t)));
      showToast('Task updated', 'success');
    } catch (err) {
      showToast(getApiError(err));
      throw err;
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      clearTimeout(taskTimersRef.current[taskId]);
      delete taskTimersRef.current[taskId];
      setPendingComplete((prev) => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      if (selectedTaskId === taskId) setSelectedTaskId(null);
      showToast('Task deleted', 'success');
    } catch (err) {
      showToast(getApiError(err));
    }
  };

  const habitsDone = habits.filter((h) => h.completedToday).length;
  const habitsTotal = habits.length;
  const habitsPct = habitsTotal > 0 ? Math.round((habitsDone / habitsTotal) * 100) : 0;
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.currentStreak ?? 0), 0);

  const priorityTasks = tasks.filter((t) => {
    const effectivelyDone = t.completed && !pendingComplete.has(t._id);
    if (effectivelyDone) return false;
    const status = getDueStatus(t.dueDate);
    return status === 'overdue' || status === 'today';
  });
  const dueTodayCount = tasks.filter((t) => !t.completed && t.dueDate === today).length;
  const overdueCount = tasks.filter(
    (t) => !t.completed && getDueStatus(t.dueDate) === 'overdue',
  ).length;

  const selectedHabit = habits.find((h) => h._id === selectedHabitId) ?? null;
  const selectedTask = tasks.find((t) => t._id === selectedTaskId) ?? null;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-text-muted mb-1">{formatLongDate()}</p>
          <h1 className="text-2xl sm:text-3xl font-headline font-semibold tracking-tight text-text">
            {getGreeting()}, {user?.displayName ?? 'there'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openCreateModal('habit')}
            title="New habit (H)"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-border bg-surface text-text hover:border-border-strong transition-colors focus-ring"
          >
            <Plus size={14} />
            <span>New habit</span>
            <kbd className="hidden sm:inline-block ml-0.5 px-1 rounded bg-surface-subtle border border-border text-xs font-mono text-text-muted">
              H
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('task')}
            title="New task (T)"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-headline font-semibold bg-primary text-white hover:bg-primary-hover transition-colors focus-ring"
          >
            <Plus size={14} />
            <span>New task</span>
            <kbd className="hidden sm:inline-block ml-0.5 px-1 rounded bg-white/15 border border-white/25 text-xs font-mono text-white">
              T
            </kbd>
          </button>
        </div>
      </div>

      {/* Seamless inline Daily Intention card with subtle teal gradient */}
      <div className="bg-surface border border-border intention-card rounded-xl px-4 py-3.5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <label
            htmlFor="intention-input"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted"
          >
            <Sparkles size={13} className="text-primary-light shrink-0" />
            <span>Today&apos;s intention</span>
          </label>
          <div className="text-xs">
            {intentionSaved ? (
              <span className="text-primary-light font-medium">Saved</span>
            ) : (
              <span className="intention-hint-focus text-text-muted">
                Enter to save · Esc to cancel
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={intentionInputRef}
            id="intention-input"
            type="text"
            value={intentionDraft}
            onChange={(e) => setIntentionDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitIntention(true);
                intentionInputRef.current?.blur();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                revertingIntentionRef.current = true;
                setIntentionDraft(savedIntention);
                intentionInputRef.current?.blur();
                revertingIntentionRef.current = false;
              }
            }}
            onBlur={() => {
              if (revertingIntentionRef.current) return;
              commitIntention(false);
            }}
            placeholder="What would make today a win?"
            className="w-full text-base font-medium bg-transparent text-text placeholder:text-text-muted focus:outline-none"
          />
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              setIntentionDraft('');
              intentionInputRef.current?.focus();
            }}
            aria-label="Clear intention"
            title="Clear intention"
            className={`intention-clear-btn shrink-0 p-1 rounded-md text-text-muted hover:text-text hover:bg-surface-subtle transition-colors focus-ring ${
              intentionDraft.trim() ? 'has-value' : ''
            }`}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Summary metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted mb-1.5">Daily Habits</div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-headline font-semibold tabular-nums text-text">
              {isLoading ? '-' : habitsDone}{' '}
              <span className="text-sm font-normal text-text-muted">
                / {isLoading ? '-' : habitsTotal}
              </span>
            </span>
            <span
              className={`text-xs font-medium tabular-nums ${
                habitsDone === habitsTotal && habitsTotal > 0
                  ? 'text-primary-light'
                  : 'text-text-secondary'
              }`}
            >
              {isLoading ? '' : `${habitsPct}%`}
            </span>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted mb-1.5">Due Today</div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-headline font-semibold tabular-nums text-text">
              {isLoading ? '-' : dueTodayCount}{' '}
              <span className="text-sm font-normal text-text-muted">
                {dueTodayCount === 1 ? 'task' : 'tasks'}
              </span>
            </span>
            <span
              className={`text-xs font-medium tabular-nums ${
                overdueCount > 0 ? 'text-error' : 'text-text-muted'
              }`}
            >
              {isLoading ? '' : overdueCount > 0 ? `${overdueCount} overdue` : 'On track'}
            </span>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted mb-1.5">Best Active Streak</div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-headline font-semibold tabular-nums text-text">
              {isLoading ? '-' : bestStreak}{' '}
              <span className="text-sm font-normal text-text-muted">
                {bestStreak === 1 ? 'day' : 'days'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary-light">
              <Flame size={13} />
              Keep going
            </span>
          </div>
        </div>
      </div>

      {/* Split overview columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Today's Habits */}
        <section className="bg-surface border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h2 className="text-sm font-headline font-semibold text-text">Today&apos;s Habits</h2>
            <Link
              to="/habits"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary-light hover:underline rounded focus-ring"
            >
              View all
              <ArrowRight size={13} />
            </Link>
          </div>
          {isLoading ? (
            <div className="divide-y divide-border">
              {[0, 1, 2].map((i) => (
                <div key={i} className="px-4 py-3.5 flex items-center gap-3">
                  <div className="w-5 h-5 rounded-md bg-surface-subtle animate-pulse" />
                  <div className="h-3.5 rounded bg-surface-subtle animate-pulse flex-1 max-w-[180px]" />
                </div>
              ))}
            </div>
          ) : habits.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-text-muted">
              No habits yet. Press <kbd className="px-1 rounded bg-surface-subtle border border-border font-mono">H</kbd> to add one.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {habits.map((h) => (
                <div
                  key={h._id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-subtle/70 transition-colors ${
                    selectedHabitId === h._id ? 'drawer-selected-row' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={h.completedToday}
                      aria-label={`Toggle habit ${h.name}`}
                      onClick={() => handleToggleHabit(h._id, h.completedToday)}
                      className="inline-flex items-center justify-center p-2.5 -m-2.5 sm:p-1.5 sm:-m-1.5 rounded-lg shrink-0 focus-ring"
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                          h.completedToday
                            ? 'bg-primary border-primary text-white'
                            : 'bg-transparent border-border-strong hover:border-primary/70'
                        }`}
                      >
                        {h.completedToday ? <Check size={12} strokeWidth={3} /> : null}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedHabitId(h._id)}
                      className={`flex-1 min-w-0 text-left text-sm truncate rounded focus-ring ${
                        h.completedToday ? 'line-through text-text-muted' : 'text-text font-medium'
                      }`}
                    >
                      {h.name}
                    </button>
                  </div>
                  <StreakBadge streak={h.currentStreak} completedToday={h.completedToday} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Priority Tasks */}
        <section className="bg-surface border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h2 className="text-sm font-headline font-semibold text-text">Priority Tasks</h2>
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary-light hover:underline rounded focus-ring"
            >
              View all
              <ArrowRight size={13} />
            </Link>
          </div>
          {isLoading ? (
            <div className="divide-y divide-border">
              {[0, 1, 2].map((i) => (
                <div key={i} className="px-4 py-3.5 flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-surface-subtle animate-pulse mt-0.5" />
                  <div className="space-y-2 flex-1">
                    <div className="h-3.5 rounded bg-surface-subtle animate-pulse w-3/4" />
                    <div className="h-3 rounded bg-surface-subtle/70 animate-pulse w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : priorityTasks.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-text-muted">
              All caught up on overdue and today tasks.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {priorityTasks.map((t) => {
                const isPending = pendingComplete.has(t._id);
                return (
                  <div
                    key={t._id}
                    className={`flex items-start justify-between gap-3 px-4 py-3 hover:bg-surface-subtle/70 transition-colors ${
                      selectedTaskId === t._id ? 'drawer-selected-row' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={t.completed}
                        aria-label={`Toggle task ${t.title}`}
                        onClick={() => handleToggleTask(t._id, t.completed)}
                        className="mt-0.5 inline-flex items-center justify-center p-2.5 -m-2.5 sm:p-1.5 sm:-m-1.5 rounded-lg shrink-0 focus-ring"
                      >
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
                            t.completed
                              ? 'bg-primary border-primary text-white'
                              : 'bg-transparent border-border-strong hover:border-primary/70'
                          }`}
                        >
                          {t.completed ? <Check size={12} strokeWidth={3} /> : null}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedTaskId(t._id)}
                        className="flex-1 min-w-0 text-left rounded focus-ring"
                      >
                        <span
                          className={`block text-sm truncate ${
                            t.completed ? 'line-through text-text-muted' : 'text-text font-medium'
                          }`}
                        >
                          {t.title}
                        </span>
                        <span className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <DueDateBadge dueDate={t.dueDate} completed={t.completed} />
                          {(t.tags ?? []).slice(0, 2).map((tag) => (
                            <TagBadge key={tag} tag={tag} />
                          ))}
                        </span>
                      </button>
                    </div>
                    {isPending ? (
                      <button
                        type="button"
                        onClick={() => handleToggleTask(t._id, t.completed)}
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-surface-raised text-text border border-border-strong hover:bg-primary-soft hover:text-primary-light transition-colors focus-ring"
                      >
                        <Undo2 size={12} />
                        Undo
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {selectedHabit ? (
        <HabitDrawer
          key={selectedHabit._id}
          habit={selectedHabit}
          onClose={() => setSelectedHabitId(null)}
          onSave={handleSaveHabit}
          onDelete={handleDeleteHabit}
          onToggle={handleToggleHabit}
        />
      ) : null}

      {selectedTask ? (
        <TaskDrawer
          key={selectedTask._id}
          task={selectedTask}
          existingTags={allTags}
          onClose={() => setSelectedTaskId(null)}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
          onToggle={handleToggleTask}
        />
      ) : null}
    </div>
  );
}
