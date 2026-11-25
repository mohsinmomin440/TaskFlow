import { TASK_PRIORITY_META, TASK_STATUS_META } from '../../constants/enums';
import { cn } from '../../utils/cn';

export function TaskStatusBadge({ status, className }) {
  const meta = TASK_STATUS_META[status] || TASK_STATUS_META.TODO;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        meta.bg,
        meta.text,
        meta.border,
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
}

export function TaskPriorityBadge({ priority, className }) {
  const meta = TASK_PRIORITY_META[priority] || TASK_PRIORITY_META.MEDIUM;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        meta.bg,
        meta.text,
        meta.border,
        className
      )}
    >
      {meta.label}
    </span>
  );
}
