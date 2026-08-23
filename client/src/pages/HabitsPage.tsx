import { useState, useEffect, useCallback } from 'react';
import api, { getApiError } from '../api/client';
import ProgressCard from '../components/ui/ProgressCard';
import HabitList from '../components/features/habits/HabitList';
import HabitForm from '../components/features/habits/HabitForm';
import Modal from '../components/ui/Modal';
import { useToast } from '../context/ToastContext';
import type { Habit } from '../types';

export default function HabitsPage() {
  const { showToast } = useToast();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Detect the browser's local IANA timezone once (e.g. "America/Chicago").
  // This is passed to every API call so the server uses the correct local date
  // instead of UTC, which would cause habits to "reset" at 7 PM CDT.
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const fetchHabits = useCallback(async () => {
    setIsLoading(true);
    try {
      // The typed annotation is our contract that this endpoint serves
      // Habit objects (with the computed per-day fields)
      const { data } = await api.get<Habit[]>('/habits/today', { params: { tz } });
      setHabits(data);
    } catch (err) {
      console.error('Failed to fetch habits', err);
    } finally {
      setIsLoading(false);
    }
  }, [tz]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const handleToggle = async (habitId: string, isCurrentlyCompleted: boolean) => {
    // Optimistically flip the checkbox
    setHabits((prev) =>
      prev.map((h) => (h._id === habitId ? { ...h, completedToday: !isCurrentlyCompleted } : h)),
    );

    try {
      const res = isCurrentlyCompleted
        ? await api.delete(`/habits/${habitId}/log`, { params: { tz } })
        : await api.post(`/habits/${habitId}/log`, null, { params: { tz } });

      // Both log and unlog now return currentStreak — patch it into state
      // so the badge updates live without a full refetch
      if (typeof res.data.currentStreak === 'number') {
        setHabits((prev) =>
          prev.map((h) => (h._id === habitId ? { ...h, currentStreak: res.data.currentStreak } : h)),
        );
      }
    } catch (err) {
      console.error('Failed to toggle habits', err);

      // Roll back the optimistic update if the API call failed
      setHabits((prev) =>
        prev.map((h) => (h._id === habitId ? { ...h, completedToday: isCurrentlyCompleted } : h)),
      );
    }
  };

  // No try/catch here on purpose: a create error belongs to the form, which
  // keeps the modal open and shows it inline next to the fields. A toast would
  // be wrong here - it appears away from the input the user has to correct.
  const handleCreate = async (name: string, description: string) => {
    const { data } = await api.post<Habit>('/habits', { name, description });
    // The response already describes the new habit, so append it instead of
    // refetching. Refetching would swap the whole list for the page-level
    // spinner - the "it disappears, then reappears a second later" flash.
    // A habit that was just created can't have been logged yet, so the two
    // per-day fields GET /habits/today computes are known to be empty.
    setHabits((prev) => [...prev, { ...data, completedToday: false, currentStreak: 0 }]);
  };

  const handleDelete = async (habitId: string) => {
    try {
      await api.delete(`/habits/${habitId}`);
      setHabits((prev) => prev.filter((h) => h._id !== habitId));
    } catch (err) {
      console.error('Failed to delete habit', err);
      showToast(getApiError(err));
    }
  };

  const handleEdit = async (habitId: string, name: string, description: string) => {
    try {
      const { data } = await api.put<Habit>(`/habits/${habitId}`, { name, description });
      // Patch just the edited fields. The PUT response is the raw document,
      // so it has no completedToday - merging the whole thing in would wipe
      // the checkbox state that only /habits/today knows about.
      setHabits((prev) =>
        prev.map((h) =>
          h._id === habitId ? { ...h, name: data.name, description: data.description } : h,
        ),
      );
    } catch (err) {
      console.error('Failed to edit habit', err);
      showToast(getApiError(err));
    }
  };

  const completedCount = habits.filter((h) => h.completedToday).length;
  const totalCount = habits.length;

  return (
    <div>
      {/* Page heading */}
      <div className="mb-10">
        <h2 className="text-3xl md:text-4xl font-headline font-extrabold text-text tracking-tight mb-2">
          Habits
        </h2>
        <p className="text-text-muted font-body italic">Small actions, compounding results.</p>
      </div>

      <div className="space-y-6 lg:space-y-8">
        <ProgressCard completed={completedCount} total={totalCount} title="Daily Habits Progress" />

        {isLoading ? (
          <div className="bg-surface rounded-xl p-8 shadow-sm">
            <div className="flex items-center gap-3 text-text-muted">
              <div className="h-5 w-5 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
              <span className="font-body">Loading habits...</span>
            </div>
          </div>
        ) : (
          <HabitList
            habits={habits}
            onToggle={handleToggle}
            onDelete={handleDelete}
            onEdit={handleEdit}
            onAdd={() => setModalOpen(true)}
          />
        )}
      </div>

      {modalOpen && (
        <Modal onClose={() => setModalOpen(false)}>
          <HabitForm onCreate={handleCreate} onClose={() => setModalOpen(false)} />
        </Modal>
      )}
    </div>
  );
}
