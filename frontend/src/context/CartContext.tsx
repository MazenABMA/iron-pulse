import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from '../services/api';
import type { Cart, Product } from '../types';
import { useAuth } from './AuthContext';

/**
 * Cart strategy:
 * - Signed-in users: cart lives in the database (persisted across devices). Every change hits the API.
 * - Guests: cart lives in localStorage and is merged into the server cart right after login/registration.
 * Prices shown for guests are a convenience; the server always recomputes prices and totals.
 */
const LS_KEY = 'ironpulse_guest_cart_v1';
const MAX_QTY = 99;
const EMPTY: Cart = { items: [], itemCount: 0, total: 0, hasUnavailable: false };

interface GuestLine {
  productId: string;
  quantity: number;
  product: Product;
}

function readGuest(): GuestLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((l) => l?.productId && l?.product && l.quantity > 0) : [];
  } catch {
    return [];
  }
}

function guestToCart(lines: GuestLine[]): Cart {
  const items = lines.map((l) => ({ ...l, lineTotal: Math.round(l.product.price * l.quantity * 100) / 100 }));
  const available = items.filter((i) => i.product.isAvailable);
  return {
    items,
    itemCount: available.reduce((n, i) => n + i.quantity, 0),
    total: Math.round(available.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100,
    hasUnavailable: items.some((i) => !i.product.isAvailable),
  };
}

interface CartCtx {
  cart: Cart;
  loading: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (o: boolean) => void;
  pendingIds: Set<string>;
  add: (product: Product, quantity?: number) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  clear: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState<Cart>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingIds, setPending] = useState<Set<string>>(new Set());
  const guest = useRef<GuestLine[]>([]);

  const mark = (id: string, on: boolean) =>
    setPending((s) => {
      const n = new Set(s);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });

  const saveGuest = (lines: GuestLine[]) => {
    guest.current = lines;
    localStorage.setItem(LS_KEY, JSON.stringify(lines));
    setCart(guestToCart(lines));
  };

  const refresh = useCallback(async () => {
    if (!user) {
      guest.current = readGuest();
      setCart(guestToCart(guest.current));
      return;
    }
    const { cart } = await api.get<{ cart: Cart }>('/cart');
    setCart(cart);
  }, [user]);

  // Load cart whenever the auth state changes; merge the guest cart on login.
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        if (user) {
          const local = readGuest();
          if (local.length) {
            const { cart } = await api.post<{ cart: Cart }>('/cart/merge', {
              items: local.map((l) => ({ productId: l.productId, quantity: l.quantity })),
            });
            localStorage.removeItem(LS_KEY);
            if (!cancelled) setCart(cart);
          } else {
            const { cart } = await api.get<{ cart: Cart }>('/cart');
            if (!cancelled) setCart(cart);
          }
        } else {
          guest.current = readGuest();
          if (!cancelled) setCart(guestToCart(guest.current));
        }
      } catch {
        if (!cancelled) setCart(EMPTY);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const add = useCallback(
    async (product: Product, quantity = 1) => {
      mark(product.id, true);
      try {
        if (user) {
          const { cart } = await api.post<{ cart: Cart }>('/cart/items', { productId: product.id, quantity });
          setCart(cart);
        } else {
          const lines = [...guest.current];
          const i = lines.findIndex((l) => l.productId === product.id);
          if (i >= 0) lines[i] = { ...lines[i], product, quantity: Math.min(MAX_QTY, lines[i].quantity + quantity) };
          else lines.push({ productId: product.id, product, quantity: Math.min(MAX_QTY, quantity) });
          saveGuest(lines);
        }
      } finally {
        mark(product.id, false);
      }
    },
    [user],
  );

  const setQuantity = useCallback(
    async (productId: string, quantity: number) => {
      const q = Math.max(1, Math.min(MAX_QTY, Math.round(quantity)));
      mark(productId, true);
      try {
        if (user) {
          const { cart } = await api.patch<{ cart: Cart }>(`/cart/items/${productId}`, { quantity: q });
          setCart(cart);
        } else {
          saveGuest(guest.current.map((l) => (l.productId === productId ? { ...l, quantity: q } : l)));
        }
      } finally {
        mark(productId, false);
      }
    },
    [user],
  );

  const remove = useCallback(
    async (productId: string) => {
      mark(productId, true);
      try {
        if (user) {
          const { cart } = await api.del<{ cart: Cart }>(`/cart/items/${productId}`);
          setCart(cart);
        } else {
          saveGuest(guest.current.filter((l) => l.productId !== productId));
        }
      } finally {
        mark(productId, false);
      }
    },
    [user],
  );

  const clear = useCallback(async () => {
    if (user) {
      const { cart } = await api.del<{ cart: Cart }>('/cart');
      setCart(cart);
    } else saveGuest([]);
  }, [user]);

  const value = useMemo(
    () => ({ cart, loading, drawerOpen, setDrawerOpen, pendingIds, add, setQuantity, remove, clear, refresh }),
    [cart, loading, drawerOpen, pendingIds, add, setQuantity, remove, clear, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
