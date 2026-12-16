import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useSettings } from '../../context/SettingsContext';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/format';

const TABS = [
  { to: '/login', label: 'Login' },
  { to: '/register', label: 'Register' },
  { to: '/forgot-password', label: 'Reset' },
];

/** Stitch 06: centered logo, LOGIN / REGISTER / RESET segmented tabs and a form card. */
export function AuthShell({ title, subtitle, children, footer, tabs = true }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; tabs?: boolean }) {
  const { settings, logoUrl } = useSettings();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Link to="/" className="flex flex-col items-center gap-3">
        <img src={logoUrl} alt="" className="h-14 w-14 rounded border border-outline-variant bg-background object-contain p-1" />
        <span className="font-headline text-headline-md uppercase tracking-wider text-on-surface">{settings.companyName}</span>
      </Link>
      <div className="mt-6 w-full max-w-md">
        {tabs && (
          <nav className="mb-4 grid grid-cols-3 gap-1 rounded border border-outline-variant bg-surface-container p-1" aria-label="Authentication">
            {TABS.map((t) => (
              <NavLink key={t.to} to={t.to} className={({ isActive }) => cn('relative flex h-8 items-center justify-center rounded-sm text-label-md uppercase tracking-wider transition-colors duration-state', isActive ? 'text-white' : 'text-on-surface-variant hover:text-on-surface')}>
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-sm bg-primary" transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }} />}
                    <span className="relative">{t.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        )}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }} className="rounded border border-outline-variant bg-surface-container p-6 sm:p-7">
          <h1 className="text-headline-md text-on-surface sm:text-headline-lg">{title}</h1>
          {subtitle && <p className="mt-1 text-xs text-on-surface-variant">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 border-t border-outline-variant pt-5 text-center text-xs text-on-surface-variant">{footer}</div>}
        </motion.div>
      </div>
    </div>
  );
}
