import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Calendar, Edit3, FolderKanban, Plus, RotateCcw, Trash2 } from 'lucide-react';
import ProjectFormModal from '../../components/projects/ProjectFormModal';
import AvatarGroup from '../../components/ui/AvatarGroup';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import SearchInput from '../../components/ui/SearchInput';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import Tabs from '../../components/ui/Tabs';
import { PROJECT_STATUS_META } from '../../constants/enums';
import { useDebounce } from '../../hooks/useDebounce';
import { projectService } from '../../services/project.service';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { formatDate } from '../../utils/date';
import { extractErrorMessage } from '../../utils/format';

export default function ProjectsPage() {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('active');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 260);
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState(null);
  const [projectToDelete, setProjectToDelete] = useState(null);

  const projectsQuery = useQuery({
    queryKey: [
      'projects',
      activeWorkspaceId,
      { archived: tab === 'archived', search: debouncedSearch, status: statusFilter },
    ],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () =>
      projectService.list({
        archived: tab === 'archived' ? 'true' : 'false',
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        limit: 50,
      }),
  });

  const archiveMutation = useMutation({
    mutationFn: ({ id, isArchived }) => projectService.update(id, { isArchived }),
    onSuccess: async (_, vars) => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      addToast({
        title: vars.isArchived ? 'Project archived' : 'Project restored',
        variant: 'info',
      });
    },
    onError: (err) =>
      addToast({ title: 'Action failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => projectService.remove(id),
    onSuccess: async () => {
      setProjectToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      addToast({ title: 'Project deleted', variant: 'success' });
    },
    onError: (err) =>
      addToast({ title: 'Delete failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const projects = projectsQuery.data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F6FA]">Projects</h1>
          <p className="text-sm text-[#9299AA]">
            Track deliverables, team alignment, and milestone progress.
          </p>
        </div>

        <Button
          onClick={() => {
            setProjectToEdit(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl bg-[#171B25] border border-[#292F3D] p-4">
        <Tabs
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { id: 'active', label: 'Active Projects' },
            { id: 'archived', label: 'Archived' },
          ]}
        />
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search projects..."
            className="sm:w-64"
          />
          <Select
            aria-label="Filter projects by status"
            placeholder="All Statuses"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'PLANNING', label: 'Planning' },
              { value: 'ACTIVE', label: 'Active' },
              { value: 'ON_HOLD', label: 'On Hold' },
              { value: 'COMPLETED', label: 'Completed' },
            ]}
          />
        </div>
      </div>

      {projectsQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 w-full" />
          ))}
        </div>
      ) : projectsQuery.isError ? (
        <ErrorState
          title="Could not load projects"
          description={extractErrorMessage(projectsQuery.error)}
          onRetry={projectsQuery.refetch}
        />
      ) : !projects.length ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title={tab === 'archived' ? 'No archived projects' : 'No projects yet'}
          description="Create a project to organize tasks, milestones, and team members."
          action={
            tab === 'active' && (
              <Button
                size="sm"
                onClick={() => {
                  setProjectToEdit(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Create Project
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((project) => {
            const statusMeta = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.ACTIVE;
            const stats = project.stats || { totalTasks: 0, completedTasks: 0, progress: 0 };

            return (
              <Card
                key={project._id}
                className="flex flex-col justify-between hover:border-[#363E52] transition-colors"
              >
                <CardContent className="pt-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: project.color || '#8B7CFF' }}
                        />
                        <Badge>{project.key || 'PRJ'}</Badge>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusMeta.bg} ${statusMeta.text} ${statusMeta.border}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <Link
                        to={`/projects/${project._id}`}
                        className="mt-2.5 block text-base font-semibold text-[#F5F6FA] hover:text-[#8B7CFF] truncate"
                      >
                        {project.name}
                      </Link>
                      <p className="mt-1 text-xs text-[#9299AA] line-clamp-2 min-h-[2rem]">
                        {project.description || 'No project description provided.'}
                      </p>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#9299AA]">
                        {stats.completedTasks}/{stats.totalTasks} tasks completed
                      </span>
                      <span className="font-semibold text-[#F5F6FA]">{stats.progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#11141C] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${stats.progress}%`,
                          backgroundColor: project.color || '#8B7CFF',
                        }}
                      />
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-2 border-t border-[#292F3D]">
                    <div className="flex items-center gap-3">
                      <AvatarGroup users={project.members || []} max={4} size="xs" />
                      {project.dueDate && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#9299AA]">
                          <Calendar className="h-3 w-3" />
                          {formatDate(project.dueDate)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="xs"
                        aria-label={`Edit ${project.name}`}
                        onClick={() => {
                          setProjectToEdit(project);
                          setModalOpen(true);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        aria-label={project.isArchived ? 'Restore project' : 'Archive project'}
                        onClick={() =>
                          archiveMutation.mutate({
                            id: project._id,
                            isArchived: !project.isArchived,
                          })
                        }
                      >
                        {project.isArchived ? (
                          <RotateCcw className="h-3.5 w-3.5" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        aria-label={`Delete ${project.name}`}
                        onClick={() => setProjectToDelete(project)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#F87171]" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ProjectFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setProjectToEdit(null);
        }}
        projectToEdit={projectToEdit}
      />

      <ConfirmDialog
        open={Boolean(projectToDelete)}
        onClose={() => setProjectToDelete(null)}
        onConfirm={() => deleteMutation.mutate(projectToDelete._id)}
        loading={deleteMutation.isPending}
        title="Delete Project"
        description={`Delete "${projectToDelete?.name}" and all tasks inside it? This action is permanent.`}
        confirmText="Delete Project"
      />
    </div>
  );
}
