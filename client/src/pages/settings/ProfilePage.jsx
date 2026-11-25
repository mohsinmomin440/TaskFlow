import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, MailWarning } from 'lucide-react';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import LoadingButton from '../../components/ui/LoadingButton';
import Textarea from '../../components/ui/Textarea';
import { authService } from '../../services/auth.service';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { extractErrorMessage } from '../../utils/format';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  jobTitle: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(500).optional(),
  avatar: z.string().trim().max(500).optional(),
});

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const addToast = useUiStore((s) => s.addToast);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name || '',
      jobTitle: user?.jobTitle || '',
      bio: user?.bio || '',
      avatar: user?.avatar || '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name || '',
        jobTitle: user.jobTitle || '',
        bio: user.bio || '',
        avatar: user.avatar || '',
      });
    }
  }, [user, reset]);

  const updateMutation = useMutation({
    mutationFn: authService.updateProfile,
    onSuccess: (updated) => {
      setUser(updated);
      addToast({ title: 'Profile updated', variant: 'success' });
    },
    onError: (err) =>
      addToast({ title: 'Update failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const resendMutation = useMutation({
    mutationFn: authService.resendVerification,
    onSuccess: () => addToast({ title: 'Verification email dispatched', variant: 'success' }),
    onError: (err) =>
      addToast({ title: 'Failed to resend', message: extractErrorMessage(err), variant: 'error' }),
  });

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F5F6FA]">My Profile</h1>
        <p className="text-sm text-[#9299AA]">Manage your public workspace identity.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar name={user?.name} src={user?.avatar} size="xl" />
            <div>
              <CardTitle>{user?.name}</CardTitle>
              <CardDescription>{user?.email}</CardDescription>
              <div className="mt-2 flex items-center gap-2">
                {user?.isEmailVerified ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Email Verified
                  </Badge>
                ) : (
                  <div className="flex items-center gap-2">
                    <Badge variant="warning">
                      <MailWarning className="h-3 w-3" />
                      Unverified Email
                    </Badge>
                    <LoadingButton
                      size="xs"
                      variant="secondary"
                      loading={resendMutation.isPending}
                      onClick={() => resendMutation.mutate()}
                    >
                      Resend Verification
                    </LoadingButton>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={handleSubmit((vals) => updateMutation.mutate(vals))}
            className="space-y-4 pt-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Full Name" error={errors.name?.message} {...register('name')} />
              <Input
                label="Job Title"
                placeholder="e.g. Senior Backend Engineer"
                error={errors.jobTitle?.message}
                {...register('jobTitle')}
              />
            </div>

            <Input
              label="Avatar Image URL (optional)"
              placeholder="https://..."
              error={errors.avatar?.message}
              {...register('avatar')}
            />

            <Textarea
              label="Bio"
              placeholder="Tell teammates what you focus on..."
              rows={3}
              error={errors.bio?.message}
              {...register('bio')}
            />

            <div className="flex justify-end">
              <LoadingButton type="submit" loading={updateMutation.isPending}>
                Save Profile
              </LoadingButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
