import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Check, Loader2, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../../types';
import { formatMoney } from '../../utils/format';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { ProductImage } from './ProductImage';
import { Skeleton } from '../ui/Feedback';

/** Stitch product card: image, category label, name + mono price, description, ADD TO CART + Details. */
export function ProductCard({ product, index = 0, compact = false }: { product: Product; index?: number; compact?: boolean }) {
  const { add, pendingIds, setDrawerOpen } = useCart();
  const { settings } = useSettings();
  const toast = useToast();
  const [added, setAdded] = useState(false);
  const pending = pendingIds.has(product.id);
  const price = formatMoney(product.price, settings.currency);

  const onAdd = async () => {
    try {
      await add(product, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 1400);
      toast.success('Added to cart', product.name);
      setDrawerOpen(true);
    } catch (err) {
      toast.error('Could not add to cart', err instanceof ApiError ? err.message : undefined);
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index, 8) * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className="group flex flex-col overflow-hidden rounded border border-outline-variant bg-surface-container transition-[border-color,transform] duration-state hover:-translate-y-0.5 hover:border-outline"
    >
      <Link to={`/products/${product.id}`} className="relative block aspect-[4/5] overflow-hidden bg-surface-lowest" aria-label={product.name}>
        <ProductImage src={product.image} alt={product.name} className="h-full w-full transition-transform duration-enter ease-enter group-hover:scale-[1.03]" />
        {(product.isFeatured || !product.isAvailable) && (
          <span className="absolute left-3 top-3 flex flex-col gap-1">
            {!product.isAvailable && <span className="rounded-sm border border-outline bg-surface-high px-2 py-0.5 text-label-sm uppercase tracking-wider text-on-surface-variant">Unavailable</span>}
            {product.isFeatured && product.isAvailable && <span className="rounded-sm bg-primary px-2 py-0.5 text-label-sm uppercase tracking-wider text-white">Featured</span>}
          </span>
        )}
      </Link>
      {compact ? (
        <Link to={`/products/${product.id}`} className="flex items-center justify-between gap-3 p-4">
          <span className="truncate text-sm font-semibold text-on-surface">{product.name}</span>
          <span className="mono shrink-0 text-sm text-on-surface">{price}</span>
        </Link>
      ) : (
        <>
          <div className="flex flex-1 flex-col gap-1.5 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">{product.category?.name ?? 'Iron Pulse'}</p>
                <Link to={`/products/${product.id}`} className="mt-0.5 block text-[15px] font-semibold leading-snug text-on-surface hover:underline">
                  {product.name}
                </Link>
              </div>
              <span className="mono shrink-0 text-sm text-on-surface">{price}</span>
            </div>
            <p className="line-clamp-2 text-xs leading-relaxed text-on-surface-variant">{product.description}</p>
          </div>
          <div className="flex items-center gap-2 px-4 pb-4 pt-1">
            <button
              onClick={onAdd}
              disabled={pending || !product.isAvailable}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded bg-primary px-3 text-label-md uppercase tracking-wider text-white transition-colors duration-state hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-surface-high disabled:text-on-surface-variant"
            >
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : added ? <Check className="h-3.5 w-3.5" /> : <ShoppingBag className="h-3.5 w-3.5" />}
              {product.isAvailable ? (added ? 'Added' : 'Add to cart') : 'Unavailable'}
            </button>
            <Link to={`/products/${product.id}`} className="inline-flex h-8 items-center justify-center rounded border border-outline-variant bg-surface-high px-3 text-label-md text-on-surface transition-colors duration-state hover:bg-surface-highest">
              Details
            </Link>
          </div>
        </>
      )}
    </motion.article>
  );
}

export function ProductGridSkeleton({ count = 6, cols = 3 }: { count?: number; cols?: 3 | 4 }) {
  return (
    <div className={cols === 4 ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4' : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded border border-outline-variant bg-surface-container">
          <Skeleton className="aspect-[4/5] w-full rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-3 w-1/4" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="mt-3 h-8 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
