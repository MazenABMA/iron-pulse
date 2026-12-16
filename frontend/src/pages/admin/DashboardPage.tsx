import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, Box, ClipboardList, Clock, Users } from 'lucide-react';
import { api } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useSettings } from '../../context/SettingsContext';
import type { DashboardData, OrderStatus } from '../../types';
import { cn, formatDate, formatMoney } from '../../utils/format';
import { AdminHeader } from '../../layouts/AdminLayout';
import { ErrorState, Skeleton } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/Misc';
import { ProductImage } from '../../components/product/ProductImage';

const BARS: { status: OrderStatus; label: string; color: string }[] = [
  { status: 'CONFIRMED', label: 'Confirmed', color: 'bg-success' },
  { status: 'CONTACTED', label: 'Contacted', color: 'bg-info' },
  { status: 'PENDING', label: 'Pending', color: 'bg-warning' },
  { status: 'CANCELLED', label: 'Cancelled', color: 'bg-primary' },
];

export default function DashboardPage() {
  useDocumentTitle('Admin overview');
  const { settings } = useSettings();
  const { data, loading, error, reload } = useFetch(() => api.get<DashboardData>('/admin/stats'), []);
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  const s = data?.stats;
  const money = (v: number) => formatMoney(v, data?.system.currency ?? settings.currency);

  const cards = [
    { label: 'Total products', value: s?.products, sub: s && `${s.availableProducts} available`, icon: Box, to: '/admin/products' },
    { label: 'Total customers', value: s?.customers, sub: 'Registered accounts', icon: Users, to: '/admin/customers' },
    { label: 'Total orders', value: s?.orders, sub: s && `${money(s.confirmedValue)} confirmed`, icon: ClipboardList, to: '/admin/orders' },
    { label: 'Pending orders', value: s?.pending, sub: 'Awaiting contact', icon: Clock, to: '/admin/orders?status=PENDING', warn: true },
  ];

  return (
    <>
      <AdminHeader
        title="Dashboard overview"
        subtitle="Real-time summary of catalog items, customers, and WhatsApp order requests."
        actions={settings.whatsappNumber && <span className="mono rounded border border-outline-variant bg-surface-container px-3 py-1.5 text-[11px] text-on-surface-variant">WhatsApp: +{settings.whatsappNumber}</span>}
      />

      {data && (!data.system.emailConfigured || !data.system.whatsappConfigured) && (
        <div className="mb-6 flex items-start gap-3 rounded border border-warning/40 bg-warning-container p-4 text-sm text-warning-on">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1">
            {!data.system.whatsappConfigured && <p>The company WhatsApp number is not configured, so customers can't open a WhatsApp conversation. <Link to="/admin/settings" className="underline">Configure it</Link>.</p>}
            {!data.system.emailConfigured && <p>SMTP is not configured on the server. Receipt emails will fail until the SMTP_* variables are set.</p>}
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, delay: i * 0.04 }}>
            <Link to={c.to} className={cn('block rounded border bg-surface-container p-5 transition-colors duration-state hover:bg-surface-high', c.warn ? 'border-warning/60' : 'border-outline-variant hover:border-outline')}>
              <div className="flex items-start justify-between">
                <p className={cn('text-label-md uppercase tracking-wider', c.warn ? 'text-warning-on' : 'text-on-surface-variant')}>{c.label}</p>
                <c.icon className={cn('h-4 w-4', c.warn ? 'text-warning-on' : 'text-on-surface-variant')} />
              </div>
              {loading ? <Skeleton className="mt-3 h-9 w-16" /> : <p className="mono mt-2 text-4xl text-on-surface">{c.value}</p>}
              <p className="mt-1 text-[11px] text-on-surface-variant">{c.sub}</p>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="overflow-hidden rounded border border-outline-variant bg-surface-container xl:col-span-2">
          <div className="card-header">
            <h2 className="text-headline-sm text-on-surface">Recent order requests</h2>
            <Link to="/admin/orders" className="text-label-sm uppercase tracking-wider text-on-primary-container hover:text-white">View all orders</Link>
          </div>
          {loading ? (
            <div className="space-y-2 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : !data?.recentOrders.length ? (
            <p className="p-5 text-sm text-on-surface-variant">No order requests yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead><tr className="table-head"><th className="px-5 py-3">Ref</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Total</th><th className="px-5 py-3">Status</th></tr></thead>
                <tbody>
                  {data.recentOrders.map((o) => (
                    <tr key={o.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-high">
                      <td className="px-5 py-3"><Link to={`/admin/orders?selected=${o.id}`} className="mono text-xs hover:text-accent">{o.orderReference}</Link></td>
                      <td className="px-3 py-3"><p>{o.customerName}</p><p className="text-[11px] text-on-surface-variant">{formatDate(o.createdAt, true)}</p></td>
                      <td className="mono px-3 py-3">{formatMoney(o.total, o.currency)}</td>
                      <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded border border-outline-variant bg-surface-container p-5">
            <h2 className="text-headline-sm text-on-surface">Order status overview</h2>
            <div className="mt-5 space-y-4">
              {BARS.map((b) => {
                const n = s?.byStatus[b.status] ?? 0;
                const pct = s?.orders ? Math.round((n / s.orders) * 100) : 0;
                return (
                  <div key={b.status}>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-on-surface">{b.label}</span>
                      <span className="mono text-on-surface-variant">{n} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-sm bg-surface-lowest">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className={cn('h-full', b.color)} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="overflow-hidden rounded border border-outline-variant bg-surface-container">
            <div className="card-header">
              <h2 className="text-headline-sm text-on-surface">Recently added</h2>
              <Link to="/admin/products" className="text-label-sm uppercase tracking-wider text-on-primary-container hover:text-white">All products</Link>
            </div>
            <ul className="divide-y divide-outline-variant">
              {loading
                ? [0, 1, 2].map((i) => <li key={i} className="p-4"><Skeleton className="h-8" /></li>)
                : data?.recentProducts.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                      <ProductImage src={p.image} alt="" className="h-10 w-9 shrink-0 rounded-sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{p.name}</p>
                        <p className="text-[11px] text-on-surface-variant">{p.category?.name ?? 'Uncategorized'}</p>
                      </div>
                      <span className="mono text-xs">{money(p.price)}</span>
                    </li>
                  ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
