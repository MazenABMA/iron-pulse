import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { passwordIssues } from '../../utils/validation';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Field';
import { Alert } from '../../components/ui/Feedback';
import { AuthShell } from './AuthShell';
import { StrengthMeter } from './RegisterPage';

export default function ResetPasswordPage() {
  useDocumentTitle('Reset password');
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const validToken = /^[a-f0-9]{64}$/.test(token);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const pi = passwordIssues(form.password);
    if (pi) errs.password = pi;
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    setError('');
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const r = await api.post<{ message: string }>('/auth/reset-password', { token, ...form });
      toast.success('Password reset', r.message);
      navigate('/login', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        setError(err.message);
      } else setError('Reset failed');
      setLoading(false);
    }
  };

  return (
    <AuthShell tabs={false} title="Choose a new password" subtitle="Your reset link is valid for 1 hour." footer={<Link to="/login" className="font-semibold text-on-surface hover:underline">Back to sign in</Link>}>
      {!validToken ? (
        <div className="space-y-5">
          <Alert tone="error">This reset link is invalid or incomplete.</Alert>
          <Button to="/forgot-password" fullWidth>Request a new link</Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          {error && <Alert tone="error">{error} {error.includes('expired') && <Link to="/forgot-password" className="underline">Request a new link</Link>}</Alert>}
          <div>
            <Input label="New password" type="password" name="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} autoFocus />
            <StrengthMeter password={form.password} />
          </div>
          <Input label="Confirm password" type="password" name="confirmPassword" autoComplete="new-password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} error={errors.confirmPassword} />
          <Button type="submit" fullWidth size="lg" loading={loading}>Reset password</Button>
        </form>
      )}
    </AuthShell>
  );
}
