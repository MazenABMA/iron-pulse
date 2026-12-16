import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, Loader2, PackageOpen } from 'lucide-react';
import { cn } from '../../utils/format';
import { Button } from './Button';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('relative overflow-hidden rounded bg-surface-container', className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.04] to-transparent" />
    </div>
  );
}

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-3 py-16 text-on-surface-variant', className)}>
      <Loader2 className="h-5 w-5 animate-spin" />
      {label && <span className="text-label-md uppercase tracking-wider">{label}</span>}
    </div>
  );
}

export function EmptyState({ icon, title, message, action }: { icon?: ReactNode; title: string; message?: string; action?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="flex flex-col items-center justify-center rounded border border-dashed border-outline px-6 py-16 text-center">
      <div className="mb-4 text-steel-600">{icon ?? <PackageOpen className="h-10 w-10" strokeWidth={1.25} />}</div>
      <h3 className="text-headline-sm text-on-surface">{title}</h3>
      {message && <p className="mt-2 max-w-md text-sm text-on-surface-variant">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded border border-primary/40 bg-primary-container/40 px-6 py-12 text-center">
      <AlertTriangle className="mb-3 h-8 w-8 text-accent" strokeWidth={1.5} />
      <p className="text-sm text-on-surface">{message ?? 'Something went wrong.'}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Alert({ tone = 'info', children, className }: { tone?: 'info' | 'error' | 'success' | 'warning'; children: ReactNode; className?: string }) {
  const tones = {
    info: 'border-outline-variant bg-surface-container text-on-surface-variant',
    error: 'border-primary/50 bg-primary-container/60 text-danger-on',
    success: 'border-success/40 bg-success-container text-success-on',
    warning: 'border-warning/40 bg-warning-container text-warning-on',
  };
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertTriangle;
  return (
    <div className={cn('flex gap-3 rounded border px-4 py-3 text-sm leading-relaxed', tones[tone], className)}>
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', tone === 'info' && 'text-accent')} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
