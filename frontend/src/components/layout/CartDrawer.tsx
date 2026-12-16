import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { formatMoney } from '../../utils/format';
import { ProductImage } from '../product/ProductImage';
import { QuantityStepper } from '../ui/Misc';
import { Button } from '../ui/Button';
import { ApiError } from '../../services/api';

export function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, setQuantity, remove, pendingIds } = useCart();
  const { settings } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const close = () => setDrawerOpen(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen, setDrawerOpen]);

  const safe = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      toast.error('Cart update failed', e instanceof ApiError ? e.message : undefined);
    }
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div className="fixed inset-0 z-[60] bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
          <motion.aside
            className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-md flex-col border-l border-outline-variant bg-surface"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Shopping cart"
            role="dialog"
          >
            <div className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
              <div>
                <p className="eyebrow">Your order cart</p>
                <h2 className="mt-1 text-headline-md">{cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'}</h2>
              </div>
              <button onClick={close} className="text-on-surface-variant hover:text-on-surface" aria-label="Close cart">
                <X className="h-6 w-6" />
              </button>
            </div>

            {cart.items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <ShoppingBag className="h-12 w-12 text-outline" strokeWidth={1} />
                <p className="mt-4 font-headline text-headline-sm uppercase">Your cart is empty</p>
                <p className="mt-2 text-sm text-on-surface-variant">No excuses. Only progress.</p>
                <Button className="mt-6" to="/products" onClick={close}>Shop the collection</Button>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-outline-variant overflow-y-auto px-6">
                  <AnimatePresence initial={false}>
                    {cart.items.map((line) => (
                      <motion.li key={line.productId} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30, height: 0 }} className="flex gap-4 py-5">
                        <Link to={`/products/${line.productId}`} onClick={close} className="h-24 w-20 shrink-0 overflow-hidden rounded border border-outline-variant">
                          <ProductImage src={line.product.image} alt={line.product.name} className="h-full w-full" />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex justify-between gap-2">
                            <Link to={`/products/${line.productId}`} onClick={close} className="line-clamp-2 text-sm font-semibold text-on-surface hover:underline">
                              {line.product.name}
                            </Link>
                            <button onClick={() => safe(() => remove(line.productId))} className="shrink-0 text-on-surface-variant hover:text-accent" aria-label={`Remove ${line.product.name}`}>
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="mono mt-1 text-xs text-on-surface-variant">Unit: {formatMoney(line.product.price, settings.currency)}</p>
                          {!line.product.isAvailable && <p className="mt-1 text-xs text-accent">Currently unavailable — remove to continue</p>}
                          <div className="mt-auto flex items-end justify-between pt-2">
                            <QuantityStepper size="sm" value={line.quantity} disabled={pendingIds.has(line.productId)} onChange={(q) => safe(() => setQuantity(line.productId, q))} />
                            <span className="mono text-sm">{formatMoney(line.lineTotal, settings.currency)}</span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="border-t border-outline-variant bg-surface-container px-6 py-5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold">Estimated total</span>
                    <motion.span key={cart.total} initial={{ opacity: 0.4, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mono text-2xl">
                      {formatMoney(cart.total, settings.currency)}
                    </motion.span>
                  </div>
                  <p className="mt-2 text-xs text-on-surface-variant">No online payment. You'll get a PDF order request to send us on WhatsApp.</p>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <Button variant="secondary" onClick={() => { close(); navigate('/cart'); }}>View cart</Button>
                    <Button onClick={() => { close(); navigate('/checkout'); }} disabled={cart.hasUnavailable}>Proceed to receipt</Button>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
