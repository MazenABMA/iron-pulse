import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { api, toQuery } from '../services/api';
import { useFetch } from '../hooks/useFetch';
import { useDebounce } from '../hooks/useDebounce';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { Category, Pagination as P, Product } from '../types';
import { Page, PageHeader, Pagination } from '../components/ui/Misc';
import { EmptyState, ErrorState } from '../components/ui/Feedback';
import { ProductCard, ProductGridSkeleton } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { cn } from '../utils/format';

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name A–Z' },
];

export default function ProductsPage() {
  useDocumentTitle('Products');
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'newest';
  const page = Number(params.get('page') ?? '1') || 1;
  const [search, setSearch] = useState(params.get('search') ?? '');
  const debounced = useDebounce(search.trim(), 350);

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get('search') ?? '') !== debounced) update({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const cats = useFetch(() => api.get<{ categories: Category[] }>('/categories'), []);
  const { data, loading, error, reload } = useFetch(
    () => api.get<{ products: Product[]; pagination: P }>(`/products${toQuery({ search: params.get('search'), category, sort, page, limit: 12 })}`),
    [params.toString()],
  );

  return (
    <Page>
      <PageHeader
        title="Products catalog"
        subtitle="Select performance apparel and lifting gear for your order request."
        actions={
          <select value={sort} onChange={(e) => update({ sort: e.target.value })} className="input h-9 w-auto py-0 pr-8 text-xs" aria-label="Sort products">
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        }
      />

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search compression, tanks, wraps…" className="input h-10 pl-9 pr-9" aria-label="Search products" maxLength={100} />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface" aria-label="Clear search">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1">
          {[{ id: '', name: 'All gear' }, ...(cats.data?.categories ?? [])].map((c) => (
            <button
              key={c.id || 'all'}
              onClick={() => update({ category: c.id })}
              className={cn('chip h-9 shrink-0', category === c.id ? 'border-primary bg-primary text-white' : 'border-outline-variant bg-surface-high text-on-surface hover:bg-surface-highest')}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <ProductGridSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : !data?.products.length ? (
        <EmptyState
          icon={<Search className="h-10 w-10" strokeWidth={1.25} />}
          title="No products found"
          message="Try a different search term or category."
          action={<Button variant="secondary" onClick={() => { setSearch(''); setParams({}, { replace: true }); }}>Clear filters</Button>}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
          <Pagination pagination={data.pagination} label="products" onPage={(p) => { update({ page: String(p) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
        </>
      )}
    </Page>
  );
}
