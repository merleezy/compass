import type { DueStatus } from '../types';

export interface ParsedIsoDate {
  y: number;
  // 0-indexed month (0 = January, 11 = December)
  m: number;
  d: number;
}

/** Format a local Date as YYYY-MM-DD without UTC midnight drift. */
export function toIsoDate(y: number, m: number, d: number): string {
  const dt = new Date(y, m, d, 12, 0, 0);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getTodayIso(): string {
  return new Intl.DateTimeFormat('en-CA').format(new Date());
}

export function isoOffset(days: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
}

export function parseIsoDate(iso: string | null | undefined): ParsedIsoDate | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m: m - 1, d };
}

export function getDueStatus(dueDate: string | null | undefined): DueStatus {
  if (!dueDate) return 'none';
  const today = getTodayIso();
  if (dueDate < today) return 'overdue';
  if (dueDate === today) return 'today';
  return 'upcoming';
}

export function daysOverdue(dueDate: string): number {
  const parsed = parseIsoDate(dueDate);
  if (!parsed) return 0;
  const due = new Date(parsed.y, parsed.m, parsed.d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatLongDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDue(iso: string | null | undefined): string {
  if (!iso) return 'No date';
  if (iso === getTodayIso()) return 'Today';
  if (iso === isoOffset(1)) return 'Tomorrow';
  if (iso === isoOffset(-1)) return 'Yesterday';
  const parsed = parseIsoDate(iso);
  if (!parsed) return 'No date';
  return new Date(parsed.y, parsed.m, parsed.d, 12, 0, 0).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTrigger(iso: string | null | undefined): string {
  if (!iso) return 'Pick a date';
  if (iso === getTodayIso()) return 'Today';
  if (iso === isoOffset(1)) return 'Tomorrow';
  if (iso === isoOffset(-1)) return 'Yesterday';
  const parsed = parseIsoDate(iso);
  if (!parsed) return 'Pick a date';
  return new Date(parsed.y, parsed.m, parsed.d, 12, 0, 0).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getShortWeekday(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return new Date(parsed.y, parsed.m, parsed.d, 12, 0, 0).toLocaleDateString('en-US', {
    weekday: 'short',
  });
}

export function getMonthDayShort(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return new Date(parsed.y, parsed.m, parsed.d, 12, 0, 0).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
