import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  CheckSquare,
  Edit3,
  MessageSquare,
  Paperclip,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { TaskPriorityBadge, TaskStatusBadge } from '../../components/tasks/TaskBadges';
import TaskFormModal from '../../components/tasks/TaskFormModal';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Pagination from '../../components/ui/Pagination';
import SearchInput from '../../components/ui/SearchInput';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../../components/ui/Table';
import Tabs from '../../components/ui/Tabs';
import { useDebounce } from '../../hooks/useDebounce';
import { projectService } from '../../services/project.service';
import { taskService } from '../../services/task.service';
import { workspaceService } from '../../services/workspace.service';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { formatDate, isOverdue } from '../../utils/date';
import { extractErrorMessage } from '../../utils/format';

export default function TasksPage() {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const openTaskDrawer = useUiStore((s) => s.openTaskDrawer);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [viewScope, setViewScope] = useState('all'); // all | mine | archived
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 280);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const queryParams = {
    page,
    limit: 15,
    sortBy,
    sortOrder,
    archived: viewScope === 'archived' ? 'true' : 'false',
    ...(viewScope === 'mine' ? { assignee: 'me' } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(priorityFilter ? { priority: priorityFilter } : {}),
    ...(projectFilter ? { projectId: projectFilter } : {}),
  };

  const tasksQuery = useQuery({
    queryKey: ['tasks', activeWorkspaceId, queryParams],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => taskService.list(queryParams),
  });

  const projectsQuery = useQuery({
    queryKey: ['projects', activeWorkspaceId, { archived: false, limit: 100 }],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => projectService.list({ archived: false, limit: 100 }),
  });

  useQuery({
    queryKey: ['workspace-members', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => workspaceService.listMembers(activeWorkspaceId),
  });

  const bulkMutation = useMutation({
    mutationFn: taskService.bulk,
    onSuccess: async () => {
      setSelectedIds([]);
      setConfirmBulkDelete(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['analytics'] }),
      ]);
      addToast({ title: 'Bulk update applied', variant: 'success' });
    },
    onError: (err) => {
      addToast({
        title: 'Bulk action failed',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    },
  });

  const tasks = tasksQuery.data?.items || [];
  const meta = tasksQuery.data?.meta || {};
  const projects = projectsQuery.data?.items || [];

  const allSelected = tasks.length > 0 && tasks.every((t) => selectedIds.includes(t._id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(tasks.map((t) => t._id));
    }
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F6FA]">Tasks</h1>
          <p className="text-sm text-[#9299AA]">
            Filter, sort, and manage tasks across your active workspace.
          </p>
        </div>

        <Button
          onClick={() => {
            setTaskToEdit(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Task
        </Button>
      </div>

      {/* Tabs + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl bg-[#171B25] border border-[#292F3D] p-4">
        <Tabs
          activeTab={viewScope}
          onChange={(tab) => {
            setViewScope(tab);
            setPage(1);
            setSelectedIds([]);
          }}
          tabs={[
            { id: 'all', label: 'All Tasks' },
            { id: 'mine', label: 'Assigned to Me' },
            { id: 'archived', label: 'Archived' },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 flex-1 lg:max-w-4xl">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search title or tags..."
          />
          <Select
            aria-label="Filter by status"
            placeholder="All Statuses"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'TODO', label: 'To Do' },
              { value: 'IN_PROGRESS', label: 'In Progress' },
              { value: 'IN_REVIEW', label: 'In Review' },
              { value: 'COMPLETED', label: 'Completed' },
            ]}
          />
          <Select
            aria-label="Filter by priority"
            placeholder="All Priorities"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'LOW', label: 'Low' },
              { value: 'MEDIUM', label: 'Medium' },
              { value: 'HIGH', label: 'High' },
              { value: 'URGENT', label: 'Urgent' },
            ]}
          />
          <Select
            aria-label="Filter by project"
            placeholder="All Projects"
            value={projectFilter}
            onChange={(e) => {
              setProjectFilter(e.target.value);
              setPage(1);
            }}
            options={projects.map((p) => ({ value: p._id, label: p.name }))}
          />
          <Select
            aria-label="Sort tasks"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(dir);
            }}
            options={[
              { value: 'createdAt:desc', label: 'Newest First' },
              { value: 'dueDate:asc', label: 'Due Date (Soonest)' },
              { value: 'updatedAt:desc', label: 'Recently Updated' },
              { value: 'title:asc', label: 'Title (A-Z)' },
            ]}
          />
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#8B7CFF]/10 border border-[#8B7CFF]/35 px-4 py-2.5">
          <span className="text-xs font-semibold text-[#F5F6FA]">
            {selectedIds.length} task(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="xs"
              variant="secondary"
              onClick={() =>
                bulkMutation.mutate({
                  taskIds: selectedIds,
                  action: 'UPDATE_STATUS',
                  status: 'COMPLETED',
                })
              }
            >
              Mark Completed
            </Button>
            <Button
              size="xs"
              variant="secondary"
              onClick={() =>
                bulkMutation.mutate({
                  taskIds: selectedIds,
                  action: viewScope === 'archived' ? 'RESTORE' : 'ARCHIVE',
                })
              }
            >
              {viewScope === 'archived' ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </>
              ) : (
                <>
                  <Archive className="h-3.5 w-3.5" />
                  Archive
                </>
              )}
            </Button>
            <Button size="xs" variant="danger" onClick={() => setConfirmBulkDelete(true)}>
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      )}

      {/* Task List */}
      {tasksQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-14 w-full" />
          ))}
        </div>
      ) : tasksQuery.isError ? (
        <ErrorState
          title="Unable to load tasks"
          description={extractErrorMessage(tasksQuery.error)}
          onRetry={tasksQuery.refetch}
        />
      ) : !tasks.length ? (
        <EmptyState
          icon={<CheckSquare className="h-6 w-6" />}
          title="No tasks match your view"
          description={
            viewScope === 'archived'
              ? 'Archived tasks will appear here.'
              : 'Create your first task or adjust the active filters.'
          }
          action={
            viewScope !== 'archived' && (
              <Button
                size="sm"
                onClick={() => {
                  setTaskToEdit(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Create Task
              </Button>
            )
          }
        />
      ) : (
        <>
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell className="w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all tasks"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-[#363E52] bg-[#11141C] accent-[#8B7CFF]"
                  />
                </TableHeaderCell>
                <TableHeaderCell>Task</TableHeaderCell>
                <TableHeaderCell>Project</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Priority</TableHeaderCell>
                <TableHeaderCell>Assignee</TableHeaderCell>
                <TableHeaderCell>Due Date</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {tasks.map((task) => {
                const overdue = isOverdue(task.dueDate, task.status);
                return (
                  <TableRow key={task._id} onClick={() => openTaskDrawer(task._id)}>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${task.title}`}
                        checked={selectedIds.includes(task._id)}
                        onChange={() => toggleOne(task._id)}
                        className="rounded border-[#363E52] bg-[#11141C] accent-[#8B7CFF]"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <p className="font-medium text-[#F5F6FA]">{task.title}</p>
                        <div className="flex items-center gap-3 text-[11px] text-[#9299AA]">
                          {task.subtasks?.length > 0 && (
                            <span>
                              Subtasks {task.subtasks.filter((s) => s.completed).length}/
                              {task.subtasks.length}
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
                      </div>
                    </TableCell>
                    <TableCell>
                      {task.project ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#C5CAD6]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: task.project.color || '#8B7CFF' }}
                          />
                          {task.project.name}
                        </span>
                      ) : (
                        <span className="text-xs text-[#687083]">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <TaskStatusBadge status={task.status} />
                    </TableCell>
                    <TableCell>
                      <TaskPriorityBadge priority={task.priority} />
                    </TableCell>
                    <TableCell>
                      {task.assignee ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={task.assignee.name} src={task.assignee.avatar} size="xs" />
                          <span className="text-xs text-[#C5CAD6] truncate max-w-[110px]">
                            {task.assignee.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-[#687083]">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`text-xs ${overdue ? 'text-[#F87171] font-medium' : 'text-[#C5CAD6]'}`}
                      >
                        {formatDate(task.dueDate)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="xs"
                        aria-label={`Edit ${task.title}`}
                        onClick={() => {
                          setTaskToEdit(task);
                          setModalOpen(true);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <Pagination
            page={meta.page || 1}
            totalPages={meta.totalPages || 1}
            total={meta.total || tasks.length}
            onPageChange={setPage}
          />
        </>
      )}

      <TaskFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setTaskToEdit(null);
        }}
        taskToEdit={taskToEdit}
      />

      <ConfirmDialog
        open={confirmBulkDelete}
        onClose={() => setConfirmBulkDelete(false)}
        onConfirm={() => bulkMutation.mutate({ taskIds: selectedIds, action: 'DELETE' })}
        loading={bulkMutation.isPending}
        title="Delete Selected Tasks"
        description={`Permanently delete ${selectedIds.length} selected task(s)?`}
        confirmText="Delete Tasks"
      />
    </div>
  );
}
