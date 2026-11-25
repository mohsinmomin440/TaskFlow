import { Building2, LogOut, Settings, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '../../hooks/usePermissions';
import { authService } from '../../services/auth.service';
import { useAuthStore } from '../../store/authStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import Avatar from '../ui/Avatar';
import Dropdown, { DropdownItem } from '../ui/Dropdown';

export default function ProfileMenu() {
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);
  const clearWorkspace = useWorkspaceStore((s) => s.clearWorkspace);
  const { canManageWorkspace } = usePermissions();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session regardless
    } finally {
      clearSession();
      clearWorkspace();
      queryClient.clear();
      navigate('/login');
    }
  };

  return (
    <Dropdown
      align="right"
      className="w-56"
      trigger={
        <button
          type="button"
          aria-label="Open profile menu"
          className="flex items-center gap-2.5 rounded-xl bg-[#171B25] border border-[#292F3D] px-2 py-1.5 hover:border-[#363E52] transition-colors"
        >
          <Avatar name={user?.name} src={user?.avatar} size="sm" />
          <div className="hidden sm:block text-left pr-1">
            <p className="text-xs font-semibold text-[#F5F6FA] leading-none truncate max-w-[120px]">
              {user?.name}
            </p>
            <p className="text-[11px] text-[#9299AA] mt-0.5 truncate max-w-[120px]">
              {user?.jobTitle || user?.email}
            </p>
          </div>
        </button>
      }
    >
      <div className="px-3 py-2 border-b border-[#292F3D] mb-1">
        <p className="text-xs font-semibold text-[#F5F6FA] truncate">{user?.name}</p>
        <p className="text-[11px] text-[#9299AA] truncate">{user?.email}</p>
      </div>
      <DropdownItem icon={<User className="h-4 w-4" />} onClick={() => navigate('/profile')}>
        Profile
      </DropdownItem>
      <DropdownItem icon={<Settings className="h-4 w-4" />} onClick={() => navigate('/settings')}>
        Account Settings
      </DropdownItem>
      {canManageWorkspace && (
        <DropdownItem
          icon={<Building2 className="h-4 w-4" />}
          onClick={() => navigate('/settings/workspace')}
        >
          Workspace Settings
        </DropdownItem>
      )}
      <div className="my-1 border-t border-[#292F3D]" />
      <DropdownItem icon={<LogOut className="h-4 w-4" />} danger onClick={handleLogout}>
        Log out
      </DropdownItem>
    </Dropdown>
  );
}
