import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { TASK_STATUS_META } from '../../constants/enums';
import KanbanCard from './KanbanCard';

export default function KanbanColumn({ column, tasks = [], onAddTask, onOpenTask }) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.key,
    data: { type: 'column', status: column.key },
  });

  const meta = TASK_STATUS_META[column.key] || TASK_STATUS_META.TODO;
  const overWipLimit = column.wipLimit && tasks.length > column.wipLimit;

  return (
    <div
      data-testid={`kanban-column-${column.key}`}
      className={`flex flex-col rounded-2xl bg-[#171B25] border transition-colors min-h-[480px] ${
        isOver ? 'border-[#8B7CFF] bg-[#8B7CFF]/5' : 'border-[#292F3D]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-[#292F3D]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: meta.color }}
          />
          <h3 className="text-sm font-semibold text-[#F5F6FA] truncate">{column.label}</h3>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              overWipLimit ? 'bg-[#EF4444]/20 text-[#F87171]' : 'bg-[#1D2230] text-[#9299AA]'
            }`}
          >
            {tasks.length}
            {column.wipLimit ? `/${column.wipLimit}` : ''}
          </span>
        </div>

        <button
          type="button"
          aria-label={`Add task to ${column.label}`}
          onClick={() => onAddTask(column.key)}
          className="h-7 w-7 rounded-lg bg-[#1D2230] border border-[#292F3D] flex items-center justify-center text-[#9299AA] hover:text-[#F5F6FA] hover:border-[#8B7CFF]/60"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div ref={setNodeRef} className="flex-1 p-3 space-y-2.5 overflow-y-auto">
        <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
          {tasks.length === 0 ? (
            <div className="h-28 rounded-xl border border-dashed border-[#292F3D] flex items-center justify-center text-xs text-[#687083]">
              Drop task here
            </div>
          ) : (
            tasks.map((task) => <KanbanCard key={task._id} task={task} onOpen={onOpenTask} />)
          )}
        </SortableContext>
      </div>
    </div>
  );
}
