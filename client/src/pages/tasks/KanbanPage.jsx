import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import KanbanCard from '../../components/kanban/KanbanCard';
import KanbanColumn from '../../components/kanban/KanbanColumn';
import TaskFormModal from '../../components/tasks/TaskFormModal';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import SearchInput from '../../components/ui/SearchInput';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import { DEFAULT_KANBAN_COLUMNS } from '../../constants/enums';
import { useDebounce } from '../../hooks/useDebounce';
import { projectService } from '../../services/project.service';
import { taskService } from '../../services/task.service';
import { workspaceService } from '../../services/workspace.service';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { extractErrorMessage } from '../../utils/format';

export default function KanbanPage() {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace);
  const openTaskDrawer = useUiStore((s) => s.openTaskDrawer);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [projectFilter, setProjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  const [activeTask, setActiveTask] = useState(null);
  const [createStatus, setCreateStatus] = useState('TODO');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const queryParams = {
    archived: 'false',
    limit: 200,
    sortBy: 'position',
    sortOrder: 'asc',
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(projectFilter ? { projectId: projectFilter } : {}),
    ...(priorityFilter ? { priority: priorityFilter } : {}),
    ...(assigneeFilter ? { assignee: assigneeFilter } : {}),
  };

  const queryKey = ['tasks', 'kanban', activeWorkspaceId, queryParams];

  const tasksQuery = useQuery({
    queryKey,
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => taskService.list(queryParams),
  });

  const projectsQuery = useQuery({
    queryKey: ['projects', activeWorkspaceId, { archived: false, limit: 100 }],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => projectService.list({ archived: false, limit: 100 }),
  });

  const membersQuery = useQuery({
    queryKey: ['workspace-members', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => workspaceService.listMembers(activeWorkspaceId),
  });

  const moveMutation = useMutation({
    mutationFn: ({ taskId, status, position }) =>
      taskService.updateStatus(taskId, { status, position }),
    onMutate: async ({ taskId, status, position }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (old) => {
        if (!old?.items) return old;
        return {
          ...old,
          items: old.items.map((item) =>
            item._id === taskId ? { ...item, status, position } : item
          ),
        };
      });
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
      addToast({
        title: 'Failed to move task',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const columns = activeWorkspace?.settings?.kanbanColumns?.length
    ? activeWorkspace.settings.kanbanColumns
    : DEFAULT_KANBAN_COLUMNS;

  const tasks = useMemo(() => tasksQuery.data?.items || [], [tasksQuery.data?.items]);

  const tasksByColumn = useMemo(() => {
    const grouped = Object.fromEntries(columns.map((c) => [c.key, []]));
    for (const task of tasks) {
      if (grouped[task.status]) {
        grouped[task.status].push(task);
      }
    }
    for (const key of Object.keys(grouped)) {
      grouped[key].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    }
    return grouped;
  }, [columns, tasks]);

  const handleDragStart = (event) => {
    const dragged = tasks.find((t) => t._id === event.active.id);
    setActiveTask(dragged || null);
  };

  const handleDragEnd = (event) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const draggedTask = tasks.find((t) => t._id === active.id);
    if (!draggedTask) return;

    let targetStatus = null;
    let targetPosition = 0;

    const overData = over.data?.current;
    if (overData?.type === 'column') {
      targetStatus = overData.status;
      targetPosition = (tasksByColumn[targetStatus] || []).length;
    } else {
      const overTask = tasks.find((t) => t._id === over.id);
      if (overTask) {
        targetStatus = overTask.status;
        const colTasks = tasksByColumn[targetStatus] || [];
        const overIdx = colTasks.findIndex((t) => t._id === overTask._id);
        targetPosition = overIdx >= 0 ? overIdx : colTasks.length;
      }
    }

    if (!targetStatus) return;
    if (draggedTask.status === targetStatus && draggedTask.position === targetPosition) {
      return;
    }

    moveMutation.mutate({
      taskId: draggedTask._id,
      status: targetStatus,
      position: targetPosition,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F6FA]">Kanban Board</h1>
          <p className="text-sm text-[#9299AA]">
            Drag and drop tasks across workflow stages — changes persist immediately.
          </p>
        </div>
        <Button
          onClick={() => {
            setCreateStatus('TODO');
            setCreateModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl bg-[#171B25] border border-[#292F3D] p-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Filter board tasks..." />
        <Select
          aria-label="Filter board by project"
          placeholder="All Projects"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          options={(projectsQuery.data?.items || []).map((p) => ({
            value: p._id,
            label: p.name,
          }))}
        />
        <Select
          aria-label="Filter board by priority"
          placeholder="All Priorities"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          options={[
            { value: 'LOW', label: 'Low' },
            { value: 'MEDIUM', label: 'Medium' },
            { value: 'HIGH', label: 'High' },
            { value: 'URGENT', label: 'Urgent' },
          ]}
        />
        <Select
          aria-label="Filter board by assignee"
          placeholder="All Assignees"
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          options={[
            { value: 'me', label: 'Assigned to Me' },
            { value: 'unassigned', label: 'Unassigned' },
            ...(membersQuery.data || [])
              .filter((m) => m.user)
              .map((m) => ({ value: m.user._id, label: m.user.name })),
          ]}
        />
      </div>

      {tasksQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[480px] w-full" />
          ))}
        </div>
      ) : tasksQuery.isError ? (
        <ErrorState
          title="Unable to load Kanban board"
          description={extractErrorMessage(tasksQuery.error)}
          onRetry={tasksQuery.refetch}
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {columns.map((col) => (
              <KanbanColumn
                key={col.key}
                column={col}
                tasks={tasksByColumn[col.key] || []}
                onAddTask={(statusKey) => {
                  setCreateStatus(statusKey);
                  setCreateModalOpen(true);
                }}
                onOpenTask={openTaskDrawer}
              />
            ))}
          </div>

          <DragOverlay>
            {activeTask ? <KanbanCard task={activeTask} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      )}

      <TaskFormModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        defaultStatus={createStatus}
        defaultProjectId={projectFilter}
      />
    </div>
  );
}
