import { useMemo, useState } from 'react';
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { TaskPriorityBadge, TaskStatusBadge } from '../../components/tasks/TaskBadges';
import TaskFormModal from '../../components/tasks/TaskFormModal';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import Tabs from '../../components/ui/Tabs';
import { TASK_PRIORITY_META } from '../../constants/enums';
import { projectService } from '../../services/project.service';
import { taskService } from '../../services/task.service';
import { calendarService } from '../../services/workspaceExtras.service';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { toDate } from '../../utils/date';
import { extractErrorMessage } from '../../utils/format';

export default function CalendarPage() {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const openTaskDrawer = useUiStore((s) => s.openTaskDrawer);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [view, setView] = useState('month'); // month | week | agenda
  const [cursorDate, setCursorDate] = useState(new Date());
  const [projectFilter, setProjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [dragTaskId, setDragTaskId] = useState(null);
  const [createDueDate, setCreateDueDate] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const range = useMemo(() => {
    if (view === 'month') {
      const mStart = startOfMonth(cursorDate);
      const mEnd = endOfMonth(cursorDate);
      return {
        start: startOfWeek(mStart, { weekStartsOn: 1 }),
        end: endOfWeek(mEnd, { weekStartsOn: 1 }),
      };
    }
    if (view === 'week') {
      return {
        start: startOfWeek(cursorDate, { weekStartsOn: 1 }),
        end: endOfWeek(cursorDate, { weekStartsOn: 1 }),
      };
    }
    const dayStart = new Date(cursorDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(cursorDate);
    dayEnd.setHours(23, 59, 59, 999);
    return { start: dayStart, end: dayEnd };
  }, [view, cursorDate]);

  const eventsQuery = useQuery({
    queryKey: [
      'calendar',
      activeWorkspaceId,
      {
        startDate: range.start.toISOString(),
        endDate: range.end.toISOString(),
        projectId: projectFilter,
        priority: priorityFilter,
      },
    ],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () =>
      calendarService.getEvents({
        startDate: range.start.toISOString(),
        endDate: range.end.toISOString(),
        ...(projectFilter ? { projectId: projectFilter } : {}),
        ...(priorityFilter ? { priority: priorityFilter } : {}),
      }),
  });

  const projectsQuery = useQuery({
    queryKey: ['projects', activeWorkspaceId, { archived: false, limit: 100 }],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => projectService.list({ archived: false, limit: 100 }),
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ taskId, dueDate }) => taskService.update(taskId, { dueDate }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['calendar'] }),
        queryClient.invalidateQueries({ queryKey: ['tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      addToast({ title: 'Task rescheduled', variant: 'success' });
    },
    onError: (err) =>
      addToast({ title: 'Reschedule failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const days = useMemo(() => {
    const arr = [];
    let current = new Date(range.start);
    while (current <= range.end) {
      arr.push(new Date(current));
      current = addDays(current, 1);
    }
    return arr;
  }, [range]);

  const events = eventsQuery.data || [];

  const handleNavigate = (dir) => {
    if (view === 'month') {
      setCursorDate((d) => (dir > 0 ? addMonths(d, 1) : subMonths(d, 1)));
    } else if (view === 'week') {
      setCursorDate((d) => (dir > 0 ? addWeeks(d, 1) : subWeeks(d, 1)));
    } else {
      setCursorDate((d) => addDays(d, dir));
    }
  };

  const handleDropOnDay = (day) => {
    if (!dragTaskId) return;
    rescheduleMutation.mutate({
      taskId: dragTaskId,
      dueDate: format(day, 'yyyy-MM-dd'),
    });
    setDragTaskId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F6FA]">Calendar</h1>
          <p className="text-sm text-[#9299AA]">
            Track deadlines and drag tasks onto new dates to reschedule.
          </p>
        </div>

        <Button
          onClick={() => {
            setCreateDueDate(format(cursorDate, 'yyyy-MM-dd'));
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Schedule Task
        </Button>
      </div>

      {/* Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl bg-[#171B25] border border-[#292F3D] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              aria-label="Previous period"
              onClick={() => handleNavigate(-1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setCursorDate(new Date())}>
              Today
            </Button>
            <Button
              variant="secondary"
              size="sm"
              aria-label="Next period"
              onClick={() => handleNavigate(1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <h2 className="text-base font-semibold text-[#F5F6FA]">
            {view === 'agenda'
              ? format(cursorDate, 'EEEE, MMM d, yyyy')
              : format(cursorDate, 'MMMM yyyy')}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Tabs
            activeTab={view}
            onChange={setView}
            tabs={[
              { id: 'month', label: 'Month' },
              { id: 'week', label: 'Week' },
              { id: 'agenda', label: 'Agenda' },
            ]}
          />
          <Select
            aria-label="Filter calendar by project"
            placeholder="All Projects"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            options={(projectsQuery.data?.items || []).map((p) => ({
              value: p._id,
              label: p.name,
            }))}
          />
          <Select
            aria-label="Filter calendar by priority"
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
        </div>
      </div>

      {eventsQuery.isLoading ? (
        <Skeleton className="h-[520px] w-full" />
      ) : eventsQuery.isError ? (
        <ErrorState
          title="Could not load calendar events"
          description={extractErrorMessage(eventsQuery.error)}
          onRetry={eventsQuery.refetch}
        />
      ) : view === 'agenda' ? (
        <div className="rounded-2xl bg-[#171B25] border border-[#292F3D] p-5 space-y-3">
          {!events.length ? (
            <EmptyState
              title="No tasks scheduled for this day"
              description="Click Schedule Task to assign a deadline on this date."
            />
          ) : (
            events.map((task) => (
              <button
                key={task._id}
                type="button"
                onClick={() => openTaskDrawer(task._id)}
                className="w-full flex items-center justify-between gap-3 rounded-xl bg-[#11141C] border border-[#292F3D] px-4 py-3 text-left hover:border-[#8B7CFF]/50"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F5F6FA] truncate">{task.title}</p>
                  <p className="text-xs text-[#9299AA]">
                    {task.project?.name || 'Workspace Task'} · {task.assignee?.name || 'Unassigned'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <TaskStatusBadge status={task.status} />
                  <TaskPriorityBadge priority={task.priority} />
                </div>
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#171B25] border border-[#292F3D] overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[#292F3D] bg-[#11141C]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div
                key={d}
                className="py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-[#9299AA]"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[#292F3D]">
            {days.map((day) => {
              const dayEvents = events.filter((ev) => {
                const target = toDate(ev.dueDate || ev.startDate);
                return target ? isSameDay(target, day) : false;
              });
              const isTodayCell = isSameDay(day, new Date());
              const inCurrentMonth = view === 'week' || isSameMonth(day, cursorDate);

              return (
                <div
                  key={day.toISOString()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnDay(day)}
                  className={`min-h-[120px] p-2 flex flex-col gap-1.5 transition-colors ${
                    inCurrentMonth ? 'bg-[#171B25]' : 'bg-[#11141C]/70 opacity-60'
                  } hover:bg-[#1D2230]/50`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-semibold h-6 w-6 rounded-full flex items-center justify-center ${
                        isTodayCell ? 'bg-[#8B7CFF] text-[#0B0D12]' : 'text-[#C5CAD6]'
                      }`}
                    >
                      {format(day, 'd')}
                    </span>
                    <button
                      type="button"
                      aria-label={`Add task for ${format(day, 'MMM d')}`}
                      onClick={() => {
                        setCreateDueDate(format(day, 'yyyy-MM-dd'));
                        setCreateOpen(true);
                      }}
                      className="opacity-60 hover:opacity-100 text-[#9299AA] hover:text-[#8B7CFF]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1 overflow-y-auto max-h-24">
                    {dayEvents.map((ev) => {
                      const pMeta = TASK_PRIORITY_META[ev.priority] || TASK_PRIORITY_META.MEDIUM;
                      return (
                        <button
                          key={ev._id}
                          type="button"
                          draggable
                          onDragStart={() => setDragTaskId(ev._id)}
                          onClick={() => openTaskDrawer(ev._id)}
                          className="w-full text-left rounded-md px-2 py-1 text-[11px] font-medium bg-[#1D2230] border border-[#292F3D] hover:border-[#8B7CFF]/60 flex items-center gap-1.5 truncate"
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: pMeta.color }}
                          />
                          <span className="truncate text-[#F5F6FA]">{ev.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <TaskFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultDueDate={createDueDate}
        defaultProjectId={projectFilter}
      />
    </div>
  );
}
