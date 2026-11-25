import { useState } from 'react';
import { Check, ChevronsUpDown, Layers, Plus } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authService } from '../../services/auth.service';
import { workspaceService } from '../../services/workspace.service';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { extractErrorMessage } from '../../utils/format';
import Button from '../ui/Button';
import Dropdown, { DropdownItem } from '../ui/Dropdown';
import Input from '../ui/Input';
import LoadingButton from '../ui/LoadingButton';
import Modal from '../ui/Modal';
import Textarea from '../ui/Textarea';

export default function WorkspaceSwitcher({ collapsed = false }) {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const setWorkspaces = useWorkspaceStore((s) => s.setWorkspaces);
  const setActiveWorkspaceId = useWorkspaceStore((s) => s.setActiveWorkspaceId);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const createMutation = useMutation({
    mutationFn: workspaceService.create,
    onSuccess: async (created) => {
      const updated = await workspaceService.list();
      queryClient.setQueryData(['workspaces'], updated);
      setWorkspaces(updated, created._id);
      setActiveWorkspaceId(created._id);
      if (user) {
        setUser({ ...user, activeWorkspace: created._id });
      }
      await queryClient.invalidateQueries();
      setModalOpen(false);
      setName('');
      setDescription('');
      addToast({ title: 'Workspace created', message: created.name, variant: 'success' });
    },
    onError: (err) => {
      addToast({
        title: 'Could not create workspace',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    },
  });

  const handleSwitch = async (workspaceId) => {
    if (String(workspaceId) === String(activeWorkspaceId)) return;
    setActiveWorkspaceId(workspaceId);
    if (user) {
      setUser({ ...user, activeWorkspace: workspaceId });
    }
    try {
      await authService.updateProfile({ activeWorkspace: workspaceId });
      await queryClient.invalidateQueries();
      addToast({ title: 'Switched workspace', variant: 'info' });
    } catch (err) {
      addToast({
        title: 'Workspace switch error',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    }
  };

  return (
    <>
      <Dropdown
        align="left"
        className="w-64"
        trigger={
          <button
            type="button"
            aria-label="Switch workspace"
            className="w-full flex items-center justify-between gap-2 rounded-xl bg-[#171B25] border border-[#292F3D] px-2.5 py-2 text-left hover:border-[#8B7CFF]/50 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-[#8B7CFF] to-[#5B8CFF] flex items-center justify-center text-xs font-bold text-[#0B0D12] shrink-0">
                {activeWorkspace?.name?.[0]?.toUpperCase() || <Layers className="h-4 w-4" />}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F5F6FA] truncate">
                    {activeWorkspace?.name || 'Select Workspace'}
                  </p>
                  <p className="text-[11px] text-[#9299AA] truncate">
                    {activeWorkspace?.role || 'Member'}
                  </p>
                </div>
              )}
            </div>
            {!collapsed && <ChevronsUpDown className="h-3.5 w-3.5 text-[#9299AA] shrink-0" />}
          </button>
        }
      >
        <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#687083]">
          Workspaces
        </div>
        {workspaces.map((ws) => {
          const isCurrent = String(ws._id) === String(activeWorkspaceId);
          return (
            <DropdownItem
              key={ws._id}
              onClick={() => handleSwitch(ws._id)}
              icon={
                isCurrent ? (
                  <Check className="h-4 w-4 text-[#8B7CFF]" />
                ) : (
                  <span className="h-4 w-4 inline-block" />
                )
              }
            >
              <span className="flex items-center justify-between gap-2 w-full">
                <span className="truncate">{ws.name}</span>
                <span className="text-[10px] text-[#9299AA]">{ws.role}</span>
              </span>
            </DropdownItem>
          );
        })}
        <div className="my-1 border-t border-[#292F3D]" />
        <DropdownItem
          icon={<Plus className="h-4 w-4 text-[#8B7CFF]" />}
          onClick={() => setModalOpen(true)}
        >
          New Workspace
        </DropdownItem>
      </Dropdown>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Workspace"
        description="Workspaces isolate projects, tasks, members, and analytics."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <LoadingButton
              loading={createMutation.isPending}
              disabled={!name.trim()}
              onClick={() =>
                createMutation.mutate({ name: name.trim(), description: description.trim() })
              }
            >
              Create Workspace
            </LoadingButton>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Workspace Name"
            placeholder="e.g. Engineering Hub"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Textarea
            label="Description"
            placeholder="Optional description of this workspace"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </Modal>
    </>
  );
}
