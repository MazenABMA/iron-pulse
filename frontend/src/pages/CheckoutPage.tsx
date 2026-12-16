import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { Order } from '../types';
import { formatMoney } from '../utils/format';
import { isEmail, isPhone } from '../utils/validation';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Field';
import { Alert, Spinner } from '../components/ui/Feedback';
import { OrderSteps } from '../components/ui/Misc';
import { ProductImage } from '../components/product/ProductImage';

const slide = { initial: { opacity: 0, x: 16 }, animate: { opacity: 1, x: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }, exit: { opacity: 0, x: -16, transition: { duration: 0.15 } } };

export default function CheckoutPage() {
  useDocumentTitle('Order request');
  const { user } = useAuth();
  const { cart, loading, refresh } = useCart();
  const { settings } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState({ customerName: user?.name ?? '', customerEmail: user?.email ?? '', customerPhone: user?.phone ?? '', notes: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const money = (v: number) => formatMoney(v, settings.currency);

  if (loading) return <Spinner className="min-h-[60vh]" label="Loading cart" />;
  if (!submitting && cart.items.length === 0) return <Navigate to="/cart" replace />;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.customerName.trim().length < 2) e.customerName = 'Enter your full name';
    if (!isEmail(form.customerEmail)) e.customerEmail = 'Enter a valid email address';
    if (!isPhone(form.customerPhone)) e.customerPhone = 'Enter a valid phone number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setFormError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      // Only customer details are sent — items, prices and totals come from the server-side cart.
      const r = await api.post<{ order: Order; email: { sent: boolean; error?: string } }>('/orders', {
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        notes: form.notes.trim() || null,
      });
      await refresh().catch(() => undefined);
      if (r.email.sent) toast.success('PDF receipt generated', `Emailed to ${r.order.customerEmail}`);
      else toast.error('Receipt generated — email not sent', 'Download the PDF below and retry the email later.');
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
      <OrderSteps current={step} />
      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.div key="review" {...slide} className="mt-6 rounded border border-outline-variant bg-surface-container p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-outline-variant pb-4">
              <h1 className="text-headline-md text-on-surface sm:text-headline-lg">Step 1: Review your order</h1>
              <span className="mono text-[11px] uppercase text-on-surface-variant">{cart.itemCount} items</span>
            </div>
            <ul className="divide-y divide-outline-variant">
              {cart.items.map((l) => (
                <li key={l.productId} className="flex items-center gap-4 py-3">
                  <ProductImage src={l.product.image} alt="" className="h-12 w-10 shrink-0 rounded-sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-on-surface">{l.product.name}</p>
                    <p className="mono text-[11px] text-on-surface-variant">Qty: {l.quantity} × {money(l.product.price)}</p>
                  </div>
                  <span className="mono text-sm">{money(l.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-baseline justify-between border-t border-outline-variant pt-4">
              <span className="text-base font-semibold">Order request total</span>
              <span className="mono text-2xl">{money(cart.total)}</span>
            </div>
            {cart.hasUnavailable && <Alert tone="warning" className="mt-4">Some products are unavailable. Go back to the cart and remove them.</Alert>}
            <div className="mt-5 flex justify-end">
              <Button onClick={() => setStep(2)} disabled={cart.hasUnavailable} iconRight={<ArrowRight className="h-4 w-4" />}>Continue to customer info</Button>
            </div>
          </motion.div>
        ) : (
          <motion.form key="info" {...slide} onSubmit={onSubmit} noValidate className="mt-6 rounded border border-outline-variant bg-surface-container p-5 sm:p-6">
            <div className="border-b border-outline-variant pb-4">
              <h1 className="text-headline-md text-on-surface sm:text-headline-lg">Step 2: Customer info</h1>
              <p className="mt-1 text-sm text-on-surface-variant">These details appear on your PDF receipt, which is emailed to the address below.</p>
            </div>
            <div className="mt-5 space-y-4">
              {formError && <Alert tone="error">{formError}</Alert>}
              <Input label="Full name" name="customerName" value={form.customerName} onChange={set('customerName')} error={errors.customerName} autoComplete="name" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Email" type="email" name="customerEmail" value={form.customerEmail} onChange={set('customerEmail')} error={errors.customerEmail} autoComplete="email" />
                <Input label="Phone / WhatsApp" type="tel" name="customerPhone" value={form.customerPhone} onChange={set('customerPhone')} error={errors.customerPhone} autoComplete="tel" />
              </div>
              <Textarea label="Notes (optional)" name="notes" value={form.notes} onChange={set('notes')} error={errors.notes} maxLength={1000} placeholder="Sizes, colours, delivery preferences…" />
              <Alert tone="info"><strong className="text-on-surface">No payment is taken.</strong> Generating a receipt creates an order request with status PENDING until an {settings.companyName} representative confirms it on WhatsApp.</Alert>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-outline-variant pt-4">
              <Button type="button" variant="ghost" onClick={() => setStep(1)} icon={<ArrowLeft className="h-4 w-4" />}>Back</Button>
              <div className="flex items-center gap-4">
                <span className="mono hidden text-lg sm:inline">{money(cart.total)}</span>
                <Button type="submit" loading={submitting} disabled={cart.hasUnavailable} icon={<FileText className="h-4 w-4" />}>{submitting ? 'Generating…' : 'Generate PDF receipt'}</Button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </>
  );
}
