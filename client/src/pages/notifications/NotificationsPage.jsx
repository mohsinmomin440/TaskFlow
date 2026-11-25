import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, CheckCheck } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';
import Tabs from '../../components/ui/Tabs';
import { notificationService } from '../../services/workspaceExtras.service';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { formatRelative } from '../../utils/date';
import { extractErrorMessage } from '../../utils/format';

export default function NotificationsPage() {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ['notifications', activeWorkspaceId, { unreadOnly: tab === 'unread', page }],
    queryFn: () =>
      notificationService.list({
        unreadOnly: tab === 'unread' ? 'true' : 'false',
        page,
        limit: 20,
      }),
  });

  const markReadMutation = useMutation({
    mutationFn: notificationService.markRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationService.markAllRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const items = query.data?.items || [];
  const meta = query.data?.meta || {};

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F6FA]">Notifications</h1>
          <p className="text-sm text-[#9299AA]">
            Stay on top of task assignments, deadlines, comments, and workspace updates.
          </p>
        </div>

        <Button
          variant="secondary"
          disabled={!meta.unreadCount || markAllMutation.isPending}
          onClick={() => markAllMutation.mutate()}
        >
          <CheckCheck className="h-4 w-4" />
          Mark All as Read
        </Button>
      </div>

      <Tabs
        activeTab={tab}
        onChange={(next) => {
          setTab(next);
          setPage(1);
        }}
        tabs={[
          { id: 'all', label: 'All Notifications' },
          { id: 'unread', label: 'Unread', badge: meta.unreadCount || 0 },
        ]}
      />

      {query.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState
          title="Could not load notifications"
          description={extractErrorMessage(query.error)}
          onRetry={query.refetch}
        />
      ) : !items.length ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title={tab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description="Notifications triggered by assignments, comments, and reminders will show here."
        />
      ) : (
        <Card>
          <CardContent className="p-0 divide-y divide-[#292F3D]">
            {items.map((n) => (
              <div
                key={n._id}
                className={`flex items-start justify-between gap-4 p-4 transition-colors ${
                  !n.isRead ? 'bg-[#8B7CFF]/5' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!n.isRead) markReadMutation.mutate(n._id);
                    if (n.link) navigate(n.link);
                  }}
                  className="text-left flex-1 min-w-0"
                >
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-[#8B7CFF]" />}
                    <p className="text-sm font-semibold text-[#F5F6FA]">{n.title}</p>
                    <Badge>{n.type.replaceAll('_', ' ')}</Badge>
                  </div>
                  <p className="text-xs text-[#C5CAD6] mt-1">{n.message}</p>
                  <p className="text-[11px] text-[#687083] mt-1.5">{formatRelative(n.createdAt)}</p>
                </button>

                {!n.isRead && (
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => markReadMutation.mutate(n._id)}
                    aria-label="Mark notification as read"
                  >
                    <Check className="h-4 w-4 text-[#4ADE80]" />
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Pagination
        page={meta.page || 1}
        totalPages={meta.totalPages || 1}
        total={meta.total || items.length}
        onPageChange={setPage}
      />
    </div>
  );
}
