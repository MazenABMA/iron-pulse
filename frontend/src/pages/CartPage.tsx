import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ApiError } from '../services/api';
import { formatMoney } from '../utils/format';
import { Button } from '../components/ui/Button';
import { Page, PageHeader, QuantityStepper } from '../components/ui/Misc';
import { Alert, EmptyState, Skeleton } from '../components/ui/Feedback';
import { ProductImage } from '../components/product/ProductImage';

export default function CartPage() {
  useDocumentTitle('Cart');
  const { cart, loading, setQuantity, remove, clear, pendingIds } = useCart();
  const { settings } = useSettings();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const money = (v: number) => formatMoney(v, settings.currency);

  const safe = async (fn: () => Promise<void>, ok?: string) => {
    try {
      await fn();
      if (ok) toast.info(ok);
    } catch (e) {
      toast.error('Cart update failed', e instanceof ApiError ? e.message : undefined);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Your order cart"
        subtitle="Review your selected items before generating your PDF order receipt."
        actions={cart.items.length > 0 && <Button variant="ghost" size="sm" onClick={() => safe(clear, 'Cart cleared')}>Clear cart</Button>}
      />
      {loading ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">{[0, 1].map((i) => <Skeleton key={i} className="h-24" />)}</div>
          <Skeleton className="h-64" />
        </div>
      ) : cart.items.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="h-10 w-10" strokeWidth={1.25} />} title="Your cart is empty" message="Add performance gear to your cart to build an order request." action={<Button to="/products">Explore products</Button>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <ul className="space-y-3 lg:col-span-2">
            <AnimatePresence initial={false}>
              {cart.items.map((line) => (
                <motion.li
                  key={line.productId}
                  layout
                  exit={{ opacity: 0, x: -20, transition: { duration: 0.15 } }}
                  className="flex flex-wrap items-center gap-4 rounded border border-outline-variant bg-surface-container p-3 sm:flex-nowrap"
                >
                  <Link to={`/products/${line.productId}`} className="h-16 w-14 shrink-0 overflow-hidden rounded-sm bg-surface-lowest">
                    <ProductImage src={line.product.image} alt={line.product.name} className="h-full w-full" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">{line.product.category?.name}</p>
                    <Link to={`/products/${line.productId}`} className="block truncate text-sm font-semibold text-on-surface hover:underline">{line.product.name}</Link>
                    <p className="mono text-[11px] text-on-surface-variant">Unit: {money(line.product.price)}</p>
                    {!line.product.isAvailable && <p className="text-xs text-accent">Currently unavailable — remove to continue</p>}
                  </div>
                  <QuantityStepper size="sm" value={line.quantity} disabled={pendingIds.has(line.productId)} onChange={(q) => safe(() => setQuantity(line.productId, q))} />
                  <span className="mono w-24 text-right text-sm text-on-surface">{money(line.lineTotal)}</span>
                  <button onClick={() => safe(() => remove(line.productId), 'Item removed')} className="text-on-surface-variant transition-colors duration-state hover:text-accent" aria-label={`Remove ${line.product.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <aside className="h-fit rounded border border-outline-variant bg-surface-container p-5 lg:sticky lg:top-24">
            <h2 className="text-headline-sm text-on-surface">Order summary</h2>
            <dl className="mt-5 space-y-3 text-xs">
              <div className="flex justify-between text-on-surface-variant"><dt>Items ({cart.itemCount})</dt><dd className="mono text-on-surface">{money(cart.total)}</dd></div>
              <div className="flex justify-between text-on-surface-variant"><dt>Online payment</dt><dd className="text-label-sm uppercase tracking-wider text-on-surface">Not required</dd></div>
              <div className="flex items-baseline justify-between border-t border-outline-variant pt-4">
                <dt className="text-sm font-semibold text-on-surface">Estimated total</dt>
                <dd><motion.span key={cart.total} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="mono text-xl text-on-surface">{money(cart.total)}</motion.span></dd>
              </div>
            </dl>
            {cart.hasUnavailable && <Alert tone="warning" className="mt-4">Remove unavailable products to continue.</Alert>}
            <Button className="mt-5" fullWidth size="lg" disabled={cart.hasUnavailable} onClick={() => navigate('/checkout')} iconRight={<FileText className="h-4 w-4" />}>
              {user ? 'Proceed to receipt' : 'Sign in to continue'}
            </Button>
            <Button className="mt-2" fullWidth size="lg" variant="secondary" to="/products">Continue shopping</Button>
            <p className="mt-4 text-[11px] leading-relaxed text-on-surface-variant">Final price and availability are confirmed by our team on WhatsApp. Totals are recalculated securely on our server.</p>
          </aside>
        </div>
      )}
    </Page>
  );
}
