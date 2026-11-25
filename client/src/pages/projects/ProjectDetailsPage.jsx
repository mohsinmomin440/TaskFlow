import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Edit3, Plus } from 'lucide-react';
import ProjectFormModal from '../../components/projects/ProjectFormModal';
import { TaskPriorityBadge, TaskStatusBadge } from '../../components/tasks/TaskBadges';
import TaskFormModal from '../../components/tasks/TaskFormModal';
import Avatar from '../../components/ui/Avatar';
import AvatarGroup from '../../components/ui/AvatarGroup';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Skeleton from '../../components/ui/Skeleton';
import { projectService } from '../../services/project.service';
import { taskService } from '../../services/task.service';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { formatDate, formatRelative } from '../../utils/date';
import { extractErrorMessage } from '../../utils/format';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const openTaskDrawer = useUiStore((s) => s.openTaskDrawer);
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const projectQuery = useQuery({
    queryKey: ['project', id],
    enabled: Boolean(id && activeWorkspaceId),
    queryFn: () => projectService.getById(id),
  });

  const tasksQuery = useQuery({
    queryKey: ['tasks', activeWorkspaceId, { projectId: id, limit: 100 }],
    enabled: Boolean(id && activeWorkspaceId),
    queryFn: () => taskService.list({ projectId: id, limit: 100 }),
  });

  if (projectQuery.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (projectQuery.isError || !projectQuery.data) {
    return (
      <ErrorState
        title="Unable to load project"
        description={extractErrorMessage(projectQuery.error)}
        onRetry={projectQuery.refetch}
      />
    );
  }

  const project = projectQuery.data;
  const tasks = tasksQuery.data?.items || [];
  const stats = project.stats || { totalTasks: 0, completedTasks: 0, overdueTasks: 0, progress: 0 };

  return (
    <div className="space-y-6">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-xs text-[#9299AA] hover:text-[#F5F6FA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Projects
      </Link>

      <Card className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="h-3.5 w-3.5 rounded-full"
                style={{ backgroundColor: project.color || '#8B7CFF' }}
              />
              <Badge>{project.key || 'PRJ'}</Badge>
              <Badge variant="primary">{project.status}</Badge>
            </div>
            <h1 className="text-2xl font-bold text-[#F5F6FA]">{project.name}</h1>
            <p className="text-sm text-[#9299AA] max-w-2xl">
              {project.description || 'No description provided.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button variant="secondary" onClick={() => setEditProjectOpen(true)}>
              <Edit3 className="h-4 w-4" />
              Edit Project
            </Button>
            <Button onClick={() => setTaskModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Task
            </Button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-4 gap-4 pt-5 border-t border-[#292F3D]">
          <div>
            <p className="text-xs text-[#9299AA]">Progress</p>
            <p className="text-lg font-bold text-[#F5F6FA] mt-0.5">{stats.progress}%</p>
            <div className="mt-2 h-1.5 rounded-full bg-[#11141C] overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${stats.progress}%`, backgroundColor: project.color || '#8B7CFF' }}
              />
            </div>
          </div>
          <div>
            <p className="text-xs text-[#9299AA]">Tasks</p>
            <p className="text-lg font-bold text-[#F5F6FA] mt-0.5">
              {stats.completedTasks}/{stats.totalTasks} completed
            </p>
            <p className="text-xs text-[#687083]">{stats.overdueTasks || 0} overdue</p>
          </div>
          <div>
            <p className="text-xs text-[#9299AA]">Timeline</p>
            <p className="text-sm font-medium text-[#F5F6FA] mt-1 inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#8B7CFF]" />
              {formatDate(project.startDate)} → {formatDate(project.dueDate)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9299AA] mb-1.5">Team ({project.members?.length || 0})</p>
            <AvatarGroup users={project.members || []} max={5} size="sm" />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Project Tasks ({tasks.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {!tasks.length ? (
              <EmptyState
                title="No tasks in this project"
                description="Add a task directly to start tracking progress."
                action={
                  <Button size="sm" onClick={() => setTaskModalOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Add Project Task
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {tasks.map((task) => (
                  <button
                    key={task._id}
                    type="button"
                    onClick={() => openTaskDrawer(task._id)}
                    className="w-full flex items-center justify-between gap-3 rounded-xl bg-[#11141C] border border-[#292F3D] px-4 py-3 text-left hover:border-[#8B7CFF]/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F5F6FA] truncate">{task.title}</p>
                      <p className="text-xs text-[#9299AA] mt-0.5">
                        {task.assignee?.name || 'Unassigned'} · Due {formatDate(task.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <TaskStatusBadge status={task.status} />
                      <TaskPriorityBadge priority={task.priority} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {!project.activities?.length ? (
              <p className="text-xs text-[#9299AA]">No recent project activity.</p>
            ) : (
              <ul className="space-y-3">
                {project.activities.map((act) => (
                  <li key={act._id} className="flex items-start gap-2.5">
                    <Avatar name={act.actor?.name} src={act.actor?.avatar} size="xs" />
                    <div className="min-w-0">
                      <p className="text-xs text-[#C5CAD6]">{act.summary}</p>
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

      <ProjectFormModal
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        projectToEdit={project}
      />

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        defaultProjectId={project._id}
      />
    </div>
  );
}
