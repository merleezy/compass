import { useOutletContext } from 'react-router-dom';
import type { Habit, Task } from '../../types';

export interface ShellContextValue {
  openCreateModal: (kind: 'habit' | 'task') => void;
  openShortcuts: () => void;
  // Lightweight pub/sub so pages patch their list directly when a habit or
  // task is created from a global shortcut (T, H, Cmd+K, or mobile +) without
  // re-fetching or triggering a loading spinner.
  onHabitCreated: (listener: (habit: Habit) => void) => () => void;
  onTaskCreated: (listener: (task: Task) => void) => () => void;
  existingTags: string[];
  setExistingTags: (tags: string[]) => void;
}

export function useShell(): ShellContextValue {
  return useOutletContext<ShellContextValue>();
}
