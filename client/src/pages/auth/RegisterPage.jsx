import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import Input from '../../components/ui/Input';
import LoadingButton from '../../components/ui/LoadingButton';
import { authService } from '../../services/auth.service';
import { useAuthStore } from '../../store/authStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { useUiStore } from '../../store/uiStore';
import { extractErrorMessage } from '../../utils/format';

const schema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[a-z]/, 'Include at least one lowercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
  workspaceName: z.string().trim().max(80).optional(),
});

export default function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const setWorkspaces = useWorkspaceStore((s) => s.setWorkspaces);
  const addToast = useUiStore((s) => s.addToast);

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', workspaceName: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const payload = {
        name: values.name,
        email: values.email,
        password: values.password,
        ...(values.workspaceName?.trim() ? { workspaceName: values.workspaceName.trim() } : {}),
      };
      const data = await authService.register(payload);
      setSession({
        user: data.user,
        accessToken: data.accessToken,
        csrfToken: data.csrfToken,
      });
      if (data.workspace) {
        setWorkspaces([{ ...data.workspace, role: 'OWNER' }], data.workspace._id);
      }
      addToast({
        title: 'Account created',
        message: 'Your workspace is ready.',
        variant: 'success',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Registration failed'));
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#F5F6FA]">Create your account</h1>
        <p className="mt-1 text-sm text-[#9299AA]">
          Start managing tasks and team projects in seconds.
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
        <Input
          label="Full Name"
          placeholder="Alex Mercer"
          leftIcon={<User className="h-4 w-4" />}
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Email Address"
          type="email"
          placeholder="alex@company.com"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          placeholder="At least 8 chars, upper, lower & number"
          leftIcon={<Lock className="h-4 w-4" />}
          error={errors.password?.message}
          rightElement={
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-[#9299AA] hover:text-[#F5F6FA]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          {...register('password')}
        />

        <Input
          label="Initial Workspace Name (optional)"
          placeholder="e.g. Acme Engineering"
          leftIcon={<Building2 className="h-4 w-4" />}
          error={errors.workspaceName?.message}
          {...register('workspaceName')}
        />

        <LoadingButton type="submit" loading={isSubmitting} className="w-full" size="lg">
          Create Account
        </LoadingButton>
      </form>

      <p className="text-center text-xs text-[#9299AA]">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[#8B7CFF] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
