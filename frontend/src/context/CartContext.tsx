import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../services/api';
import type { Cart, Product } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

/**
 * The cart belongs to the signed-in account and lives in the database; every change goes through the API,
 * which also recomputes all prices and totals. Visitors must log in before adding to the cart: the item they
 * picked is remembered for this tab and added automatically right after they log in or register.
 */
const PENDING_KEY = 'ironpulse_pending_add';
const MAX_QTY = 99;
const EMPTY: Cart = { items: [], itemCount: 0, total: 0, hasUnavailable: false };

interface PendingAdd {
  productId: string;
  name: string;
  quantity: number;
}

interface CartCtx {
  cart: Cart;
  loading: boolean;
  pendingIds: Set<string>;
  /** Resolves true when the item was added; false when the visitor was sent to log in first. */
  add: (product: Product, quantity?: number) => Promise<boolean>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  clear: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<CartCtx | null>(null);

function takePending(): PendingAdd | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    const p = raw ? JSON.parse(raw) : null;
    return p && typeof p.productId === 'string' && p.quantity > 0 ? p : null;
  } catch {
    return null;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [cart, setCart] = useState<Cart>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [pendingIds, setPending] = useState<Set<string>>(new Set());

  const mark = (id: string, on: boolean) =>
    setPending((s) => {
      const n = new Set(s);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });

  const refresh = useCallback(async () => {
    if (!user) {
      setCart(EMPTY);
      return;
    }
    const { cart } = await api.get<{ cart: Cart }>('/cart');
    setCart(cart);
  }, [user]);

  // Load the account's cart whenever the signed-in user changes, then add any item picked before logging in.
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        if (!user) {
          setCart(EMPTY);
          return;
        }
        const pending = takePending();
        if (pending) {
          try {
            const { cart } = await api.post<{ cart: Cart }>('/cart/items', { productId: pending.productId, quantity: pending.quantity });
            if (!cancelled) setCart(cart);
            toast.success('Added to cart', pending.name);
            return;
          } catch (e) {
            toast.error('Could not add to cart', e instanceof ApiError ? e.message : undefined);
          }
        }
        const { cart } = await api.get<{ cart: Cart }>('/cart');
        if (!cancelled) setCart(cart);
      } catch {
        if (!cancelled) setCart(EMPTY);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const add = useCallback(
    async (product: Product, quantity = 1) => {
      if (!user) {
        const pending: PendingAdd = { productId: product.id, name: product.name, quantity: Math.min(MAX_QTY, quantity) };
        sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
        toast.info('Log in to add to cart', 'Your item will be added as soon as you log in or create an account.');
        navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
        return false;
      }
      mark(product.id, true);
      try {
        const { cart } = await api.post<{ cart: Cart }>('/cart/items', { productId: product.id, quantity });
        setCart(cart);
        return true;
      } finally {
        mark(product.id, false);
      }
    },
    [user, toast, navigate, location.pathname, location.search],
  );

  const setQuantity = useCallback(async (productId: string, quantity: number) => {
    const q = Math.max(1, Math.min(MAX_QTY, Math.round(quantity)));
    mark(productId, true);
    try {
      const { cart } = await api.patch<{ cart: Cart }>(`/cart/items/${productId}`, { quantity: q });
      setCart(cart);
    } finally {
      mark(productId, false);
    }
  }, []);

  const remove = useCallback(async (productId: string) => {
    mark(productId, true);
    try {
      const { cart } = await api.del<{ cart: Cart }>(`/cart/items/${productId}`);
      setCart(cart);
    } finally {
      mark(productId, false);
    }
  }, []);

  const clear = useCallback(async () => {
    const { cart } = await api.del<{ cart: Cart }>('/cart');
    setCart(cart);
  }, []);

  const value = useMemo(
    () => ({ cart, loading, pendingIds, add, setQuantity, remove, clear, refresh }),
    [cart, loading, pendingIds, add, setQuantity, remove, clear, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
