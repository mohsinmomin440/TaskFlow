import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailCheck, XCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingButton from '../../components/ui/LoadingButton';
import Spinner from '../../components/ui/Spinner';
import { authService } from '../../services/auth.service';
import { useAuthStore } from '../../store/authStore';
import { extractErrorMessage } from '../../utils/format';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const queryToken = searchParams.get('token') || '';
  const [tokenInput, setTokenInput] = useState(queryToken);
  const [status, setStatus] = useState(queryToken ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');
  const setUser = useAuthStore((s) => s.setUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const verify = async (token) => {
    setStatus('verifying');
    setMessage('');
    try {
      const data = await authService.verifyEmail({ token });
      if (data?.user) {
        setUser(data.user);
      }
      setStatus('success');
      setMessage('Your email address has been verified.');
    } catch (err) {
      setStatus('error');
      setMessage(extractErrorMessage(err, 'Verification failed or link expired.'));
    }
  };

  useEffect(() => {
    if (queryToken) {
      verify(queryToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryToken]);

  if (status === 'verifying') {
    return (
      <div className="py-6 text-center space-y-3">
        <Spinner size="lg" />
        <p className="text-sm text-[#9299AA]">Verifying your email address...</p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="space-y-4 text-center">
        <div className="h-12 w-12 mx-auto rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/35 flex items-center justify-center text-[#4ADE80]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[#F5F6FA]">Email Verified</h1>
        <p className="text-sm text-[#9299AA]">{message}</p>
        <Link to={isAuthenticated ? '/dashboard' : '/login'}>
          <Button className="w-full">{isAuthenticated ? 'Go to Dashboard' : 'Sign In'}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="text-center space-y-2">
        <div className="h-12 w-12 mx-auto rounded-2xl bg-[#8B7CFF]/15 border border-[#8B7CFF]/35 flex items-center justify-center text-[#8B7CFF]">
          {status === 'error' ? (
            <XCircle className="h-6 w-6 text-[#F87171]" />
          ) : (
            <MailCheck className="h-6 w-6" />
          )}
        </div>
        <h1 className="text-xl font-bold text-[#F5F6FA]">Verify Email Address</h1>
        <p className="text-sm text-[#9299AA]">
          {status === 'error'
            ? message
            : 'Paste the verification token from your email to confirm your address.'}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (tokenInput.trim()) verify(tokenInput.trim());
        }}
        className="space-y-3"
      >
        <Input
          label="Verification Token"
          placeholder="Paste verification token"
          value={tokenInput}
          onChange={(e) => setTokenInput(e.target.value)}
        />
        <LoadingButton type="submit" disabled={!tokenInput.trim()} className="w-full">
          Verify Email
        </LoadingButton>
      </form>

      <p className="text-center text-xs text-[#9299AA]">
        <Link
          to={isAuthenticated ? '/dashboard' : '/login'}
          className="text-[#8B7CFF] hover:underline"
        >
          Back to {isAuthenticated ? 'Dashboard' : 'Sign In'}
        </Link>
      </p>
    </div>
  );
}
