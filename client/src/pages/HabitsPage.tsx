import { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';
import api, { getApiError } from '../api/client';
import ProgressCard from '../components/ui/ProgressCard';
import HabitList from '../components/features/habits/HabitList';
import HabitDrawer from '../components/features/habits/HabitDrawer';
import { useToast } from '../context/ToastContext';
import { useShell } from '../components/layout/shellContext';
import type { Habit } from '../types';

export default function HabitsPage() {
  const { showToast } = useToast();
  const { openCreateModal, onHabitCreated } = useShell();

  const [habits, setHabits] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [quickName, setQuickName] = useState('');
  const [isQuickAdding, setIsQuickAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Detect the browser's local IANA timezone once (e.g. "America/Chicago") so
  // the server computes completion state for the user's local calendar day.
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const fetchHabits = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get<Habit[]>('/habits/today', { params: { tz } });
      setHabits(data);
    } catch (err) {
      showToast(getApiError(err));
    } finally {
      setIsLoading(false);
    }
  }, [showToast, tz]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  // Patch habits created via global shortcuts (H / Cmd+K / mobile +) directly
  // into state without triggering a full list refetch.
  useEffect(() => {
    return onHabitCreated((habit) => {
      setHabits((prev) => (prev.some((h) => h._id === habit._id) ? prev : [...prev, habit]));
    });
  }, [onHabitCreated]);

  const handleToggle = async (habitId: string, isCurrentlyCompleted: boolean) => {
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

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickName.trim();
    if (!trimmed || isQuickAdding) return;

    setIsQuickAdding(true);
    try {
      const { data } = await api.post<Habit>('/habits', { name: trimmed, description: '' });
      setHabits((prev) => [...prev, { ...data, completedToday: false, currentStreak: 0 }]);
      setQuickName('');
      showToast(`Added habit "${data.name}"`, 'success');
    } catch (err) {
      showToast(getApiError(err));
    } finally {
      setIsQuickAdding(false);
    }
  };

  const handleDelete = async (habitId: string) => {
    try {
      await api.delete(`/habits/${habitId}`);
      setHabits((prev) => prev.filter((h) => h._id !== habitId));
      if (selectedId === habitId) setSelectedId(null);
      showToast('Habit deleted', 'success');
    } catch (err) {
      showToast(getApiError(err));
    }
  };

  const handleEdit = async (habitId: string, name: string, description: string) => {
    try {
      const { data } = await api.put<Habit>(`/habits/${habitId}`, { name, description });
      // Merge only edited fields because PUT /habits/:id does not include
      // the computed completedToday field returned by /habits/today.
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

  const completedCount = habits.filter((h) => h.completedToday).length;
  const totalCount = habits.length;
  const selectedHabit = habits.find((h) => h._id === selectedId) ?? null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-headline font-semibold tracking-tight text-text">
            Habits
          </h1>
          <p className="text-sm text-text-muted mt-1">Small actions, compounding results.</p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal('habit')}
          title="New habit (H)"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-headline font-semibold bg-primary text-white hover:bg-primary-hover transition-colors focus-ring"
        >
          <Plus size={14} />
          <span>New habit</span>
          <kbd className="hidden sm:inline-block ml-0.5 px-1 rounded bg-white/15 border border-white/25 text-xs font-mono text-white">
            H
          </kbd>
        </button>
      </div>

      <ProgressCard completed={completedCount} total={totalCount} title="Today" />

      <form
        onSubmit={handleQuickAdd}
        className="bg-surface border border-border rounded-xl p-2 flex items-center gap-2 focus-within:border-primary/60 transition-colors"
      >
        <Plus size={15} className="ml-2 text-text-muted shrink-0" />
        <input
          id="habit-quick-input"
          type="text"
          value={quickName}
          onChange={(e) => setQuickName(e.target.value)}
          placeholder="Add a habit and press Enter..."
          aria-label="Quick add habit"
          disabled={isQuickAdding}
          className="flex-1 bg-transparent py-1.5 text-sm text-text placeholder:text-text-muted focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isQuickAdding || !quickName.trim()}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-surface-subtle border border-border text-text hover:border-border-strong transition-colors focus-ring disabled:opacity-50 disabled:pointer-events-none"
        >
          {isQuickAdding ? 'Adding...' : 'Add'}
        </button>
      </form>

      {isLoading ? (
        <div className="bg-surface border border-border rounded-xl divide-y divide-border overflow-hidden">
          {[0, 1, 2].map((i) => (
            <div key={i} className="px-4 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1">
                <div className="w-5 h-5 rounded-md bg-surface-subtle animate-pulse" />
                <div className="space-y-2 flex-1 max-w-xs">
                  <div className="h-3.5 rounded bg-surface-subtle animate-pulse w-3/4" />
                  <div className="h-3 rounded bg-surface-subtle/70 animate-pulse w-1/2" />
                </div>
              </div>
              <div className="h-5 w-16 rounded-full bg-surface-subtle animate-pulse" />
            </div>
          ))}
        </div>
      ) : (
        <HabitList
          habits={habits}
          selectedId={selectedId}
          onToggle={handleToggle}
          onOpen={(habit) => setSelectedId(habit._id)}
          onDelete={handleDelete}
          onAdd={() => openCreateModal('habit')}
        />
      )}

      {selectedHabit ? (
        <HabitDrawer
          key={selectedHabit._id}
          habit={selectedHabit}
          onClose={() => setSelectedId(null)}
          onSave={handleEdit}
          onDelete={handleDelete}
          onToggle={handleToggle}
        />
      ) : null}
    </div>
  );
}
