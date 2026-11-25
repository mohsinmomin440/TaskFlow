import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Input from '../../components/ui/Input';
import LoadingButton from '../../components/ui/LoadingButton';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import Textarea from '../../components/ui/Textarea';
import { DEFAULT_KANBAN_COLUMNS } from '../../constants/enums';
import { usePermissions } from '../../hooks/usePermissions';
import { workspaceService } from '../../services/workspace.service';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { extractErrorMessage } from '../../utils/format';

export default function WorkspaceSettingsPage() {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const setWorkspaces = useWorkspaceStore((s) => s.setWorkspaces);
  const { canDeleteWorkspace } = usePermissions();
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [defaultTaskPriority, setDefaultTaskPriority] = useState('MEDIUM');
  const [allowMemberInvites, setAllowMemberInvites] = useState(false);
  const [kanbanColumns, setKanbanColumns] = useState(DEFAULT_KANBAN_COLUMNS);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const wsQuery = useQuery({
    queryKey: ['workspace', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => workspaceService.getById(activeWorkspaceId),
  });

  useEffect(() => {
    if (!wsQuery.data) return;
    setName(wsQuery.data.name || '');
    setDescription(wsQuery.data.description || '');
    setDefaultTaskPriority(wsQuery.data.settings?.defaultTaskPriority || 'MEDIUM');
    setAllowMemberInvites(Boolean(wsQuery.data.settings?.allowMemberInvites));
    setKanbanColumns(
      wsQuery.data.settings?.kanbanColumns?.length
        ? wsQuery.data.settings.kanbanColumns
        : DEFAULT_KANBAN_COLUMNS
    );
  }, [wsQuery.data]);

  const updateMutation = useMutation({
    mutationFn: (payload) => workspaceService.update(activeWorkspaceId, payload),
    onSuccess: async () => {
      const list = await workspaceService.list();
      setWorkspaces(list, activeWorkspaceId);
      await queryClient.invalidateQueries({ queryKey: ['workspace', activeWorkspaceId] });
      addToast({ title: 'Workspace settings updated', variant: 'success' });
    },
    onError: (err) =>
      addToast({ title: 'Update failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => workspaceService.remove(activeWorkspaceId),
    onSuccess: async () => {
      setDeleteConfirmOpen(false);
      const list = await workspaceService.list();
      queryClient.setQueryData(['workspaces'], list);
      setWorkspaces(list);
      await queryClient.invalidateQueries();
      addToast({ title: 'Workspace deleted', variant: 'info' });
      navigate('/dashboard', { replace: true });
    },
    onError: (err) =>
      addToast({ title: 'Delete failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  if (wsQuery.isLoading) {
    return <Skeleton className="h-96 w-full max-w-3xl" />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F5F6FA]">Workspace Settings</h1>
        <p className="text-sm text-[#9299AA]">
          Configure workspace metadata, member invite policy, and Kanban board columns.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>General & Workflow Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input label="Workspace Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Default Task Priority"
              value={defaultTaskPriority}
              onChange={(e) => setDefaultTaskPriority(e.target.value)}
              options={[
                { value: 'LOW', label: 'Low' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'HIGH', label: 'High' },
                { value: 'URGENT', label: 'Urgent' },
              ]}
            />
            <div className="flex items-end">
              <label className="w-full h-10 flex items-center justify-between rounded-lg bg-[#11141C] border border-[#292F3D] px-3 text-sm cursor-pointer">
                <span>Allow members to invite</span>
                <input
                  type="checkbox"
                  checked={allowMemberInvites}
                  onChange={(e) => setAllowMemberInvites(e.target.checked)}
                  className="accent-[#8B7CFF] h-4 w-4"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#292F3D]">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9299AA]">
              Kanban Column Labels & WIP Limits
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {kanbanColumns.map((col, idx) => (
                <div
                  key={col.key}
                  className="rounded-xl bg-[#11141C] border border-[#292F3D] p-3 space-y-2"
                >
                  <p className="text-[11px] font-semibold text-[#8B7CFF]">{col.key}</p>
                  <Input
                    label="Column Label"
                    value={col.label}
                    onChange={(e) => {
                      const next = [...kanbanColumns];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setKanbanColumns(next);
                    }}
                  />
                  <Input
                    label="WIP Limit (optional)"
                    type="number"
                    min={1}
                    max={200}
                    placeholder="Unlimited"
                    value={col.wipLimit ?? ''}
                    onChange={(e) => {
                      const next = [...kanbanColumns];
                      next[idx] = {
                        ...next[idx],
                        wipLimit: e.target.value ? Number(e.target.value) : null,
                      };
                      setKanbanColumns(next);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <LoadingButton
              loading={updateMutation.isPending}
              onClick={() =>
                updateMutation.mutate({
                  name: name.trim(),
                  description: description.trim(),
                  settings: {
                    defaultTaskPriority,
                    allowMemberInvites,
                    kanbanColumns,
                  },
                })
              }
            >
              Save Workspace Settings
            </LoadingButton>
          </div>
        </CardContent>
      </Card>

      {canDeleteWorkspace && (
        <Card className="border-[#EF4444]/35 bg-[#EF4444]/5">
          <CardHeader>
            <div>
              <CardTitle className="text-[#F87171]">Danger Zone</CardTitle>
              <CardDescription>
                Deleting this workspace permanently removes all projects, tasks, comments, and
                files.
              </CardDescription>
            </div>
            <Button variant="dangerSolid" onClick={() => setDeleteConfirmOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Delete Workspace
            </Button>
          </CardHeader>
        </Card>
      )}

      <ConfirmDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        loading={deleteMutation.isPending}
        title="Delete Workspace"
        description={`Permanently delete "${name}" and all associated data? This cannot be undone.`}
        confirmText="Delete Permanently"
      />
    </div>
  );
}
