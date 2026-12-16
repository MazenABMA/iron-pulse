import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ClipboardList, ExternalLink, LayoutGrid, LogOut, Menu, Package, Settings, Tag, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { DashboardData } from '../types';
import { Logo } from '../components/layout/Logo';
import { cn } from '../utils/format';
import { ScrollManager } from './MainLayout';

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tag },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList, badge: true },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

function SideNav({ pending, onNavigate }: { pending: number; onNavigate?: () => void }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-outline-variant px-4 py-4">
        <Logo to="/admin" subtitle="Admin console" />
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn('flex items-center gap-3 rounded px-3 py-2 text-label-md uppercase tracking-wider transition-colors duration-state', isActive ? 'bg-primary text-white' : 'text-on-surface-variant hover:bg-surface-high hover:text-on-surface')
            }
          >
            {({ isActive }) => (
              <>
                <n.icon className="h-4 w-4" />
                <span className="flex-1">{n.label}</span>
                {n.badge && pending > 0 && (
                  <span className={cn('mono rounded-sm px-1.5 py-0.5 text-[10px]', isActive ? 'bg-white/20 text-white' : 'bg-warning-container text-warning-on')}>{pending}</span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-outline-variant p-3">
        <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded px-3 py-2 text-label-md uppercase tracking-wider text-on-surface-variant hover:bg-surface-high hover:text-on-surface">
          <ExternalLink className="h-4 w-4" /> View website
        </a>
        <button
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
          className="flex w-full items-center gap-3 rounded px-3 py-2 text-label-md uppercase tracking-wider text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(0);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    api.get<DashboardData>('/admin/stats').then((d) => setPending(d.stats.pending)).catch(() => undefined);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background">
      <ScrollManager />
      <aside className="fixed inset-y-0 left-0 hidden w-[260px] border-r border-outline-variant bg-surface lg:block">
        <SideNav pending={pending} />
      </aside>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/70 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside className="fixed inset-y-0 left-0 z-50 w-[260px] border-r border-outline-variant bg-surface lg:hidden" initial={{ x: '-100%' }} animate={{ x: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }} exit={{ x: '-100%', transition: { duration: 0.15 } }}>
              <button onClick={() => setOpen(false)} className="absolute right-3 top-5 text-on-surface-variant" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
              <SideNav pending={pending} onNavigate={() => setOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-outline-variant bg-surface/95 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="flex h-9 w-9 items-center justify-center rounded border border-outline-variant" aria-label="Open menu">
            <Menu className="h-4 w-4" />
          </button>
          <Logo to="/admin" subtitle="Admin console" />
        </header>
        <motion.main key={location.pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }} className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
}

export function AdminHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-outline-variant pb-5">
      <div>
        <h1 className="text-display-sm text-on-surface lg:text-headline-lg">{title}</h1>
        {subtitle && <p className="mt-1 text-xs text-on-surface-variant">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
