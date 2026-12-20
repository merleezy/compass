import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CircleCheck,
  Keyboard,
  LayoutDashboard,
  PanelLeft,
  PanelLeftOpen,
  Plus,
  Repeat2,
  Settings,
} from 'lucide-react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import CommandPalette, { type CommandItem } from '../ui/CommandPalette';
import ShortcutsModal from '../ui/ShortcutsModal';
import Modal from '../ui/Modal';
import HabitForm from '../features/habits/HabitForm';
import TaskForm from '../features/tasks/TaskForm';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../api/client';
import { isTypingTarget } from '../../utils/keyboard';
import type { Habit, Task } from '../../types';
import type { ShellContextValue } from './shellContext';

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/habits': 'Habits',
  '/tasks': 'Tasks',
  '/reflections': 'Reflections',
  '/goals': 'Goals',
  '/settings': 'Settings',
};

export default function AppShell() {
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [createModal, setCreateModal] = useState<'habit' | 'task' | null>(null);
  const [existingTags, setExistingTags] = useState<string[]>([]);

  const habitListenersRef = useRef<Set<(habit: Habit) => void>>(new Set());
  const taskListenersRef = useRef<Set<(task: Task) => void>>(new Set());
  const goChordTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingGoRef = useRef(false);

  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const clearGoChord = useCallback(() => {
    pendingGoRef.current = false;
    if (goChordTimer.current) {
      clearTimeout(goChordTimer.current);
      goChordTimer.current = null;
    }
  }, []);

  useEffect(() => clearGoChord, [clearGoChord]);

  const handleLogout = useCallback(async () => {
    await logout();
    navigate('/login', { replace: true });
  }, [logout, navigate]);

  // Close mobile drawer whenever the viewport grows past the lg breakpoint
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handler = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false);
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Global keyboard shortcuts (Cmd/Ctrl+K, ?, [, T, H, Q, /, and G+D/H/T/S chords)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      if ((e.metaKey || e.ctrlKey) && key === 'k') {
        e.preventDefault();
        clearGoChord();
        setShortcutsOpen(false);
        setCreateModal(null);
        setCommandOpen((o) => !o);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;

      if (e.key === '?') {
        e.preventDefault();
        clearGoChord();
        if (commandOpen || createModal) return;
        setShortcutsOpen((o) => !o);
        return;
      }

      if (shortcutsOpen || commandOpen || createModal) return;

      if (pendingGoRef.current) {
        clearGoChord();
        const routes: Record<string, string> = {
          d: '/dashboard',
          h: '/habits',
          t: '/tasks',
          s: '/settings',
        };
        const target = routes[key];
        if (target) {
          e.preventDefault();
          navigate(target);
        }
        return;
      }

      if (key === 'g') {
        pendingGoRef.current = true;
        goChordTimer.current = setTimeout(clearGoChord, 900);
        return;
      }

      if (key === 't') {
        e.preventDefault();
        setCreateModal('task');
        return;
      }

      if (key === 'h') {
        e.preventDefault();
        setCreateModal('habit');
        return;
      }

      if (key === 'q') {
        e.preventDefault();
        if (location.pathname === '/habits') {
          document.getElementById('habit-quick-input')?.focus();
        } else if (location.pathname === '/tasks') {
          document.getElementById('task-quick-input')?.focus();
        } else {
          navigate('/tasks', { state: { focusQuickAdd: true } });
        }
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        if (location.pathname === '/tasks') {
          document.getElementById('task-search-input')?.focus();
        } else {
          setCommandOpen(true);
        }
        return;
      }

      if (e.key === '[') {
        e.preventDefault();
        setSidebarHidden((h) => !h);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [clearGoChord, commandOpen, createModal, location.pathname, navigate, shortcutsOpen]);

  const handleCreateHabit = useCallback(
    async (name: string, description: string) => {
      const { data } = await api.post<Habit>('/habits', { name, description });
      const hydrated: Habit = { ...data, completedToday: false, currentStreak: 0 };
      habitListenersRef.current.forEach((fn) => fn(hydrated));
      showToast(`Added habit "${data.name}"`, 'success');
    },
    [showToast],
  );

  const handleCreateTask = useCallback(
    async (title: string, description: string, dueDate: string | null, tags: string[]) => {
      const { data } = await api.post<Task>('/tasks', { title, description, dueDate, tags });
      taskListenersRef.current.forEach((fn) => fn(data));
      showToast(`Added task "${data.title}"`, 'success');
    },
    [showToast],
  );

  const commandItems = useMemo<CommandItem[]>(
    () => [
      {
        id: 'nav-dashboard',
        group: 'Navigate',
        label: 'Go to Dashboard',
        icon: LayoutDashboard,
        keys: ['G', 'D'],
        run: () => navigate('/dashboard'),
      },
      {
        id: 'nav-habits',
        group: 'Navigate',
        label: 'Go to Habits',
        icon: Repeat2,
        keys: ['G', 'H'],
        run: () => navigate('/habits'),
      },
      {
        id: 'nav-tasks',
        group: 'Navigate',
        label: 'Go to Tasks',
        icon: CircleCheck,
        keys: ['G', 'T'],
        run: () => navigate('/tasks'),
      },
      {
        id: 'nav-settings',
        group: 'Navigate',
        label: 'Go to Settings',
        icon: Settings,
        keys: ['G', 'S'],
        run: () => navigate('/settings'),
      },
      {
        id: 'create-habit',
        group: 'Create',
        label: 'New habit...',
        icon: Plus,
        keys: ['H'],
        run: () => setCreateModal('habit'),
      },
      {
        id: 'create-task',
        group: 'Create',
        label: 'New task...',
        icon: Plus,
        keys: ['T'],
        run: () => setCreateModal('task'),
      },
      {
        id: 'toggle-sidebar',
        group: 'Interface',
        label: sidebarHidden ? 'Show sidebar' : 'Hide sidebar',
        icon: PanelLeft,
        keys: ['['],
        run: () => setSidebarHidden((h) => !h),
      },
      {
        id: 'open-shortcuts',
        group: 'Interface',
        label: 'Show keyboard shortcuts',
        icon: Keyboard,
        keys: ['?'],
        run: () => setShortcutsOpen(true),
      },
    ],
    [navigate, sidebarHidden],
  );

  const shellContext = useMemo<ShellContextValue>(
    () => ({
      openCreateModal: (kind) => setCreateModal(kind),
      openShortcuts: () => setShortcutsOpen(true),
      onHabitCreated: (listener) => {
        habitListenersRef.current.add(listener);
        return () => {
          habitListenersRef.current.delete(listener);
        };
      },
      onTaskCreated: (listener) => {
        taskListenersRef.current.add(listener);
        return () => {
          taskListenersRef.current.delete(listener);
        };
      },
      existingTags,
      setExistingTags,
    }),
    [existingTags],
  );

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Compass';

  return (
    <div className="min-h-dvh bg-bg text-text flex">
      {/* Mobile backdrop */}
      {mobileOpen ? (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-[4px] lg:hidden"
        />
      ) : null}

      <Sidebar
        hidden={sidebarHidden}
        onHide={() => setSidebarHidden(true)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenCommand={() => setCommandOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        userName={user?.displayName ?? 'Account'}
        userEmail={user?.email ?? ''}
        onLogout={handleLogout}
        onNavigateSettings={() => navigate('/settings')}
      />

      <div
        className={`flex-1 min-w-0 flex flex-col transition-all duration-200 ease-out ${
          sidebarHidden ? 'lg:ml-0' : 'lg:ml-60'
        }`}
      >
        <TopBar
          title={pageTitle}
          onMenuClick={() => setMobileOpen((o) => !o)}
          onQuickAdd={() => setCreateModal(location.pathname === '/habits' ? 'habit' : 'task')}
        />

        {/* Quiet desktop-only reopen button when sidebar is hidden */}
        {sidebarHidden ? (
          <button
            type="button"
            onClick={() => setSidebarHidden(false)}
            aria-label="Open sidebar"
            title="Open sidebar ([)"
            className="hidden lg:inline-flex fixed top-4 left-4 z-20 w-8 h-8 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:text-text hover:border-border-strong transition-colors focus-ring"
          >
            <PanelLeftOpen size={15} />
          </button>
        ) : null}

        <main
          className={`flex-1 w-full px-4 sm:px-8 lg:px-10 py-6 sm:py-9 transition-all duration-200 ${
            sidebarHidden ? 'lg:pl-16' : ''
          }`}
        >
          <Outlet context={shellContext} />
        </main>
      </div>

      {commandOpen ? (
        <CommandPalette items={commandItems} onClose={() => setCommandOpen(false)} />
      ) : null}

      {shortcutsOpen ? <ShortcutsModal onClose={() => setShortcutsOpen(false)} /> : null}

      {createModal === 'habit' ? (
        <Modal title="New Habit" onClose={() => setCreateModal(null)}>
          <HabitForm onCreate={handleCreateHabit} onClose={() => setCreateModal(null)} />
        </Modal>
      ) : null}

      {createModal === 'task' ? (
        <Modal title="New Task" onClose={() => setCreateModal(null)}>
          <TaskForm
            onCreate={handleCreateTask}
            onClose={() => setCreateModal(null)}
            existingTags={existingTags}
          />
        </Modal>
      ) : null}
    </div>
  );
}
