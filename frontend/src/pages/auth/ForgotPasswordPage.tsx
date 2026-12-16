import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { isEmail } from '../../utils/validation';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Field';
import { Alert } from '../../components/ui/Feedback';
import { AuthShell } from './AuthShell';

export default function ForgotPasswordPage() {
  useDocumentTitle('Forgot password');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) return setError('Enter a valid email address');
    setError('');
    setLoading(true);
    try {
      const r = await api.post<{ message: string }>('/auth/forgot-password', { email: email.trim() });
      setDone(r.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Reset password" subtitle="Enter your account email and we'll send you a secure reset link." footer={<Link to="/login" className="font-semibold text-on-surface hover:underline">Back to sign in</Link>}>
      {done ? (
        <div className="rounded border border-success/40 bg-success-container p-6 text-center">
          <MailCheck className="mx-auto h-10 w-10 text-success-on" strokeWidth={1.5} />
          <p className="mt-4 text-sm text-on-surface">{done}</p>
          <p className="mt-2 text-xs text-on-surface-variant">The link expires in 1 hour. Check your spam folder too.</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          {error && <Alert tone="error">{error}</Alert>}
          <Input label="Email" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          <Button type="submit" fullWidth size="lg" loading={loading}>Send reset link</Button>
        </form>
      )}
    </AuthShell>
  );
}
