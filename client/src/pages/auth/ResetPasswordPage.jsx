import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import Input from '../../components/ui/Input';
import LoadingButton from '../../components/ui/LoadingButton';
import { authService } from '../../services/auth.service';
import { extractErrorMessage } from '../../utils/format';

const schema = z
  .object({
    token: z.string().trim().min(10, 'Reset token is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { token: initialToken, password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await authService.resetPassword({ token: values.token, password: values.password });
      setDone(true);
    } catch (err) {
      setServerError(extractErrorMessage(err));
    }
  };

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <div className="h-12 w-12 mx-auto rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/35 flex items-center justify-center text-[#4ADE80]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[#F5F6FA]">Password updated</h1>
        <p className="text-sm text-[#9299AA]">
          All previous sessions have been revoked. You can now sign in with your new password.
        </p>
        <Link
          to="/login"
          className="inline-block text-sm font-medium text-[#8B7CFF] hover:underline"
        >
          Continue to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#F5F6FA]">Reset password</h1>
        <p className="mt-1 text-sm text-[#9299AA]">
          Choose a strong new password for your account.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/35 px-3.5 py-2.5 text-xs text-[#F87171]"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {!initialToken && (
          <Input
            label="Reset Token"
            placeholder="Paste reset token"
            error={errors.token?.message}
            {...register('token')}
          />
        )}

        <Input
          label="New Password"
          type="password"
          leftIcon={<KeyRound className="h-4 w-4" />}
          error={errors.password?.message}
          {...register('password')}
        />

        <Input
          label="Confirm New Password"
          type="password"
          leftIcon={<KeyRound className="h-4 w-4" />}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <LoadingButton type="submit" loading={isSubmitting} className="w-full" size="lg">
          Reset Password
        </LoadingButton>
      </form>
    </div>
  );
}
