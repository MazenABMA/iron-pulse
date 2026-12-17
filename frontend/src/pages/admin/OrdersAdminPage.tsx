import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ClipboardList, Download, ExternalLink, Mail, Search, X } from 'lucide-react';
import { api, ApiError, downloadFile, toQuery } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useDebounce } from '../../hooks/useDebounce';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useToast } from '../../context/ToastContext';
import type { DashboardData, Order, OrderStatus, Pagination as P, User } from '../../types';
import { cn, formatDate, formatMoney } from '../../utils/format';
import { AdminHeader } from '../../layouts/AdminLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton, Spinner } from '../../components/ui/Feedback';
import { EmailBadge, Pagination, StatusBadge } from '../../components/ui/Misc';

const STATUSES: OrderStatus[] = ['PENDING', 'CONTACTED', 'CONFIRMED', 'CANCELLED'];

function OrderPanel({ id, onClose, onUpdated }: { id: string; onClose: () => void; onUpdated: () => void }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => api.get<{ order: Order; customer: User | null }>(`/admin/orders/${id}`), [id]);
  const [status, setStatus] = useState<OrderStatus>('PENDING');
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (data) setStatus(data.order.status);
  }, [data]);

  if (loading) return <div className="rounded border border-outline bg-surface-container"><Spinner /></div>;
  if (error || !data) return <ErrorState message={error?.message} onRetry={reload} />;
  const o = data.order;
  const money = (v: number) => formatMoney(v, o.currency);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch(`/admin/orders/${o.id}/status`, { status });
      toast.success('Status updated', `${o.orderReference} → ${status}`);
      reload();
      onUpdated();
    } catch (e) {
      toast.error('Update failed', e instanceof ApiError ? e.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const pdf = async () => {
    setDownloading(true);
    try {
      await downloadFile(`/orders/${o.id}/pdf`, `IRON-PULSE-${o.orderReference}.pdf`);
    } catch (e) {
      toast.error('Download failed', e instanceof ApiError ? e.message : undefined);
    } finally {
      setDownloading(false);
    }
  };

  const resend = async () => {
    setSending(true);
    try {
      const r = await api.post<{ message: string }>(`/orders/${o.id}/resend-email`);
      toast.success('Email sent', r.message);
    } catch (e) {
      toast.error('Email not sent', e instanceof ApiError ? e.message : undefined);
    } finally {
      setSending(false);
      reload();
    }
  };

  return (
    <div className="rounded border border-outline bg-surface-container p-5">
      <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-4">
        <div>
          <p className="mono text-xs text-accent">{o.orderReference}</p>
          <h2 className="text-headline-md text-on-surface">Order details</h2>
          <p className="mt-0.5 text-[11px] text-on-surface-variant">{formatDate(o.createdAt, true)}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={o.status} />
          <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface" aria-label="Close details"><X className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="mt-4 rounded border border-outline-variant bg-surface-lowest p-4">
        <p className="font-semibold text-on-surface">{o.customerName}</p>
        <p className="mt-0.5 break-all text-xs text-on-surface-variant">{o.customerEmail} · <span className="mono">{o.customerPhone}</span></p>
        <p dir="auto" className="mt-2 whitespace-pre-line text-xs text-on-surface">
          <span className="text-label-sm uppercase tracking-wider text-on-surface-variant">Address · </span>
          {o.customerAddress || '—'}
        </p>
        {data.customer && (
          <Link to={`/admin/customers/${data.customer.id}`} className="mt-2 inline-flex items-center gap-1 text-label-sm uppercase tracking-wider text-on-primary-container hover:text-white">
            Customer profile <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>

      <ul className="mt-3 divide-y divide-outline-variant">
        {o.items?.map((i) => (
          <li key={i.id} className="flex justify-between gap-3 py-2.5 text-xs">
            <span className="text-on-surface">{i.quantity} × {i.productName} <span className="mono text-on-surface-variant">@ {money(i.unitPrice)}</span></span>
            <span className="mono shrink-0">{money(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between border-t border-outline-variant pt-3">
        <span className="font-semibold">Total</span>
        <span className="mono text-xl">{money(o.total)}</span>
      </div>
      {o.notes && <p className="mt-3 whitespace-pre-line rounded border border-outline-variant bg-surface-lowest p-3 text-xs text-on-surface-variant"><span className="text-label-sm uppercase tracking-wider text-on-surface">Notes · </span>{o.notes}</p>}

      <div className="mt-4 flex items-center justify-between gap-2">
        <EmailBadge status={o.emailStatus} />
        <button onClick={resend} disabled={sending} className="inline-flex items-center gap-1.5 text-label-sm uppercase tracking-wider text-on-surface-variant hover:text-on-surface disabled:opacity-50">
          <Mail className="h-3.5 w-3.5" /> {sending ? 'Sending…' : 'Resend email'}
        </button>
      </div>
      {o.emailStatus === 'FAILED' && o.emailError && <p className="mono mt-1 break-words text-[11px] text-danger-on">{o.emailError}</p>}

      <label htmlFor="order-status" className="label mt-5">Update order status</label>
      <select id="order-status" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className="input">
        {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
      </select>
      <div className="mt-3 flex gap-2">
        <Button className="flex-1" onClick={save} loading={saving} disabled={status === o.status}>Save status</Button>
        <Button variant="secondary" onClick={pdf} loading={downloading} icon={<Download className="h-4 w-4" />}>PDF</Button>
      </div>
      <p className="mt-3 text-[11px] text-on-surface-variant">Status changes never modify product availability or inventory.</p>
    </div>
  );
}

export default function OrdersAdminPage() {
  useDocumentTitle('Order requests');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const selected = params.get('selected');
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim());
  const [page, setPage] = useState(1);

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k);
    setParams(next, { replace: true });
  };

  useEffect(() => setPage(1), [q, status]);
  const stats = useFetch(() => api.get<DashboardData>('/admin/stats'), []);
  const { data, loading, error, reload } = useFetch(() => api.get<{ orders: Order[]; pagination: P }>(`/admin/orders${toQuery({ search: q, status, page, limit: 20 })}`), [q, status, page]);
  const counts = stats.data?.stats;
  const tabs = [{ value: '', label: 'All', n: counts?.orders }, ...STATUSES.map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase(), n: counts?.byStatus[s] ?? 0 }))];

  const refreshAll = () => {
    reload();
    stats.reload();
  };

  return (
    <>
      <AdminHeader title="Order requests & details" subtitle="Review incoming PDF order requests, update statuses, and download receipts." />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1">
          {tabs.map((t) => (
            <button key={t.value || 'all'} onClick={() => set({ status: t.value || null })} className={cn('chip h-8 shrink-0', status === t.value ? 'border-primary bg-primary text-white' : 'border-outline-variant bg-surface-high text-on-surface hover:bg-surface-highest')}>
              {t.label}{t.n !== undefined && ` (${t.n})`}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reference, name or email…" className="input h-9 pl-9" aria-label="Search orders" />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-5">
        <div className={cn('overflow-hidden rounded border border-outline-variant bg-surface-container', selected ? 'xl:col-span-3' : 'xl:col-span-5')}>
          {loading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-11" />)}</div>
          ) : error ? (
            <div className="p-4"><ErrorState message={error.message} onRetry={reload} /></div>
          ) : !data?.orders.length ? (
            <div className="p-4"><EmptyState icon={<ClipboardList className="h-10 w-10" strokeWidth={1.25} />} title="No order requests" message={q || status ? 'Nothing matches these filters.' : 'Order requests from customers will appear here.'} /></div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead><tr className="table-head"><th className="px-4 py-3">Order ref</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Total</th><th className="px-4 py-3">Status</th></tr></thead>
                  <tbody>
                    {data.orders.map((o) => (
                      <tr key={o.id} onClick={() => set({ selected: o.id })} className={cn('cursor-pointer border-b border-outline-variant transition-colors duration-state last:border-0 hover:bg-surface-high', selected === o.id && 'bg-surface-high shadow-[inset_3px_0_0_#DC2626]')}>
                        <td className="mono px-4 py-3 text-xs">{o.orderReference}</td>
                        <td className="px-3 py-3">{o.customerName}</td>
                        <td className="px-3 py-3 text-xs text-on-surface-variant">{formatDate(o.createdAt)}</td>
                        <td className="mono px-3 py-3">{formatMoney(o.total, o.currency)}</td>
                        <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="space-y-3 p-3 md:hidden">
                {data.orders.map((o) => (
                  <li key={o.id} className="rounded border border-outline-variant bg-surface-high p-4">
                    <div className="flex items-start justify-between gap-2"><span className="mono text-sm">{o.orderReference}</span><StatusBadge status={o.status} /></div>
                    <div className="mt-2 flex items-center justify-between text-xs text-on-surface-variant"><span>{o.customerName} · {formatDate(o.createdAt)}</span><span className="mono text-sm text-on-surface">{formatMoney(o.total, o.currency)}</span></div>
                    <Button className="mt-3" size="sm" variant="secondary" fullWidth onClick={() => set({ selected: o.id })}>View details & status</Button>
                  </li>
                ))}
              </ul>
              <div className="border-t border-outline-variant px-4 pb-4"><Pagination pagination={data.pagination} label="order requests" onPage={setPage} /></div>
            </>
          )}
        </div>
        <AnimatePresence>
          {selected && (
            <motion.div key={selected} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="xl:sticky xl:top-6 xl:col-span-2 xl:self-start">
              <OrderPanel id={selected} onClose={() => set({ selected: null })} onUpdated={refreshAll} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
