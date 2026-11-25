import { format, formatDistanceToNow, isBefore, isToday, parseISO } from 'date-fns';

export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const parsed = typeof value === 'string' ? parseISO(value) : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(value, pattern = 'MMM d, yyyy') {
  const date = toDate(value);
  if (!date) return '—';
  return format(date, pattern);
}

export function formatDateInput(value) {
  const date = toDate(value);
  if (!date) return '';
  return format(date, 'yyyy-MM-dd');
}

export function formatRelative(value) {
  const date = toDate(value);
  if (!date) return '—';
  return formatDistanceToNow(date, { addSuffix: true });
}

export function isOverdue(dueDate, status) {
  if (!dueDate || status === 'COMPLETED') return false;
  const date = toDate(dueDate);
  if (!date) return false;
  return isBefore(date, new Date()) && !isToday(date);
}
