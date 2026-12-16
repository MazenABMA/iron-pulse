import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Users } from 'lucide-react';
import { api, toQuery } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useDebounce } from '../../hooks/useDebounce';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import type { CustomerRow, Pagination as P } from '../../types';
import { formatDate } from '../../utils/format';
import { AdminHeader } from '../../layouts/AdminLayout';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { Pagination } from '../../components/ui/Misc';

export default function CustomersPage() {
  useDocumentTitle('Customers');
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim());
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [q]);
  const { data, loading, error, reload } = useFetch(() => api.get<{ customers: CustomerRow[]; pagination: P }>(`/admin/customers${toQuery({ search: q, page, limit: 20 })}`), [q, page]);

  return (
    <>
      <AdminHeader title="Customers" subtitle="Registered customer accounts and their order request history." />
      <div className="overflow-hidden rounded border border-outline-variant bg-surface-container">
        <div className="border-b border-outline-variant p-4">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or phone…" className="input h-9 pl-9" aria-label="Search customers" />
          </div>
        </div>
        {loading ? (
          <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-11" />)}</div>
        ) : error ? (
          <div className="p-4"><ErrorState message={error.message} onRetry={reload} /></div>
        ) : !data?.customers.length ? (
          <div className="p-4"><EmptyState icon={<Users className="h-10 w-10" strokeWidth={1.25} />} title={q ? 'No matching customers' : 'No customers yet'} /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead><tr className="table-head"><th className="px-4 py-3">Name</th><th className="px-3 py-3">Email</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Orders</th><th className="px-4 py-3">Joined</th></tr></thead>
                <tbody>
                  {data.customers.map((c) => (
                    <tr key={c.id} onClick={() => navigate(`/admin/customers/${c.id}`)} className="cursor-pointer border-b border-outline-variant transition-colors duration-state last:border-0 hover:bg-surface-high">
                      <td className="px-4 py-3 font-semibold">{c.name}</td>
                      <td className="px-3 py-3 text-on-surface-variant">{c.email}</td>
                      <td className="mono px-3 py-3 text-xs">{c.phone}</td>
                      <td className="mono px-3 py-3">{c.orderCount}</td>
                      <td className="px-4 py-3 text-xs text-on-surface-variant">{formatDate(c.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-outline-variant px-4 pb-4"><Pagination pagination={data.pagination} label="customers" onPage={setPage} /></div>
          </>
        )}
      </div>
    </>
  );
}
