import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MessageCircle, Phone } from 'lucide-react';
import { api } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import type { Order, User } from '../../types';
import { formatDate, formatMoney, waLink } from '../../utils/format';
import { AdminHeader } from '../../layouts/AdminLayout';
import { EmptyState, ErrorState, Spinner } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/Misc';

export default function CustomerDetailPage() {
  const { id = '' } = useParams();
  const { data, loading, error, reload } = useFetch(() => api.get<{ customer: User; orders: Order[] }>(`/admin/customers/${id}`), [id]);
  useDocumentTitle(data?.customer.name ?? 'Customer');

  if (loading) return <Spinner />;
  if (error) return error.status === 404 ? <EmptyState title="Customer not found" /> : <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return null;
  const { customer: c, orders } = data;
  const wa = waLink(c.phone);
  const total = orders.filter((o) => o.status === 'CONFIRMED').reduce((s, o) => s + o.total, 0);

  return (
    <>
      <Link to="/admin/customers" className="mb-4 inline-flex items-center gap-2 text-label-md uppercase tracking-wider text-on-surface-variant hover:text-on-surface"><ArrowLeft className="h-3.5 w-3.5" /> Customers</Link>
      <AdminHeader title={c.name} subtitle={`Customer since ${formatDate(c.createdAt)}`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-fit space-y-4 rounded border border-outline-variant bg-surface-container p-5">
          <div><p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Email</p><a href={`mailto:${c.email}`} className="mt-0.5 flex items-center gap-2 break-all text-sm hover:text-accent"><Mail className="h-3.5 w-3.5 shrink-0" /> {c.email}</a></div>
          <div><p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Phone / WhatsApp</p><p className="mono mt-0.5 flex items-center gap-2 text-sm"><Phone className="h-3.5 w-3.5" /> {c.phone}</p></div>
          <div><p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Address</p><p dir="auto" className="mt-0.5 whitespace-pre-line text-sm">{c.address || '—'}</p></div>
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-label-md uppercase tracking-wider text-success-on hover:text-white"><MessageCircle className="h-4 w-4" /> Message on WhatsApp</a>}
          <div className="grid grid-cols-2 gap-3 border-t border-outline-variant pt-4">
            <div><p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Requests</p><p className="mono text-2xl">{orders.length}</p></div>
            <div><p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Confirmed value</p><p className="mono text-2xl">{formatMoney(total, orders[0]?.currency ?? 'USD')}</p></div>
          </div>
        </div>
        <div className="overflow-hidden rounded border border-outline-variant bg-surface-container lg:col-span-2">
          <div className="card-header"><h2 className="text-headline-sm">Order requests</h2></div>
          {!orders.length ? (
            <p className="p-5 text-sm text-on-surface-variant">This customer hasn't created any order requests yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead><tr className="table-head"><th className="px-5 py-3">Order ref</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Items</th><th className="px-3 py-3">Total</th><th className="px-5 py-3">Status</th></tr></thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-high">
                      <td className="px-5 py-3"><Link to={`/admin/orders?selected=${o.id}`} className="mono text-xs hover:text-accent">{o.orderReference}</Link></td>
                      <td className="px-3 py-3 text-xs text-on-surface-variant">{formatDate(o.createdAt)}</td>
                      <td className="mono px-3 py-3 text-xs">{o.items?.reduce((n, i) => n + i.quantity, 0)}</td>
                      <td className="mono px-3 py-3">{formatMoney(o.total, o.currency)}</td>
                      <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
