import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { isEmail, isPhone, passwordIssues, passwordStrength } from '../../utils/validation';
import { cn } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Field';
import { Alert } from '../../components/ui/Feedback';
import { AuthShell } from './AuthShell';
import { safeNext } from './LoginPage';

export function StrengthMeter({ password }: { password: string }) {
  const s = passwordStrength(password);
  if (!password) return null;
  const labels = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  return (
    <div className="mt-2 flex items-center gap-2">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn('h-1 flex-1 transition-colors', i < s ? (s <= 1 ? 'bg-primary' : s === 2 ? 'bg-warning' : 'bg-success') : 'bg-outline-variant')} />
        ))}
      </div>
      <span className="w-12 text-right text-label-sm uppercase tracking-wider text-on-surface-variant">{labels[s]}</span>
    </div>
  );
}

export default function RegisterPage() {
  useDocumentTitle('Create account');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = 'Enter your full name';
    if (!isEmail(form.email)) errs.email = 'Enter a valid email address';
    if (!isPhone(form.phone)) errs.phone = 'Enter a valid phone number';
    if (form.address.trim().length < 5) errs.address = 'Enter your full delivery address';
    const pi = passwordIssues(form.password);
    if (pi) errs.password = pi;
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    setError('');
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const user = await register({ ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), address: form.address.trim() });
      toast.success(`Welcome to Iron Pulse, ${user.name.split(' ')[0]}`);
      navigate(next ?? '/products', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        setError(err.message);
      } else setError('Registration failed');
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create account" subtitle="Register to build order requests and keep your PDF receipts." footer={<>Already a member? <Link to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-on-surface hover:underline">Sign in</Link></>}>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <Input label="Full name" name="name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} autoFocus />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Email" type="email" name="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
          <Input label="Phone / WhatsApp" type="tel" name="phone" autoComplete="tel" placeholder="+1 555 123 4567" value={form.phone} onChange={set('phone')} error={errors.phone} />
        </div>
        <Textarea
          label="Delivery address"
          name="address"
          autoComplete="street-address"
          rows={2}
          maxLength={300}
          placeholder="Street, building, area, city"
          value={form.address}
          onChange={set('address')}
          error={errors.address}
          hint="Printed on your order receipts. You can change it later in your account."
        />
        <div>
          <Input label="Password" type="password" name="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="8+ characters with upper & lower case letters and a number." />
          <StrengthMeter password={form.password} />
        </div>
        <Input label="Confirm password" type="password" name="confirmPassword" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
        <Button type="submit" fullWidth size="lg" loading={loading}>Create account</Button>
      </form>
    </AuthShell>
  );
}
