import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListChecks,
  Plus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import PriorityDistributionChart from '../../components/dashboard/PriorityDistributionChart';
import ProjectCompletionChart from '../../components/dashboard/ProjectCompletionChart';
import StatCard from '../../components/dashboard/StatCard';
import WeeklyProductivityChart from '../../components/dashboard/WeeklyProductivityChart';
import { TaskPriorityBadge, TaskStatusBadge } from '../../components/tasks/TaskBadges';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Skeleton from '../../components/ui/Skeleton';
import { dashboardService } from '../../services/dashboard.service';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { formatDate, formatRelative } from '../../utils/date';
import { extractErrorMessage } from '../../utils/format';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace);
  const setQuickCreateOpen = useUiStore((s) => s.setQuickCreateOpen);
  const openTaskDrawer = useUiStore((s) => s.openTaskDrawer);

  const summaryQuery = useQuery({
    queryKey: ['dashboard', 'summary', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: dashboardService.getSummary,
  });

  const activityQuery = useQuery({
    queryKey: ['dashboard', 'activity', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => dashboardService.getActivity(12),
  });

  if (summaryQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (summaryQuery.isError) {
    return (
      <ErrorState
        title="Failed to load dashboard"
        description={extractErrorMessage(summaryQuery.error)}
        onRetry={summaryQuery.refetch}
      />
    );
  }

  const summary = summaryQuery.data;
  const totals = summary?.totals || {};
  const activities = activityQuery.data || [];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#171B25] via-[#1D2230] to-[#171B25] border border-[#292F3D] p-5 sm:p-6">
        <div>
          <p className="text-xs font-medium text-[#8B7CFF]">
            {activeWorkspace?.name || 'Active Workspace'}
          </p>
          <h1 className="text-2xl font-bold text-[#F5F6FA] mt-0.5">
            Welcome back, {user?.name?.split(' ')[0] || 'there'}
          </h1>
          <p className="text-sm text-[#9299AA] mt-1">
            You have <strong className="text-[#F5F6FA]">{totals.myPendingTasks || 0}</strong>{' '}
            pending assigned tasks and{' '}
            <strong className="text-[#F5F6FA]">{totals.completionRate || 0}%</strong> overall
            completion across this workspace.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link to="/kanban">
            <Button variant="secondary" size="md">
              Open Kanban
            </Button>
          </Link>
          <Button size="md" onClick={() => setQuickCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Quick Create Task
          </Button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Tasks"
          value={totals.totalTasks ?? 0}
          subtitle="All active tasks"
          icon={ListChecks}
        />
        <StatCard
          title="Completed"
          value={totals.completedTasks ?? 0}
          subtitle={`${totals.completionRate ?? 0}% completion`}
          icon={CheckCircle2}
          accentClass="text-[#4ADE80] bg-[#22C55E]/15 border-[#22C55E]/30"
        />
        <StatCard
          title="Pending Tasks"
          value={totals.pendingTasks ?? 0}
          subtitle="Open across board"
          icon={Clock}
          accentClass="text-[#89ACFF] bg-[#5B8CFF]/15 border-[#5B8CFF]/30"
        />
        <StatCard
          title="Overdue"
          value={totals.overdueTasks ?? 0}
          subtitle="Needs attention"
          icon={AlertCircle}
          accentClass="text-[#F87171] bg-[#EF4444]/15 border-[#EF4444]/30"
        />
        <StatCard
          title="Due Today"
          value={totals.todayTasks ?? 0}
          subtitle="Scheduled today"
          icon={CalendarClock}
          accentClass="text-[#FBBF24] bg-[#F59E0B]/15 border-[#F59E0B]/30"
        />
        <StatCard
          title="Active Projects"
          value={totals.activeProjects ?? 0}
          subtitle="In progress & planning"
          icon={FolderKanban}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <WeeklyProductivityChart data={summary?.weeklyProductivity || []} />
        </div>
        <PriorityDistributionChart data={summary?.priorityDistribution || []} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ProjectCompletionChart projects={summary?.projectCompletion || []} />

        {/* Upcoming Deadlines */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Upcoming Deadlines</CardTitle>
              <CardDescription>Due in the next 7 days</CardDescription>
            </div>
            <Link to="/calendar" className="text-xs text-[#8B7CFF] hover:underline">
              Calendar
            </Link>
          </CardHeader>
          <CardContent>
            {!summary?.upcomingDeadlines?.length ? (
              <p className="py-8 text-center text-xs text-[#9299AA]">
                No upcoming deadlines within 7 days.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {summary.upcomingDeadlines.map((t) => (
                  <li key={t._id}>
                    <button
                      type="button"
                      onClick={() => openTaskDrawer(t._id)}
                      className="w-full flex items-center justify-between gap-3 rounded-xl bg-[#11141C] border border-[#292F3D] px-3 py-2.5 text-left hover:border-[#8B7CFF]/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F5F6FA] truncate">{t.title}</p>
                        <p className="text-[11px] text-[#9299AA] mt-0.5">
                          {t.project?.name || 'Workspace Task'} · {formatDate(t.dueDate)}
                        </p>
                      </div>
                      <TaskPriorityBadge priority={t.priority} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Live workspace audit stream</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {!activities.length ? (
              <p className="py-8 text-center text-xs text-[#9299AA]">
                Activity will appear here as your team works.
              </p>
            ) : (
              <ul className="space-y-3">
                {activities.slice(0, 7).map((act) => (
                  <li key={act._id} className="flex items-start gap-2.5">
                    <Avatar name={act.actor?.name} src={act.actor?.avatar} size="xs" />
                    <div className="min-w-0">
                      <p className="text-xs text-[#C5CAD6] leading-snug">{act.summary}</p>
                      <p className="text-[10px] text-[#687083] mt-0.5">
                        {formatRelative(act.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Personal Task Overview */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Personal Task Overview</CardTitle>
            <CardDescription>Tasks currently assigned to you</CardDescription>
          </div>
          <Link to="/tasks" className="text-xs text-[#8B7CFF] hover:underline">
            View all tasks
          </Link>
        </CardHeader>
        <CardContent>
          {!summary?.myTasks?.length ? (
            <EmptyState
              title="Your personal queue is clear"
              description="Create a new task or assign an existing one to see it here."
              action={
                <Button size="sm" onClick={() => setQuickCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create Task
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {summary.myTasks.map((t) => (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => openTaskDrawer(t._id)}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#11141C] border border-[#292F3D] p-3.5 text-left hover:border-[#8B7CFF]/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F5F6FA] truncate">{t.title}</p>
                    <p className="text-xs text-[#9299AA] mt-1">
                      {t.project?.name || 'No project'} · Due {formatDate(t.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <TaskStatusBadge status={t.status} />
                    <TaskPriorityBadge priority={t.priority} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
