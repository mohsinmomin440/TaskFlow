import { Bell, CheckCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '../../services/workspaceExtras.service';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { formatRelative } from '../../utils/date';
import Dropdown from '../ui/Dropdown';

export default function NotificationBell() {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data } = useQuery({
    queryKey: ['notifications', activeWorkspaceId, { limit: 6 }],
    queryFn: () => notificationService.list({ limit: 6 }),
  });

  const markReadMutation = useMutation({
    mutationFn: notificationService.markRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationService.markAllRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const unreadCount = data?.meta?.unreadCount || 0;
  const items = data?.items || [];

  return (
    <Dropdown
      align="right"
      className="w-80 p-0 overflow-hidden"
      trigger={
        <button
          type="button"
          aria-label="Notifications"
          className="relative h-9 w-9 rounded-lg bg-[#171B25] border border-[#292F3D] flex items-center justify-center text-[#9299AA] hover:text-[#F5F6FA] hover:border-[#363E52] transition-colors"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#8B7CFF] text-[#0B0D12] text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      }
    >
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#292F3D]">
        <span className="text-xs font-semibold text-[#F5F6FA]">Notifications</span>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              markAllMutation.mutate();
            }}
            className="inline-flex items-center gap-1 text-[11px] text-[#8B7CFF] hover:underline"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-[#292F3D]/60">
        {!items.length ? (
          <p className="p-4 text-center text-xs text-[#9299AA]">You are all caught up.</p>
        ) : (
          items.map((n) => (
            <button
              key={n._id}
              type="button"
              onClick={() => {
                if (!n.isRead) markReadMutation.mutate(n._id);
                if (n.link) navigate(n.link);
              }}
              className={`w-full text-left px-3.5 py-2.5 hover:bg-[#292F3D]/50 transition-colors ${
                !n.isRead ? 'bg-[#8B7CFF]/5' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#F5F6FA]">{n.title}</p>
                {!n.isRead && <span className="h-2 w-2 rounded-full bg-[#8B7CFF] mt-1 shrink-0" />}
              </div>
              <p className="text-[11px] text-[#9299AA] mt-0.5 line-clamp-2">{n.message}</p>
              <p className="text-[10px] text-[#687083] mt-1">{formatRelative(n.createdAt)}</p>
            </button>
          ))
        )}
      </div>

      <div className="border-t border-[#292F3D] p-2 text-center bg-[#11141C]/50">
        <Link to="/notifications" className="text-xs font-medium text-[#8B7CFF] hover:underline">
          View all notifications
        </Link>
      </div>
    </Dropdown>
  );
}
