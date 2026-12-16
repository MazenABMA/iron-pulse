import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import type { EmailStatus, OrderStatus, Pagination as P } from '../../types';
import { cn } from '../../utils/format';

/** Section title, Stitch style: Alatsi uppercase + optional subtitle and right-side action. */
export function SectionHeading({ title, subtitle, action, className }: { title: string; subtitle?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-8 flex flex-wrap items-end justify-between gap-4', className)}>
      <div>
        <h2 className="text-display-sm text-on-surface lg:text-headline-lg">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-on-surface-variant">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Page title block with bottom hairline (catalog / cart / account headers in Stitch). */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-outline-variant pb-6">
      <div>
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="text-display-sm text-on-surface lg:text-display-md">
          {title}
        </motion.h1>
        {subtitle && <p className="mt-1 text-sm text-on-surface-variant">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  PENDING: 'border-warning/50 bg-warning-container text-warning-on',
  CONTACTED: 'border-info/50 bg-info-container text-info-on',
  CONFIRMED: 'border-success/50 bg-success-container text-success-on',
  CANCELLED: 'border-primary/50 bg-danger-container text-danger-on',
};

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-sm border px-2 py-0.5 text-label-sm uppercase tracking-wider', STATUS_STYLE[status], className)}>{status}</span>;
}

export function AvailabilityBadge({ available }: { available: boolean }) {
  return (
    <span className={cn('inline-flex items-center rounded-sm border px-2 py-0.5 text-label-sm uppercase tracking-wider', available ? STATUS_STYLE.CONFIRMED : 'border-outline bg-surface-high text-on-surface-variant')}>
      {available ? 'Available' : 'Unavailable'}
    </span>
  );
}

export function EmailBadge({ status }: { status: EmailStatus }) {
  const style = status === 'SENT' ? 'text-success-on' : status === 'FAILED' ? 'text-danger-on' : 'text-on-surface-variant';
  return <span className={cn('text-label-sm uppercase tracking-wider', style)}>Email {status.toLowerCase()}</span>;
}

export function QuantityStepper({ value, onChange, disabled, size = 'md' }: { value: number; onChange: (v: number) => void; disabled?: boolean; size?: 'sm' | 'md' }) {
  const h = size === 'sm' ? 'h-8' : 'h-11';
  const w = size === 'sm' ? 'w-8' : 'w-10';
  return (
    <div className={cn('inline-flex items-stretch rounded border border-outline-variant bg-surface-lowest', disabled && 'opacity-60')}>
      <button type="button" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} className={cn(h, w, 'flex items-center justify-center text-on-surface-variant transition-colors duration-state hover:text-on-surface disabled:opacity-30')} aria-label="Decrease quantity">
        <Minus className="h-3.5 w-3.5" />
      </button>
      <motion.span key={value} initial={{ y: -4, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.12 }} className={cn(h, 'mono flex min-w-[2.5rem] items-center justify-center text-sm')} aria-live="polite">
        {value}
      </motion.span>
      <button type="button" disabled={disabled || value >= 99} onClick={() => onChange(value + 1)} className={cn(h, w, 'flex items-center justify-center text-on-surface-variant transition-colors duration-state hover:text-on-surface disabled:opacity-30')} aria-label="Increase quantity">
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function Pagination({ pagination, onPage, label }: { pagination: P; onPage: (p: number) => void; label?: string }) {
  const { page, totalPages, total, limit } = pagination;
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  if (totalPages <= 1 && !label) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1);
  return (
    <nav className="mt-6 flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
      <span className="text-xs text-on-surface-variant">{label ? `Showing ${from}–${to} of ${total} ${label}` : ''}</span>
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="h-8 rounded border border-outline-variant bg-surface-high px-3 text-label-md text-on-surface hover:bg-surface-highest disabled:opacity-40">
            Previous
          </button>
          {pages.map((p, i) => (
            <span key={p} className="flex">
              {i > 0 && pages[i - 1] !== p - 1 && <span className="flex h-8 w-5 items-center justify-center text-steel-700">…</span>}
              <button onClick={() => onPage(p)} className={cn('mono h-8 min-w-8 rounded px-2 text-xs', p === page ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant hover:text-on-surface')} aria-current={p === page ? 'page' : undefined}>
                {p}
              </button>
            </span>
          ))}
          <button disabled={page >= totalPages} onClick={() => onPage(page + 1)} className="h-8 rounded border border-outline-variant bg-surface-high px-3 text-label-md text-on-surface hover:bg-surface-highest disabled:opacity-40">
            Next
          </button>
        </div>
      )}
    </nav>
  );
}

/** Order-request flow stepper (Stitch 05: Review → Customer info → PDF receipt → WhatsApp send). */
export function OrderSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  const steps = ['Review order', 'Customer info', 'PDF receipt', 'WhatsApp send'];
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {steps.map((s, i) => {
        const n = i + 1;
        const state = n === current ? 'active' : n < current ? 'done' : 'todo';
        return (
          <li key={s} className={cn('rounded border px-3 py-2', state === 'active' ? 'border-primary bg-surface-container' : 'border-outline-variant bg-surface-container', state === 'todo' && 'opacity-60')}>
            <p className={cn('mono text-[11px] uppercase', state === 'active' ? 'text-accent' : state === 'done' ? 'text-success-on' : 'text-on-surface-variant')}>Step 0{n}</p>
            <p className={cn('text-label-md', state === 'todo' ? 'text-on-surface-variant' : 'text-on-surface')}>{s}</p>
          </li>
        );
      })}
    </ol>
  );
}

/** Main content wrapper below the fixed navbar. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('container-x pb-section pt-24 lg:pt-28', className)}>{children}</section>;
}
