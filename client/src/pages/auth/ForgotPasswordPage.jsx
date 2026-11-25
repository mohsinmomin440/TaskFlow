import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import Input from '../../components/ui/Input';
import LoadingButton from '../../components/ui/LoadingButton';
import { authService } from '../../services/auth.service';
import { extractErrorMessage } from '../../utils/format';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await authService.forgotPassword(values);
      setSubmitted(true);
    } catch (err) {
      setServerError(extractErrorMessage(err));
    }
  };

  if (submitted) {
    return (
      <div className="space-y-4 text-center">
        <div className="h-12 w-12 mx-auto rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/35 flex items-center justify-center text-[#4ADE80]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[#F5F6FA]">Check your inbox</h1>
        <p className="text-sm text-[#9299AA]">
          If an account exists for that email, we dispatched a password reset link valid for 1 hour.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm text-[#8B7CFF] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#F5F6FA]">Forgot your password?</h1>
        <p className="mt-1 text-sm text-[#9299AA]">
          Enter your email address and we&apos;ll send a reset link.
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
          label="Email Address"
          type="email"
          placeholder="you@company.com"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <LoadingButton type="submit" loading={isSubmitting} className="w-full" size="lg">
          Send Reset Link
        </LoadingButton>
      </form>

      <div className="text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs text-[#8B7CFF] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
