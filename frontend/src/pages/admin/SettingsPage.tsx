import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, ImagePlus, MessageCircle, XCircle } from 'lucide-react';
import { api, ApiError, assetUrl } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useToast } from '../../context/ToastContext';
import { useSettings } from '../../context/SettingsContext';
import type { Settings } from '../../types';
import { waLink } from '../../utils/format';
import { AdminHeader } from '../../layouts/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Field';
import { Alert, ErrorState, Spinner } from '../../components/ui/Feedback';

type FormState = Omit<Settings, 'logo'>;

export default function SettingsPage() {
  useDocumentTitle('Settings');
  const toast = useToast();
  const { refresh } = useSettings();
  const { data, loading, error, reload } = useFetch(() => api.get<{ settings: Settings; system: { emailConfigured: boolean } }>('/admin/settings'), []);
  const [form, setForm] = useState<FormState | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [logo, setLogo] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (data) {
      const { logo: l, ...rest } = data.settings;
      setForm(rest);
      setLogo(l);
    }
  }, [data]);

  if (loading || (!form && !error)) return <Spinner />;
  if (error || !form) return <ErrorState message={error?.message} onRetry={reload} />;

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.companyName.trim().length < 2) errs.companyName = 'Company name is required';
    const digits = form.whatsappNumber.replace(/\D/g, '');
    if (digits && (digits.length < 8 || digits.length > 15)) errs.whatsappNumber = 'Use country code + number, 8–15 digits';
    if (!/^[A-Za-z]{3}$/.test(form.currency.trim())) errs.currency = '3-letter code, e.g. USD';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const r = await api.put<{ settings: Settings }>('/admin/settings', { ...form, whatsappNumber: digits });
      const { logo: _l, ...rest } = r.settings;
      setForm(rest);
      await refresh();
      toast.success('Settings saved');
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fields);
      toast.error('Could not save settings', err instanceof ApiError ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const uploadLogo = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast.error('Invalid logo', 'Use a PNG, JPEG or WEBP image up to 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('logo', file);
      const r = await api.post<{ settings: Settings }>('/admin/settings/logo', fd);
      setLogo(r.settings.logo);
      await refresh();
      toast.success('Logo updated');
    } catch (err) {
      toast.error('Upload failed', err instanceof ApiError ? err.message : undefined);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const resetLogo = async () => {
    try {
      await api.del('/admin/settings/logo');
      setLogo(null);
      await refresh();
      toast.success('Default logo restored');
    } catch (err) {
      toast.error('Could not reset logo', err instanceof ApiError ? err.message : undefined);
    }
  };

  const testLink = waLink(form.whatsappNumber, 'Test message from the IRON PULSE admin console');

  return (
    <>
      <AdminHeader title="Settings" subtitle="Company details, WhatsApp number and website information." />
      <form onSubmit={submit} noValidate className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="rounded border border-outline-variant bg-surface-container p-5">
            <h2 className="text-headline-sm">WhatsApp ordering</h2>
            <p className="mt-1 text-xs text-on-surface-variant">Customers are sent to this number with a prefilled message containing their order reference (wa.me link).</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
              <Input label="Main WhatsApp number" name="whatsappNumber" inputMode="tel" placeholder="15551234567" value={form.whatsappNumber} onChange={set('whatsappNumber')} error={errors.whatsappNumber} hint="International format, digits only: country code + number (no +, spaces or leading zeros)." />
              {testLink && <Button className="sm:mt-[22px]" variant="whatsapp" href={testLink} icon={<MessageCircle className="h-4 w-4" />}>Test link</Button>}
            </div>
          </section>

          <section className="space-y-4 rounded border border-outline-variant bg-surface-container p-5">
            <h2 className="text-headline-sm">Company</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Company name" name="companyName" value={form.companyName} onChange={set('companyName')} error={errors.companyName} maxLength={80} />
              <Input label="Company email" type="email" name="companyEmail" value={form.companyEmail} onChange={set('companyEmail')} error={errors.companyEmail} hint="Shown on receipts and used as reply-to." />
              <Input label="Contact phone" name="contactPhone" value={form.contactPhone} onChange={set('contactPhone')} error={errors.contactPhone} maxLength={30} />
              <Input label="Currency" name="currency" value={form.currency} onChange={set('currency')} error={errors.currency} maxLength={3} hint="ISO code used for prices and new receipts." />
            </div>
            <Input label="Address / location" name="address" value={form.address} onChange={set('address')} error={errors.address} maxLength={200} />
            <Input label="Instagram URL" name="instagramUrl" placeholder="https://instagram.com/…" value={form.instagramUrl} onChange={set('instagramUrl')} error={errors.instagramUrl} />
          </section>

          <section className="space-y-4 rounded border border-outline-variant bg-surface-container p-5">
            <h2 className="text-headline-sm">Website content</h2>
            <Input label="Tagline" name="tagline" value={form.tagline} onChange={set('tagline')} error={errors.tagline} maxLength={140} />
            <Textarea label="About text" name="aboutText" rows={5} value={form.aboutText} onChange={set('aboutText')} error={errors.aboutText} maxLength={2000} hint="Shown in the homepage “Why choose” section." />
          </section>

          <div className="flex justify-end"><Button type="submit" size="lg" loading={saving}>Save settings</Button></div>
        </div>

        <aside className="space-y-6">
          <section className="rounded border border-outline-variant bg-surface-container p-5">
            <h2 className="text-headline-sm">Company logo</h2>
            <div className="mt-4 flex aspect-[4/3] items-center justify-center rounded border border-outline-variant bg-background p-4">
              <img src={assetUrl(logo) ?? '/brand/logo.png'} alt="Current logo" className="max-h-full max-w-full object-contain" />
            </div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => uploadLogo(e.target.files?.[0])} />
            <div className="mt-3 grid gap-2">
              <Button type="button" variant="secondary" onClick={() => fileRef.current?.click()} loading={uploading} icon={<ImagePlus className="h-4 w-4" />}>Upload new logo</Button>
              {logo && <Button type="button" variant="ghost" onClick={resetLogo}>Restore default logo</Button>}
            </div>
            <p className="mt-2 text-[11px] text-on-surface-variant">PNG or JPEG recommended — it's also embedded in PDF receipts (WEBP logos fall back to the default on PDFs).</p>
          </section>
          <section className="rounded border border-outline-variant bg-surface-container p-5">
            <h2 className="text-headline-sm">System status</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center gap-2">{data?.system.emailConfigured ? <CheckCircle2 className="h-4 w-4 text-success-on" /> : <XCircle className="h-4 w-4 text-danger-on" />} SMTP email {data?.system.emailConfigured ? 'configured' : 'not configured'}</li>
              <li className="flex items-center gap-2">{testLink ? <CheckCircle2 className="h-4 w-4 text-success-on" /> : <XCircle className="h-4 w-4 text-danger-on" />} WhatsApp number {testLink ? 'set' : 'missing'}</li>
            </ul>
            {!data?.system.emailConfigured && <Alert tone="warning" className="mt-4">SMTP credentials are server environment variables (SMTP_HOST, SMTP_USER, …) and are never editable from the browser.</Alert>}
          </section>
        </aside>
      </form>
    </>
  );
}
