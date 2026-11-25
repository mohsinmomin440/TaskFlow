import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, MailPlus, Trash2, UserCheck, UserX, Users } from 'lucide-react';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Input from '../../components/ui/Input';
import LoadingButton from '../../components/ui/LoadingButton';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import { usePermissions } from '../../hooks/usePermissions';
import { workspaceService } from '../../services/workspace.service';
import { analyticsService } from '../../services/workspaceExtras.service';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { formatDate } from '../../utils/date';
import { extractErrorMessage } from '../../utils/format';

export default function TeamPage() {
  const user = useAuthStore((s) => s.user);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const { isOwner, isAdminOrOwner, canInviteMembers } = usePermissions();
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');
  const [latestInviteToken, setLatestInviteToken] = useState('');
  const [memberToRemove, setMemberToRemove] = useState(null);

  const membersQuery = useQuery({
    queryKey: ['workspace-members', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => workspaceService.listMembers(activeWorkspaceId),
  });

  const workloadQuery = useQuery({
    queryKey: ['analytics', 'workload', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => analyticsService.getWorkload(),
  });

  const workspaceInvitesQuery = useQuery({
    queryKey: ['workspace-invitations', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId && isAdminOrOwner),
    queryFn: () => workspaceService.listWorkspaceInvitations(activeWorkspaceId),
  });

  const myInvitesQuery = useQuery({
    queryKey: ['my-invitations'],
    queryFn: workspaceService.listMyInvitations,
  });

  const inviteMutation = useMutation({
    mutationFn: (payload) => workspaceService.inviteMember(activeWorkspaceId, payload),
    onSuccess: async (data) => {
      setInviteEmail('');
      if (data?.inviteToken) {
        setLatestInviteToken(data.inviteToken);
      }
      await queryClient.invalidateQueries({
        queryKey: ['workspace-invitations', activeWorkspaceId],
      });
      addToast({ title: 'Invitation sent', variant: 'success' });
    },
    onError: (err) =>
      addToast({ title: 'Invite failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ memberId, role }) =>
      workspaceService.updateMemberRole(activeWorkspaceId, memberId, role),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['workspace-members', activeWorkspaceId] });
      addToast({ title: 'Member role updated', variant: 'success' });
    },
    onError: (err) =>
      addToast({
        title: 'Role update failed',
        message: extractErrorMessage(err),
        variant: 'error',
      }),
  });

  const removeMemberMutation = useMutation({
    mutationFn: (memberId) => workspaceService.removeMember(activeWorkspaceId, memberId),
    onSuccess: async () => {
      setMemberToRemove(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['workspace-members', activeWorkspaceId] }),
        queryClient.invalidateQueries({ queryKey: ['analytics'] }),
      ]);
      addToast({ title: 'Member removed', variant: 'info' });
    },
    onError: (err) =>
      addToast({ title: 'Removal failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const revokeInviteMutation = useMutation({
    mutationFn: (invId) => workspaceService.revokeInvitation(activeWorkspaceId, invId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['workspace-invitations', activeWorkspaceId] }),
  });

  const members = membersQuery.data || [];
  const workloadByUser = new Map((workloadQuery.data || []).map((w) => [w.userId, w]));
  const workspaceInvites = workspaceInvitesQuery.data || [];
  const myInvites = myInvitesQuery.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F6FA]">Team & Collaboration</h1>
          <p className="text-sm text-[#9299AA]">
            Manage workspace roles, invitations, and live member workload.
          </p>
        </div>

        {canInviteMembers && (
          <Button
            onClick={() => {
              setLatestInviteToken('');
              setInviteOpen(true);
            }}
          >
            <MailPlus className="h-4 w-4" />
            Invite Member
          </Button>
        )}
      </div>

      {/* Incoming invitations for current user */}
      {myInvites.length > 0 && (
        <Card className="border-[#8B7CFF]/40 bg-[#8B7CFF]/5">
          <CardHeader>
            <CardTitle>Your Pending Workspace Invitations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {myInvites.map((inv) => (
              <div
                key={inv._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#171B25] border border-[#292F3D] px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#F5F6FA]">
                    {inv.workspace?.name} ({inv.role})
                  </p>
                  <p className="text-xs text-[#9299AA]">
                    Invited by {inv.invitedBy?.name} · Expires {formatDate(inv.expiresAt)}
                  </p>
                </div>
                <Badge variant="primary">Open invite link from email</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Members Directory */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Workspace Members ({members.length})</CardTitle>
            <CardDescription>Assigned workload and role permissions</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {membersQuery.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : membersQuery.isError ? (
            <ErrorState
              title="Could not load team members"
              description={extractErrorMessage(membersQuery.error)}
              onRetry={membersQuery.refetch}
            />
          ) : !members.length ? (
            <EmptyState icon={<Users className="h-6 w-6" />} title="No members yet" />
          ) : (
            <div className="space-y-3">
              {members.map((m) => {
                const isSelf = String(m.user?._id) === String(user?._id);
                const wl = workloadByUser.get(String(m.user?._id));

                return (
                  <div
                    key={m._id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl bg-[#11141C] border border-[#292F3D] p-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={m.user?.name} src={m.user?.avatar} size="md" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-[#F5F6FA] truncate">
                            {m.user?.name}
                          </p>
                          {isSelf && <Badge variant="primary">You</Badge>}
                          <Badge
                            variant={
                              m.role === 'OWNER'
                                ? 'primary'
                                : m.role === 'ADMIN'
                                  ? 'secondary'
                                  : 'default'
                            }
                          >
                            {m.role}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#9299AA] truncate">
                          {m.user?.email} {m.user?.jobTitle ? `· ${m.user.jobTitle}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      {wl && (
                        <div className="flex items-center gap-3 text-xs text-[#9299AA]">
                          <span>
                            Assigned: <strong className="text-[#F5F6FA]">{wl.assignedTasks}</strong>
                          </span>
                          <span>
                            Completed:{' '}
                            <strong className="text-[#4ADE80]">{wl.completedTasks}</strong>
                          </span>
                          <span>
                            Overdue: <strong className="text-[#F87171]">{wl.overdueTasks}</strong>
                          </span>
                        </div>
                      )}

                      {isOwner && !isSelf && (
                        <div className="w-32">
                          <Select
                            aria-label={`Role for ${m.user?.name}`}
                            value={m.role}
                            onChange={(e) =>
                              updateRoleMutation.mutate({
                                memberId: m._id,
                                role: e.target.value,
                              })
                            }
                            options={[
                              { value: 'OWNER', label: 'Owner' },
                              { value: 'ADMIN', label: 'Admin' },
                              { value: 'MEMBER', label: 'Member' },
                            ]}
                          />
                        </div>
                      )}

                      {((isAdminOrOwner && !isSelf && m.role !== 'OWNER') || isSelf) && (
                        <Button
                          variant="ghost"
                          size="xs"
                          aria-label={isSelf ? 'Leave workspace' : `Remove ${m.user?.name}`}
                          onClick={() => setMemberToRemove(m)}
                        >
                          <UserX className="h-4 w-4 text-[#F87171]" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending Sent Invitations */}
      {isAdminOrOwner && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Sent Invitations ({workspaceInvites.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {!workspaceInvites.length ? (
              <p className="text-xs text-[#9299AA]">No pending invitations.</p>
            ) : (
              <div className="space-y-2.5">
                {workspaceInvites.map((inv) => (
                  <div
                    key={inv._id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#11141C] border border-[#292F3D] px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#F5F6FA]">{inv.email}</p>
                      <p className="text-xs text-[#9299AA]">
                        Role: {inv.role} · Expires {formatDate(inv.expiresAt)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => revokeInviteMutation.mutate(inv._id)}
                    >
                      <Trash2 className="h-4 w-4 text-[#F87171]" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Invite Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Team Member"
        description="Send an expiring invitation token to collaborate in this workspace."
        footer={
          <>
            <Button variant="ghost" onClick={() => setInviteOpen(false)}>
              Close
            </Button>
            <LoadingButton
              loading={inviteMutation.isPending}
              disabled={!inviteEmail.trim()}
              onClick={() => inviteMutation.mutate({ email: inviteEmail.trim(), role: inviteRole })}
            >
              <UserCheck className="h-4 w-4" />
              Send Invitation
            </LoadingButton>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            placeholder="teammate@company.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <Select
            label="Role"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            options={
              isAdminOrOwner
                ? [
                    { value: 'MEMBER', label: 'Member' },
                    { value: 'ADMIN', label: 'Admin' },
                  ]
                : [{ value: 'MEMBER', label: 'Member' }]
            }
          />
          {latestInviteToken && (
            <div className="rounded-xl bg-[#11141C] border border-[#8B7CFF]/40 p-3 space-y-2">
              <p className="text-xs font-medium text-[#8B7CFF]">
                Development Invite Link Generated:
              </p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={`${window.location.origin}/invitations/accept?token=${latestInviteToken}`}
                  className="flex-1 bg-transparent text-xs text-[#C5CAD6] outline-none"
                />
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => {
                    navigator.clipboard?.writeText(
                      `${window.location.origin}/invitations/accept?token=${latestInviteToken}`
                    );
                    addToast({ title: 'Invite link copied', variant: 'info' });
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={() => removeMemberMutation.mutate(memberToRemove._id)}
        loading={removeMemberMutation.isPending}
        title="Remove Member"
        description={`Remove ${memberToRemove?.user?.name || 'this user'} from the workspace? Their assigned tasks will become unassigned.`}
        confirmText="Remove"
      />
    </div>
  );
}
