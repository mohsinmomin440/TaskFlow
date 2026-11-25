import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import LoadingButton from '../../components/ui/LoadingButton';
import Select from '../../components/ui/Select';
import { authService } from '../../services/auth.service';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { formatRelative } from '../../utils/date';
import { extractErrorMessage } from '../../utils/format';

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'Must be at least 8 characters')
      .regex(/[A-Z]/, 'Include uppercase letter')
      .regex(/[a-z]/, 'Include lowercase letter')
      .regex(/[0-9]/, 'Include number'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);
  const clearWorkspace = useWorkspaceStore((s) => s.clearWorkspace);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState({
    theme: user?.preferences?.theme || 'dark',
    dateFormat: user?.preferences?.dateFormat || 'MMM d, yyyy',
    weekStartsOn: user?.preferences?.weekStartsOn ?? 1,
    compactMode: Boolean(user?.preferences?.compactMode),
    notifications: {
      taskAssigned: user?.preferences?.notifications?.taskAssigned ?? true,
      taskCompleted: user?.preferences?.notifications?.taskCompleted ?? true,
      commentAdded: user?.preferences?.notifications?.commentAdded ?? true,
      dueReminder: user?.preferences?.notifications?.dueReminder ?? true,
      overdueAlert: user?.preferences?.notifications?.overdueAlert ?? true,
      workspaceInvite: user?.preferences?.notifications?.workspaceInvite ?? true,
      projectUpdated: user?.preferences?.notifications?.projectUpdated ?? true,
    },
  });

  const sessionsQuery = useQuery({
    queryKey: ['auth-sessions'],
    queryFn: authService.listSessions,
  });

  const savePrefsMutation = useMutation({
    mutationFn: (preferences) => authService.updateProfile({ preferences }),
    onSuccess: (updated) => {
      setUser(updated);
      addToast({ title: 'Preferences saved', variant: 'success' });
    },
    onError: (err) =>
      addToast({
        title: 'Could not save preferences',
        message: extractErrorMessage(err),
        variant: 'error',
      }),
  });

  const passwordForm = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const passwordMutation = useMutation({
    mutationFn: (vals) =>
      authService.changePassword({
        currentPassword: vals.currentPassword,
        newPassword: vals.newPassword,
      }),
    onSuccess: () => {
      passwordForm.reset();
      queryClient.invalidateQueries({ queryKey: ['auth-sessions'] });
      addToast({ title: 'Password updated and other sessions revoked', variant: 'success' });
    },
    onError: (err) =>
      addToast({
        title: 'Password change failed',
        message: extractErrorMessage(err),
        variant: 'error',
      }),
  });

  const revokeSessionMutation = useMutation({
    mutationFn: authService.revokeSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth-sessions'] });
      addToast({ title: 'Session revoked', variant: 'info' });
    },
  });

  const revokeAllMutation = useMutation({
    mutationFn: authService.revokeAllSessions,
    onSuccess: () => {
      clearSession();
      clearWorkspace();
      queryClient.clear();
      navigate('/login');
    },
  });

  const sessions = sessionsQuery.data || [];

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F5F6FA]">Account Settings</h1>
        <p className="text-sm text-[#9299AA]">
          Configure appearance, notification preferences, password, and active sessions.
        </p>
      </div>

      {/* Appearance & Date Preferences */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Theme & Date Preferences</CardTitle>
            <CardDescription>Customize your TaskFlow interface</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Theme Variant"
              value={prefs.theme}
              onChange={(e) => setPrefs((p) => ({ ...p, theme: e.target.value }))}
              options={[
                { value: 'dark', label: 'Charcoal Dark (Default)' },
                { value: 'midnight', label: 'Midnight OLED' },
              ]}
            />
            <Select
              label="Date Format"
              value={prefs.dateFormat}
              onChange={(e) => setPrefs((p) => ({ ...p, dateFormat: e.target.value }))}
              options={[
                { value: 'MMM d, yyyy', label: 'Nov 25, 2026' },
                { value: 'yyyy-MM-dd', label: '2026-11-25' },
                { value: 'dd/MM/yyyy', label: '25/11/2026' },
              ]}
            />
            <Select
              label="Week Starts On"
              value={String(prefs.weekStartsOn)}
              onChange={(e) => setPrefs((p) => ({ ...p, weekStartsOn: Number(e.target.value) }))}
              options={[
                { value: '1', label: 'Monday' },
                { value: '0', label: 'Sunday' },
              ]}
            />
          </div>

          <div className="pt-2 border-t border-[#292F3D] space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9299AA]">
              Notification Channels
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                ['taskAssigned', 'Task assignments'],
                ['taskCompleted', 'Task completions'],
                ['commentAdded', 'New comments & replies'],
                ['dueReminder', 'Upcoming due date reminders'],
                ['overdueAlert', 'Overdue task alerts'],
                ['workspaceInvite', 'Workspace invitations'],
                ['projectUpdated', 'Project updates'],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between rounded-xl bg-[#11141C] border border-[#292F3D] px-3.5 py-2.5 text-sm cursor-pointer"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs.notifications[key])}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        notifications: { ...p.notifications, [key]: e.target.checked },
                      }))
                    }
                    className="accent-[#8B7CFF] h-4 w-4"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <LoadingButton
              loading={savePrefsMutation.isPending}
              onClick={() => savePrefsMutation.mutate(prefs)}
            >
              Save Preferences
            </LoadingButton>
          </div>
        </CardContent>
      </Card>

      {/* Password Change */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>Updating your password revokes other refresh sessions</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={passwordForm.handleSubmit((vals) => passwordMutation.mutate(vals))}
            className="grid grid-cols-1 sm:grid-cols-3 gap-4"
          >
            <Input
              label="Current Password"
              type="password"
              error={passwordForm.formState.errors.currentPassword?.message}
              {...passwordForm.register('currentPassword')}
            />
            <Input
              label="New Password"
              type="password"
              error={passwordForm.formState.errors.newPassword?.message}
              {...passwordForm.register('newPassword')}
            />
            <Input
              label="Confirm Password"
              type="password"
              error={passwordForm.formState.errors.confirmPassword?.message}
              {...passwordForm.register('confirmPassword')}
            />
            <div className="sm:col-span-3 flex justify-end">
              <LoadingButton type="submit" loading={passwordMutation.isPending}>
                Update Password
              </LoadingButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Active Sessions */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#8B7CFF]" />
              Active Sessions ({sessions.length})
            </CardTitle>
            <CardDescription>Refresh-token authenticated sessions</CardDescription>
          </div>
          <Button
            variant="danger"
            size="sm"
            disabled={revokeAllMutation.isPending}
            onClick={() => revokeAllMutation.mutate()}
          >
            <LogOut className="h-3.5 w-3.5" />
            Log Out All Sessions
          </Button>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {!sessions.length ? (
            <p className="text-xs text-[#9299AA]">No active refresh sessions recorded.</p>
          ) : (
            sessions.map((s) => (
              <div
                key={s._id}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#11141C] border border-[#292F3D] px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-[#F5F6FA] truncate">
                      {s.userAgent || 'Browser Session'}
                    </p>
                    {s.isCurrent && <Badge variant="success">Current</Badge>}
                  </div>
                  <p className="text-[11px] text-[#9299AA] mt-0.5">
                    IP: {s.ipAddress || 'unknown'} · Last used {formatRelative(s.lastUsedAt)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  aria-label="Revoke session"
                  onClick={() => revokeSessionMutation.mutate(s._id)}
                >
                  <Trash2 className="h-4 w-4 text-[#F87171]" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
