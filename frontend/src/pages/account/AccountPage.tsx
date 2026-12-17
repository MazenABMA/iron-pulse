import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, KeyRound, Loader2, Pencil, X } from 'lucide-react';
import { api, ApiError, downloadFile } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useFetch';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import type { Order, Pagination as P, User } from '../../types';
import { formatDate, formatMoney } from '../../utils/format';
import { isPhone, passwordIssues } from '../../utils/validation';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Field';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { Page, PageHeader, Pagination, StatusBadge } from '../../components/ui/Misc';

function ProfileCard() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [mode, setMode] = useState<'view' | 'edit' | 'password'>('view');
  const [profile, setProfile] = useState({ name: user?.name ?? '', phone: user?.phone ?? '', address: user?.address ?? '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (profile.name.trim().length < 2) errs.name = 'Enter your full name';
    if (!isPhone(profile.phone)) errs.phone = 'Enter a valid phone number';
    if (profile.address.trim() && profile.address.trim().length < 5) errs.address = 'Enter your full delivery address';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const r = await api.patch<{ user: User }>('/auth/profile', { name: profile.name.trim(), phone: profile.phone.trim(), address: profile.address.trim() });
      setUser(r.user);
      toast.success('Profile updated');
      setMode('view');
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fields);
      toast.error('Could not update profile', err instanceof ApiError ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const savePw = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!pw.currentPassword) errs.currentPassword = 'Enter your current password';
    const issue = passwordIssues(pw.newPassword);
    if (issue) errs.newPassword = issue;
    if (pw.newPassword !== pw.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await api.post('/auth/change-password', pw);
      setPw({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated');
      setMode('view');
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fields);
      toast.error('Could not update password', err instanceof ApiError ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    setErrors({});
    setMode('view');
  };

  return (
    <div className="h-fit rounded border border-outline-variant bg-surface-container p-5">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-headline-md text-on-surface">{mode === 'password' ? 'Password' : 'Profile'}</h2>
        {mode === 'view' ? (
          <button onClick={() => { setProfile({ name: user?.name ?? '', phone: user?.phone ?? '', address: user?.address ?? '' }); setMode('edit'); }} className="inline-flex h-7 items-center gap-1.5 rounded border border-outline-variant bg-surface-high px-2.5 text-label-sm uppercase tracking-wider hover:bg-surface-highest">
            <Pencil className="h-3 w-3" /> Edit
          </button>
        ) : (
          <button onClick={close} className="text-on-surface-variant hover:text-on-surface" aria-label="Cancel"><X className="h-4 w-4" /></button>
        )}
      </div>

      {mode === 'view' && (
        <dl className="space-y-4">
          <div><dt className="text-label-sm uppercase tracking-wider text-on-surface-variant">Full name</dt><dd className="mt-0.5 text-sm text-on-surface">{user?.name}</dd></div>
          <div><dt className="text-label-sm uppercase tracking-wider text-on-surface-variant">Email</dt><dd className="mt-0.5 break-all text-sm text-on-surface">{user?.email}</dd></div>
          <div><dt className="text-label-sm uppercase tracking-wider text-on-surface-variant">Phone / WhatsApp</dt><dd className="mono mt-0.5 text-sm text-on-surface">{user?.phone}</dd></div>
          <div><dt className="text-label-sm uppercase tracking-wider text-on-surface-variant">Delivery address</dt><dd dir="auto" className="mt-0.5 whitespace-pre-line text-sm text-on-surface">{user?.address || <span className="text-on-surface-variant">Not set — add it so it's ready on your receipts.</span>}</dd></div>
          <button onClick={() => setMode('password')} className="inline-flex items-center gap-2 pt-2 text-label-md uppercase tracking-wider text-on-surface-variant hover:text-on-surface">
            <KeyRound className="h-3.5 w-3.5" /> Change password
          </button>
        </dl>
      )}

      {mode === 'edit' && (
        <form onSubmit={saveProfile} className="space-y-4" noValidate>
          <Input label="Email" value={user?.email ?? ''} disabled hint="Email cannot be changed." />
          <Input label="Full name" name="name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} error={errors.name} />
          <Input label="Phone / WhatsApp" name="phone" type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} error={errors.phone} />
          <Textarea label="Delivery address" name="address" rows={2} maxLength={300} dir="auto" placeholder="Street, building, area, city" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} error={errors.address} />
          <Button type="submit" fullWidth loading={saving}>Save profile</Button>
        </form>
      )}

      {mode === 'password' && (
        <form onSubmit={savePw} className="space-y-4" noValidate>
          <Input label="Current password" type="password" name="currentPassword" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} error={errors.currentPassword} />
          <Input label="New password" type="password" name="newPassword" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} error={errors.newPassword} hint="8+ characters with upper & lower case letters and a number." />
          <Input label="Confirm new password" type="password" name="confirmPassword" autoComplete="new-password" value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} error={errors.confirmPassword} />
          <Button type="submit" fullWidth loading={saving}>Update password</Button>
        </form>
      )}
    </div>
  );
}

function PdfButton({ order }: { order: Order }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <button
      onClick={async (e) => {
        e.stopPropagation();
        setBusy(true);
        try {
          await downloadFile(`/orders/${order.id}/pdf`, `IRON-PULSE-${order.orderReference}.pdf`);
        } catch (err) {
          toast.error('Download failed', err instanceof ApiError ? err.message : undefined);
        } finally {
          setBusy(false);
        }
      }}
      className="inline-flex h-7 items-center gap-1.5 rounded border border-outline-variant bg-surface-high px-2.5 text-label-sm uppercase tracking-wider hover:bg-surface-highest"
    >
      {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />} PDF
    </button>
  );
}

export default function AccountPage() {
  useDocumentTitle('Customer account');
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => api.get<{ orders: Order[]; pagination: P }>(`/orders?page=${page}`), [page]);

  return (
    <Page>
      <PageHeader title="Customer account" subtitle="Manage your contact details and download PDF receipts from previous order requests." />
      <div className="grid gap-6 lg:grid-cols-3">
        <ProfileCard />
        <div className="overflow-hidden rounded border border-outline-variant bg-surface-container lg:col-span-2">
          <div className="card-header">
            <h2 className="text-headline-md text-on-surface">Previous order requests</h2>
            {data && <span className="mono text-[11px] uppercase text-on-surface-variant">{data.pagination.total} requests</span>}
          </div>
          {loading ? (
            <div className="space-y-2 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : error ? (
            <div className="p-5"><ErrorState message={error.message} onRetry={reload} /></div>
          ) : !data?.orders.length ? (
            <div className="p-5"><EmptyState title="No order requests yet" message="When you generate a PDF receipt it will appear here." action={<Button to="/products">Explore products</Button>} /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="table-head">
                    <th className="px-5 py-3">Order ref</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Total</th><th className="px-3 py-3">Status</th><th className="px-5 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.map((o) => (
                    <tr key={o.id} onClick={() => navigate(`/account/orders/${o.id}`)} className="cursor-pointer border-b border-outline-variant transition-colors duration-state last:border-0 hover:bg-surface-high">
                      <td className="mono px-5 py-3 text-xs">{o.orderReference}</td>
                      <td className="px-3 py-3 text-xs text-on-surface-variant">{formatDate(o.createdAt)}</td>
                      <td className="mono px-3 py-3">{formatMoney(o.total, o.currency)}</td>
                      <td className="px-3 py-3"><StatusBadge status={o.status} /></td>
                      <td className="px-5 py-3 text-right"><PdfButton order={o} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-5 pb-4"><Pagination pagination={data.pagination} onPage={setPage} /></div>
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}
