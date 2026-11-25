import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, CheckSquare, MessageSquare, Paperclip } from 'lucide-react';
import { formatDate, isOverdue } from '../../utils/date';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import { TaskPriorityBadge } from '../tasks/TaskBadges';

export default function KanbanCard({ task, onOpen, isOverlay = false }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task._id,
    data: { type: 'task', task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const overdue = isOverdue(task.dueDate, task.status);
  const completedSubs = (task.subtasks || []).filter((s) => s.completed).length;
  const totalSubs = (task.subtasks || []).length;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      data-testid={`kanban-card-${task._id}`}
      onClick={() => !isDragging && onOpen?.(task._id)}
      className={`group rounded-xl bg-[#1D2230] border p-3.5 space-y-2.5 cursor-grab active:cursor-grabbing transition-all select-none ${
        isDragging
          ? 'opacity-35 border-[#8B7CFF]'
          : isOverlay
            ? 'border-[#8B7CFF] shadow-glow rotate-1'
            : 'border-[#292F3D] hover:border-[#8B7CFF]/60'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <TaskPriorityBadge priority={task.priority} />
        {task.project && (
          <span className="inline-flex items-center gap-1 text-[11px] text-[#9299AA] truncate max-w-[120px]">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: task.project.color || '#8B7CFF' }}
            />
            <span className="truncate">{task.project.key || task.project.name}</span>
          </span>
        )}
      </div>

      <h4 className="text-sm font-medium text-[#F5F6FA] leading-snug break-words">{task.title}</h4>

      {task.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {task.tags.slice(0, 3).map((tag) => (
            <Badge key={tag} className="text-[10px] px-2 py-0">
              #{tag}
            </Badge>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-1.5 border-t border-[#292F3D]/80 text-[11px] text-[#9299AA]">
        <div className="flex items-center gap-2.5">
          {task.dueDate && (
            <span className={`inline-flex items-center gap-1 ${overdue ? 'text-[#F87171]' : ''}`}>
              <Calendar className="h-3 w-3" />
              {formatDate(task.dueDate, 'MMM d')}
            </span>
          )}
          {totalSubs > 0 && (
            <span className="inline-flex items-center gap-1">
              <CheckSquare className="h-3 w-3" />
              {completedSubs}/{totalSubs}
            </span>
          )}
          {task.commentCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {task.commentCount}
            </span>
          )}
          {task.attachmentCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <Paperclip className="h-3 w-3" />
              {task.attachmentCount}
            </span>
          )}
        </div>

        {task.assignee && <Avatar name={task.assignee.name} src={task.assignee.avatar} size="xs" />}
      </div>
    </div>
  );
}
