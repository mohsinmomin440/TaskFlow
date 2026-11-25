import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import Button from '../../components/ui/Button';
import LoadingButton from '../../components/ui/LoadingButton';
import { workspaceService } from '../../services/workspace.service';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { extractErrorMessage } from '../../utils/format';

export default function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const setWorkspaces = useWorkspaceStore((s) => s.setWorkspaces);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRespond = async (accept) => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      if (accept) {
        const res = await workspaceService.acceptInvitation(token);
        const list = await workspaceService.list();
        queryClient.setQueryData(['workspaces'], list);
        setWorkspaces(list, res.workspace?._id);
        const currentUser = useAuthStore.getState().user;
        if (currentUser && res.workspace?._id) {
          useAuthStore.getState().setUser({ ...currentUser, activeWorkspace: res.workspace._id });
        }
        await queryClient.invalidateQueries();
        addToast({ title: `Joined ${res.workspace?.name || 'workspace'}`, variant: 'success' });
        navigate('/dashboard', { replace: true });
      } else {
        await workspaceService.rejectInvitation(token);
        addToast({ title: 'Invitation declined', variant: 'info' });
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 text-center">
      <div className="h-12 w-12 mx-auto rounded-2xl bg-[#8B7CFF]/15 border border-[#8B7CFF]/35 flex items-center justify-center text-[#8B7CFF]">
        <Users className="h-6 w-6" />
      </div>
      <div>
        <h1 className="text-xl font-bold text-[#F5F6FA]">Workspace Invitation</h1>
        <p className="mt-1 text-sm text-[#9299AA]">
          Accept or decline this workspace invitation using your invited account.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/35 px-3 py-2 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      {!token ? (
        <p className="text-xs text-[#F87171]">Missing invitation token.</p>
      ) : !isAuthenticated ? (
        <div className="space-y-3">
          <p className="text-xs text-[#9299AA]">
            Sign in with the email address that received this invitation to continue.
          </p>
          <Link to="/login" state={{ from: { pathname: `/invitations/accept?token=${token}` } }}>
            <Button className="w-full">Sign In to Respond</Button>
          </Link>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-3">
          <Button variant="secondary" disabled={loading} onClick={() => handleRespond(false)}>
            Decline
          </Button>
          <LoadingButton loading={loading} onClick={() => handleRespond(true)}>
            Accept Invitation
          </LoadingButton>
        </div>
      )}
    </div>
  );
}
