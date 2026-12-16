import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { ScrollManager } from './MainLayout';

/** Focused layout for the order-request flow (Stitch 05): back link · ORDER REQUEST · NO ONLINE PAYMENT. */
export function OrderFlowLayout() {
  const { logoUrl } = useSettings();
  return (
    <div className="min-h-screen bg-background">
      <ScrollManager />
      <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface/95 backdrop-blur">
        <div className="mx-auto grid h-16 max-w-5xl grid-cols-3 items-center px-4">
          <Link to="/cart" className="flex items-center gap-2 text-label-md uppercase tracking-wider text-on-surface-variant hover:text-on-surface">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Back to cart</span>
          </Link>
          <Link to="/" className="flex items-center justify-center gap-2">
            <img src={logoUrl} alt="" className="h-7 w-7 rounded-sm border border-outline-variant bg-background object-contain p-0.5" />
            <span className="font-headline text-headline-sm uppercase tracking-wider">Order request</span>
          </Link>
          <span className="mono text-right text-[11px] uppercase text-on-surface-variant">No online payment</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
        <Outlet />
      </main>
    </div>
  );
}
