import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, Mail, UserRound } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { Order } from '../types';
import { formatMoney } from '../utils/format';
import { isPhone } from '../utils/validation';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Field';
import { Alert, Spinner } from '../components/ui/Feedback';
import { OrderSteps } from '../components/ui/Misc';
import { ProductImage } from '../components/product/ProductImage';

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } } };

/** Step 2: confirm the customer details printed on the receipt, then create the order request + PDF. */
export default function CheckoutPage() {
  useDocumentTitle('Your details');
  const { user, setUser } = useAuth();
  const { cart, loading, refresh } = useCart();
  const { settings } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ customerName: user?.name ?? '', customerPhone: user?.phone ?? '', customerAddress: user?.address ?? '', notes: '' });
  const [saveToProfile, setSaveToProfile] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const money = (v: number) => formatMoney(v, settings.currency);

  if (loading) return <Spinner className="min-h-[60vh]" label="Loading cart" />;
  if (!submitting && cart.items.length === 0) return <Navigate to="/cart" replace />;
  if (!user) return null; // route is guarded

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const detailsChanged = form.customerPhone.trim() !== user.phone || form.customerAddress.trim() !== (user.address ?? '');

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.customerName.trim().length < 2) e.customerName = 'Enter your full name';
    if (!isPhone(form.customerPhone)) e.customerPhone = 'Enter a valid phone number';
    if (form.customerAddress.trim().length < 5) e.customerAddress = 'Enter your full delivery address';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setFormError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      // Only the customer details are sent. Items, prices and totals come from the server-side cart,
      // and the receipt email is always the account's email.
      const r = await api.post<{ order: Order; email: { sent: boolean; error?: string } }>('/orders', {
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        customerAddress: form.customerAddress.trim(),
        notes: form.notes.trim() || null,
        saveToProfile: detailsChanged && saveToProfile,
      });
      if (detailsChanged && saveToProfile) setUser({ ...user, phone: r.order.customerPhone, address: r.order.customerAddress });
      await refresh().catch(() => undefined);
      if (r.email.sent) toast.success('Receipt ready', `A copy was emailed to ${r.order.customerEmail}`);
      else toast.error('Receipt ready — email not sent', 'You can still download or share the PDF.');
      navigate(`/order-request/${r.order.id}`, { replace: true });
    } catch (e) {
      setSubmitting(false);
      if (e instanceof ApiError) {
        setErrors(e.fields);
        setFormError(e.message);
      } else setFormError('Something went wrong. Please try again.');
    }
  };

  return (
    <>
      <OrderSteps current={2} />
      <motion.form {...enter} onSubmit={onSubmit} noValidate className="mt-6 grid gap-5 md:grid-cols-5">
        <section className="rounded border border-outline-variant bg-surface-container p-5 sm:p-6 md:col-span-3">
          <h1 className="text-headline-md text-on-surface">Your details</h1>
          <p className="mt-1 text-sm text-on-surface-variant">These are printed on your receipt so our team knows who you are and where to deliver.</p>

          <div className="mt-4 flex items-center gap-3 rounded border border-outline-variant bg-surface-lowest p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-high text-on-surface-variant">
              <UserRound className="h-4 w-4" />
            </span>
            <div className="min-w-0 text-sm">
              <p className="truncate font-semibold text-on-surface">{user.name}</p>
              <p className="flex items-center gap-1.5 truncate text-xs text-on-surface-variant"><Mail className="h-3 w-3 shrink-0" /> Receipt is emailed to {user.email}</p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {formError && <Alert tone="error">{formError}</Alert>}
            <Input label="Full name" name="customerName" value={form.customerName} onChange={set('customerName')} error={errors.customerName} autoComplete="name" dir="auto" />
            <Input label="Phone / WhatsApp" type="tel" name="customerPhone" value={form.customerPhone} onChange={set('customerPhone')} error={errors.customerPhone} autoComplete="tel" />
            <Textarea
              label="Delivery address"
              name="customerAddress"
              value={form.customerAddress}
              onChange={set('customerAddress')}
              error={errors.customerAddress}
              autoComplete="street-address"
              rows={2}
              maxLength={300}
              dir="auto"
              placeholder="Street, building, apartment, area, city"
            />
            {detailsChanged && (
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-on-surface-variant">
                <input type="checkbox" checked={saveToProfile} onChange={(e) => setSaveToProfile(e.target.checked)} className="h-4 w-4 accent-[#DC2626]" />
                Save this phone and address to my account
              </label>
            )}
            <Textarea label="Notes (optional)" name="notes" value={form.notes} onChange={set('notes')} error={errors.notes} maxLength={1000} rows={2} dir="auto" placeholder="Sizes, colours, delivery time…" />
          </div>
        </section>

        <aside className="h-fit rounded border border-outline-variant bg-surface-container p-5 md:col-span-2 md:sticky md:top-24">
          <div className="flex items-center justify-between">
            <h2 className="text-headline-sm text-on-surface">Order summary</h2>
            <Link to="/cart" className="text-label-md uppercase tracking-wider text-on-surface-variant hover:text-on-surface">Edit cart</Link>
          </div>
          <ul className="mt-3 divide-y divide-outline-variant">
            {cart.items.map((l) => (
              <li key={l.productId} className="flex items-center gap-3 py-2.5">
                <ProductImage src={l.product.image} alt="" className="h-11 w-9 shrink-0 rounded-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-on-surface">{l.product.name}</p>
                  <p className="mono text-[11px] text-on-surface-variant">{l.quantity} × {money(l.product.price)}</p>
                </div>
                <span className="mono text-xs text-on-surface">{money(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex items-baseline justify-between border-t border-outline-variant pt-4">
            <span className="text-sm font-semibold text-on-surface">Total</span>
            <span className="mono text-xl text-on-surface">{money(cart.total)}</span>
          </div>
          {cart.hasUnavailable && <Alert tone="warning" className="mt-4">Some products are unavailable. Remove them from your cart to continue.</Alert>}
          <Button type="submit" className="mt-5" fullWidth size="lg" loading={submitting} disabled={cart.hasUnavailable} icon={<FileText className="h-4 w-4" />}>
            {submitting ? 'Creating receipt…' : 'Create my receipt'}
          </Button>
          <p className="mt-3 text-[11px] leading-relaxed text-on-surface-variant">
            No payment is taken. You'll get a PDF receipt to send to {settings.companyName} on WhatsApp; your order is confirmed once our team replies.
          </p>
        </aside>
      </motion.form>
    </>
  );
}
