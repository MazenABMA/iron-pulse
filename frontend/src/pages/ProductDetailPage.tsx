import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, Info, MessageCircle, ShoppingBag } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import type { Product } from '../types';
import { cn, formatMoney, waLink } from '../utils/format';
import { Button } from '../components/ui/Button';
import { Page, QuantityStepper } from '../components/ui/Misc';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import { ProductImage } from '../components/product/ProductImage';
import { ProductCard } from '../components/product/ProductCard';

export default function ProductDetailPage() {
  const { id = '' } = useParams();
  const { data, loading, error, reload } = useFetch(() => api.get<{ product: Product; related: Product[] }>(`/products/${id}`), [id]);
  const [qty, setQty] = useState(1);
  const { add, pendingIds, setDrawerOpen } = useCart();
  const { settings } = useSettings();
  const toast = useToast();
  useDocumentTitle(data?.product.name);

  if (loading)
    return (
      <Page>
        <Skeleton className="mb-8 h-3 w-60" />
        <div className="grid gap-10 lg:grid-cols-2">
          <Skeleton className="aspect-[4/5] w-full" />
          <div className="space-y-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      </Page>
    );
  if (error)
    return (
      <Page>
        {error.status === 404 ? <EmptyState title="Product not found" message="This product may have been removed." action={<Button to="/products">Back to catalog</Button>} /> : <ErrorState message={error.message} onRetry={reload} />}
      </Page>
    );
  if (!data) return null;
  const { product, related } = data;
  const pending = pendingIds.has(product.id);
  const ask = waLink(settings.whatsappNumber, `Hello ${settings.companyName}, I have a question about "${product.name}".`);

  const onAdd = async () => {
    try {
      await add(product, qty);
      toast.success('Added to cart', `${qty} × ${product.name}`);
      setDrawerOpen(true);
      setQty(1);
    } catch (e) {
      toast.error('Could not add to cart', e instanceof ApiError ? e.message : undefined);
    }
  };

  const specs = [
    { label: 'Category', value: product.category?.name ?? 'General' },
    { label: 'Order type', value: 'PDF request' },
    { label: 'Status', value: product.isAvailable ? 'Available' : 'Unavailable', tone: product.isAvailable ? 'text-success-on' : 'text-on-surface-variant' },
  ];

  return (
    <Page>
      <nav className="mb-8 flex flex-wrap items-center gap-2 text-xs text-on-surface-variant" aria-label="Breadcrumb">
        <Link to="/products" className="hover:text-on-surface">Products</Link>
        {product.category && (
          <>
            <ChevronRight className="h-3 w-3" />
            <Link to={`/products?category=${product.category.id}`} className="hover:text-on-surface">{product.category.name}</Link>
          </>
        )}
        <ChevronRight className="h-3 w-3" />
        <span className="text-on-surface">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.22 }} className="overflow-hidden rounded border border-outline-variant bg-surface-container">
          <ProductImage src={product.image} alt={product.name} className="aspect-[4/5] w-full" />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, delay: 0.05 }}>
          <p className="text-label-md uppercase tracking-wider text-accent">{product.category?.name ?? 'Iron Pulse'}</p>
          <h1 className="mt-2 text-display-sm text-on-surface lg:text-headline-lg">{product.name}</h1>
          <p className="mono mt-3 text-2xl text-on-surface">{formatMoney(product.price, settings.currency)}</p>
          <div className="my-6 h-px bg-outline-variant" />
          <p className="whitespace-pre-line text-sm leading-relaxed text-on-surface-variant">{product.description}</p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            {specs.map((s) => (
              <div key={s.label} className="rounded border border-outline-variant bg-surface-container px-3 py-2.5">
                <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">{s.label}</p>
                <p className={cn('mt-0.5 truncate text-sm font-semibold', s.tone ?? 'text-on-surface')}>{s.value}</p>
              </div>
            ))}
          </div>

          {product.isAvailable ? (
            <div className="mt-6 flex gap-3">
              <QuantityStepper value={qty} onChange={setQty} disabled={pending} />
              <Button size="lg" className="h-11 flex-1" onClick={onAdd} loading={pending} icon={<ShoppingBag className="h-4 w-4" />}>Add to cart</Button>
            </div>
          ) : (
            <div className="mt-6 rounded border border-outline-variant bg-surface-container p-4 text-sm text-on-surface-variant">This product is currently unavailable.</div>
          )}

          <div className="mt-4 flex gap-3 rounded border border-outline-variant bg-surface-container p-4 text-xs leading-relaxed text-on-surface-variant">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>No online payment required. Add items to your cart to generate an official PDF order request receipt and confirm directly via WhatsApp.</span>
          </div>
          {ask && (
            <a href={ask} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-label-md uppercase tracking-wider text-on-surface-variant hover:text-on-surface">
              <MessageCircle className="h-4 w-4" /> Ask about this product
            </a>
          )}
        </motion.div>
      </div>

      {related.length > 0 && (
        <div className="mt-16 border-t border-outline-variant pt-12">
          <h2 className="mb-6 text-display-sm text-on-surface lg:text-headline-lg">Related products</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p, i) => <ProductCard key={p.id} product={p} index={i} compact />)}
          </div>
        </div>
      )}
    </Page>
  );
}
