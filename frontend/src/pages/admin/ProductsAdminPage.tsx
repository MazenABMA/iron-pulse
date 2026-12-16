import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ImagePlus, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { api, ApiError, assetUrl, toQuery } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useDebounce } from '../../hooks/useDebounce';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useToast } from '../../context/ToastContext';
import { useSettings } from '../../context/SettingsContext';
import type { Category, Pagination as P, Product } from '../../types';
import { formatMoney } from '../../utils/format';
import { AdminHeader } from '../../layouts/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea, Toggle } from '../../components/ui/Field';
import { Alert, EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { AvailabilityBadge, Pagination } from '../../components/ui/Misc';
import { ProductImage } from '../../components/product/ProductImage';

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
interface FormState { name: string; description: string; price: string; categoryId: string; isAvailable: boolean; isFeatured: boolean }
const EMPTY: FormState = { name: '', description: '', price: '', categoryId: '', isAvailable: true, isFeatured: false };

function ProductForm({ product, categories, onClose, onSaved }: { product: Product | null; categories: Category[]; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(product ? { name: product.name, description: product.description, price: String(product.price), categoryId: product.categoryId ?? '', isAvailable: product.isAvailable, isFeatured: product.isFeatured } : EMPTY);
    setFile(null);
    setPreview(null);
    setRemoveImage(false);
    setErrors({});
    setFormError('');
  }, [product]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!TYPES.includes(f.type)) return setErrors((e) => ({ ...e, image: 'Use a JPEG, PNG or WEBP image' }));
    if (f.size > MAX_BYTES) return setErrors((e) => ({ ...e, image: 'Image must be 5 MB or smaller' }));
    setErrors((e) => ({ ...e, image: '' }));
    setFile(f);
    setRemoveImage(false);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = 'Name is required';
    if (form.description.trim().length < 5) errs.description = 'Add a short description';
    const price = Number(form.price);
    if (!form.price || Number.isNaN(price) || price <= 0) errs.price = 'Enter a price greater than 0';
    else if (!/^\d+(\.\d{1,2})?$/.test(form.price.trim())) errs.price = 'Use at most 2 decimals';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setFormError('');
    try {
      const body = { name: form.name.trim(), description: form.description.trim(), price: form.price.trim(), categoryId: form.categoryId || null, isAvailable: form.isAvailable, isFeatured: form.isFeatured };
      const saved = product ? await api.put<{ product: Product }>(`/admin/products/${product.id}`, body) : await api.post<{ product: Product }>('/admin/products', body);
      const id = saved.product.id;
      if (file) {
        const fd = new FormData();
        fd.append('image', file);
        try {
          await api.post(`/admin/products/${id}/image`, fd);
        } catch (err) {
          toast.error('Product saved, but the image upload failed', err instanceof ApiError ? err.message : undefined);
        }
      } else if (removeImage && product?.image) {
        await api.del(`/admin/products/${id}/image`);
      }
      toast.success(product ? 'Product updated' : 'Product created', body.name);
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        setFormError(err.message);
      } else setFormError('Could not save product');
    } finally {
      setSaving(false);
    }
  };

  const currentImg = preview ?? (!removeImage ? assetUrl(product?.image) : null);

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 md:grid-cols-5">
      <div className="md:col-span-2">
        <p className="label">Product image</p>
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}
          className="group relative flex aspect-[4/5] cursor-pointer items-center justify-center overflow-hidden rounded border border-dashed border-outline bg-surface-lowest transition-colors duration-state hover:border-on-surface-variant"
        >
          {currentImg ? (
            <img src={currentImg} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="text-center text-on-surface-variant">
              <ImagePlus className="mx-auto h-8 w-8" strokeWidth={1.25} />
              <p className="mt-2 text-xs">Click or drop an image</p>
              <p className="mt-1 text-[11px] text-steel-600">JPEG, PNG, WEBP · max 5 MB</p>
            </div>
          )}
          {currentImg && <span className="absolute inset-x-0 bottom-0 bg-black/70 py-2 text-center text-label-sm uppercase tracking-wider opacity-0 transition-opacity duration-state group-hover:opacity-100">Replace image</span>}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        {errors.image && <p className="mt-1.5 text-xs text-danger-on">{errors.image}</p>}
        {currentImg && (
          <button type="button" onClick={() => { setFile(null); setPreview(null); setRemoveImage(true); }} className="mt-2 inline-flex items-center gap-1 text-xs text-on-surface-variant hover:text-accent">
            <X className="h-3 w-3" /> Remove image
          </button>
        )}
      </div>
      <div className="space-y-4 md:col-span-3">
        {formError && <Alert tone="error">{formError}</Alert>}
        <Input label="Product name" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} maxLength={120} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Price" name="price" inputMode="decimal" placeholder="0.00" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} error={errors.price} />
          <Select label="Category" name="categoryId" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} error={errors.categoryId}>
            <option value="">Uncategorized</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <Textarea label="Description" name="description" rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} error={errors.description} maxLength={4000} />
        <Toggle checked={form.isAvailable} onChange={(v) => setForm({ ...form, isAvailable: v })} label="Available" description="Unavailable products are visible but can't be added to carts. Availability is managed manually — orders never change it." />
        <Toggle checked={form.isFeatured} onChange={(v) => setForm({ ...form, isFeatured: v })} label="Featured" description="Show this product in the homepage “Featured gear” section." />
        <div className="flex justify-end gap-3 border-t border-outline-variant pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{product ? 'Save changes' : 'Create product'}</Button>
        </div>
      </div>
    </form>
  );
}

export default function ProductsAdminPage() {
  useDocumentTitle('Product management');
  const toast = useToast();
  const { settings } = useSettings();
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim());
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setPage(1), [q, category]);
  const cats = useFetch(() => api.get<{ categories: Category[] }>('/categories'), []);
  const { data, loading, error, reload } = useFetch(() => api.get<{ products: Product[]; pagination: P }>(`/admin/products${toQuery({ search: q, category, page, limit: 20 })}`), [q, category, page]);
  const money = (v: number) => formatMoney(v, settings.currency);

  const openNew = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (p: Product) => { setEditing(p); setFormOpen(true); };

  const toggleAvailability = async (p: Product) => {
    try {
      await api.put(`/admin/products/${p.id}`, { name: p.name, description: p.description, price: p.price, categoryId: p.categoryId, isAvailable: !p.isAvailable, isFeatured: p.isFeatured });
      toast.success(`${p.name} is now ${p.isAvailable ? 'unavailable' : 'available'}`);
      reload();
    } catch (e) {
      toast.error('Update failed', e instanceof ApiError ? e.message : undefined);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.del(`/admin/products/${deleting.id}`);
      toast.success('Product deleted', deleting.name);
      setDeleting(null);
      reload();
    } catch (e) {
      toast.error('Delete failed', e instanceof ApiError ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const iconBtn = 'flex h-8 w-8 items-center justify-center rounded border transition-colors duration-state';

  return (
    <>
      <AdminHeader title="Product management" subtitle="Add, edit, and toggle catalog availability for customer order requests." actions={<Button onClick={openNew} icon={<Plus className="h-4 w-4" />}>Add product</Button>} />

      <div className="overflow-hidden rounded border border-outline-variant bg-surface-container">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant p-4">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products…" className="input h-9 pl-9" aria-label="Search products" />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input h-9 w-auto py-0 text-xs" aria-label="Filter by category">
            <option value="">All categories</option>
            {cats.data?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : error ? (
          <div className="p-4"><ErrorState message={error.message} onRetry={reload} /></div>
        ) : !data?.products.length ? (
          <div className="p-4"><EmptyState title={q || category ? 'No matching products' : 'No products yet'} message={q || category ? 'Try another search or category.' : 'Create your first product to start taking order requests.'} action={!q && !category && <Button onClick={openNew} icon={<Plus className="h-4 w-4" />}>Add product</Button>} /></div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead><tr className="table-head"><th className="px-4 py-3">Product</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">Price</th><th className="px-3 py-3">Availability</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
                <tbody>
                  {data.products.map((p) => (
                    <tr key={p.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-high">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <ProductImage src={p.image} alt="" className="h-11 w-9 shrink-0 rounded-sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{p.name}</p>
                            {p.isFeatured && <p className="text-label-sm uppercase tracking-wider text-accent">Featured</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-on-surface-variant">{p.category?.name ?? '—'}</td>
                      <td className="mono px-3 py-3">{money(p.price)}</td>
                      <td className="px-3 py-3"><button onClick={() => toggleAvailability(p)} title="Toggle availability"><AvailabilityBadge available={p.isAvailable} /></button></td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openEdit(p)} className={`${iconBtn} border-outline-variant bg-surface-high hover:bg-surface-highest`} aria-label={`Edit ${p.name}`}><Pencil className="h-3.5 w-3.5" /></button>
                          <button onClick={() => setDeleting(p)} className={`${iconBtn} border-primary/40 bg-primary-container text-danger-on hover:bg-primary hover:text-white`} aria-label={`Delete ${p.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile cards (Stitch mobile 11) */}
            <ul className="space-y-3 p-3 md:hidden">
              {data.products.map((p) => (
                <li key={p.id} className="rounded border border-outline-variant bg-surface-high p-3">
                  <div className="flex gap-3">
                    <ProductImage src={p.image} alt="" className="h-16 w-14 shrink-0 rounded-sm" />
                    <div className="min-w-0">
                      <AvailabilityBadge available={p.isAvailable} />
                      <p className="mt-1 truncate font-semibold">{p.name}</p>
                      <p className="mono text-xs text-on-surface-variant">{money(p.price)}</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-outline-variant pt-3">
                    <Button size="sm" variant="secondary" onClick={() => openEdit(p)} icon={<Pencil className="h-3.5 w-3.5" />}>Edit</Button>
                    <Button size="sm" variant="danger" onClick={() => setDeleting(p)} icon={<Trash2 className="h-3.5 w-3.5" />}>Delete</Button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-outline-variant px-4 pb-4"><Pagination pagination={data.pagination} label="products" onPage={setPage} /></div>
          </>
        )}
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit product' : 'Add product'} size="lg">
        <ProductForm product={editing} categories={cats.data?.categories ?? []} onClose={() => setFormOpen(false)} onSaved={reload} />
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Delete product"
        message={<>Delete <strong className="text-on-surface">{deleting?.name}</strong>? It will be removed from the catalog and customer carts. Existing order requests keep their snapshot of the name and price.</>}
      />
    </>
  );
}
