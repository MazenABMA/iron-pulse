import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LayoutDashboard, LogOut, Menu, Package, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/format';
import { Logo } from './Logo';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Products' },
  { to: '/#about', label: 'About' },
  { to: '/#contact', label: 'Contact' },
];

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const toast = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const onLogout = async () => {
    await logout();
    toast.info('Signed out', 'See you at the next session.');
    navigate('/');
  };

  const linkCls = (active: boolean) => cn('relative py-1 text-label-lg transition-colors duration-state hover:text-on-surface', active ? 'text-on-surface' : 'text-on-surface-variant');

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-outline-variant bg-surface/95 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between">
        <Logo />

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {LINKS.map((l) =>
            l.to.includes('#') ? (
              <Link key={l.to} to={l.to} className={linkCls(false)}>
                {l.label}
              </Link>
            ) : (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => linkCls(isActive)}>
                {({ isActive }) => (
                  <>
                    {l.label}
                    {isActive && <motion.span layoutId="nav-underline" className="absolute -bottom-[3px] left-0 right-0 h-[2px] bg-primary" />}
                  </>
                )}
              </NavLink>
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <div className="relative hidden md:block" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-9 items-center gap-2 rounded border border-primary/50 bg-primary-container/60 px-3 text-label-md text-on-surface transition-colors duration-state hover:border-primary"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <User className="h-3.5 w-3.5 text-accent" />
                <span className="max-w-[140px] truncate">{user.name}</span>
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    className="absolute right-0 mt-2 w-56 rounded border border-outline-variant bg-surface-high py-1.5"
                    role="menu"
                  >
                    <p className="truncate px-4 pb-2 pt-1 text-xs text-on-surface-variant">{user.email}</p>
                    {isAdmin && <MenuLink to="/admin" icon={<LayoutDashboard className="h-4 w-4" />} label="Admin console" />}
                    <MenuLink to="/account" icon={<Package className="h-4 w-4" />} label="My account & orders" />
                    <button onClick={onLogout} className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-on-surface-variant hover:bg-white/5 hover:text-on-surface" role="menuitem">
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="px-2 text-label-md text-on-surface-variant transition-colors duration-state hover:text-on-surface">
                Login
              </Link>
              <Link to="/register" className="flex h-8 items-center rounded border border-outline-variant bg-surface-high px-3 text-label-md text-on-surface transition-colors duration-state hover:bg-surface-highest">
                Register
              </Link>
            </div>
          )}

          <button
            onClick={() => setDrawerOpen(true)}
            className="relative flex h-9 w-9 items-center justify-center rounded border border-outline-variant bg-surface-high text-on-surface transition-colors duration-state hover:border-primary"
            aria-label={`Open cart (${cart.itemCount} items)`}
          >
            <ShoppingBag className="h-4 w-4" />
            <AnimatePresence>
              {cart.itemCount > 0 && (
                <motion.span
                  key={cart.itemCount}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 600, damping: 20 }}
                  className="mono absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white"
                >
                  {cart.itemCount}
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <button onClick={() => setMobileOpen((o) => !o)} className="flex h-9 w-9 items-center justify-center rounded border border-outline-variant text-on-surface md:hidden" aria-label="Toggle menu" aria-expanded={mobileOpen}>
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden border-t border-outline-variant md:hidden" aria-label="Mobile">
            <div className="container-x flex flex-col py-3">
              {LINKS.map((l) => (
                <Link key={l.to} to={l.to} className="border-b border-outline-variant py-3 font-headline text-headline-sm uppercase text-on-surface">
                  {l.label}
                </Link>
              ))}
              {user ? (
                <>
                  {isAdmin && <Link to="/admin" className="border-b border-outline-variant py-3 font-headline text-headline-sm uppercase text-accent">Admin console</Link>}
                  <Link to="/account" className="border-b border-outline-variant py-3 font-headline text-headline-sm uppercase text-on-surface">My account</Link>
                  <button onClick={onLogout} className="py-3 text-left font-headline text-headline-sm uppercase text-on-surface-variant">Sign out</button>
                </>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-3 pb-2">
                  <Link to="/login" className="flex h-11 items-center justify-center rounded border border-outline-variant bg-surface-high text-label-lg uppercase">Login</Link>
                  <Link to="/register" className="flex h-11 items-center justify-center rounded bg-primary text-label-lg uppercase">Register</Link>
                </div>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

function MenuLink({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 px-4 py-2 text-sm text-on-surface-variant hover:bg-white/5 hover:text-on-surface" role="menuitem">
      {icon} {label}
    </Link>
  );
}
