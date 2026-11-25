import { WORKSPACE_ROLES } from '../constants/enums';
import { useWorkspaceStore } from '../store/workspaceStore';

export function usePermissions() {
  const activeRole = useWorkspaceStore((s) => s.activeRole);
  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace);

  const isOwner = activeRole === WORKSPACE_ROLES.OWNER;
  const isAdmin = activeRole === WORKSPACE_ROLES.ADMIN;
  const isAdminOrOwner = isOwner || isAdmin;
  const canInviteMembers = isAdminOrOwner || Boolean(activeWorkspace?.settings?.allowMemberInvites);

  return {
    role: activeRole,
    isOwner,
    isAdmin,
    isAdminOrOwner,
    canManageWorkspace: isAdminOrOwner,
    canDeleteWorkspace: isOwner,
    canManageRoles: isOwner,
    canInviteMembers,
  };
}
