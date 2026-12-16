import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useToast } from '../../context/ToastContext';
import type { Category } from '../../types';
import { AdminHeader } from '../../layouts/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Field';
import { Alert, EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';

export default function CategoriesPage() {
  useDocumentTitle('Categories');
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => api.get<{ categories: Category[] }>('/categories'), []);
  const [editing, setEditing] = useState<Category | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  const openForm = (c: Category | null) => {
    setEditing(c);
    setForm({ name: c?.name ?? '', description: c?.description ?? '' });
    setErrors({});
    setFormError('');
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setErrors({ name: 'Name is required' });
    setSaving(true);
    setFormError('');
    try {
      const body = { name: form.name.trim(), description: form.description.trim() || null };
      if (editing) await api.put(`/admin/categories/${editing.id}`, body);
      else await api.post('/admin/categories', body);
      toast.success(editing ? 'Category updated' : 'Category created', body.name);
      setOpen(false);
      reload();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        setFormError(err.status === 409 ? 'A category with this name already exists' : err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.del(`/admin/categories/${deleting.id}`);
      toast.success('Category deleted');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error('Delete failed', err instanceof ApiError ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AdminHeader title="Categories" subtitle="Organize the catalog. Customers filter products by these categories." actions={<Button onClick={() => openForm(null)} icon={<Plus className="h-4 w-4" />}>Add category</Button>} />
      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : !data?.categories.length ? (
        <EmptyState icon={<Tag className="h-10 w-10" strokeWidth={1.25} />} title="No categories yet" action={<Button onClick={() => openForm(null)}>Add category</Button>} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.categories.map((c) => (
            <div key={c.id} className="flex flex-col rounded border border-outline-variant bg-surface-container p-5 transition-colors duration-state hover:border-outline">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-headline text-headline-sm text-on-surface">{c.name}</p>
                  <p className="mono mt-1 text-[11px] uppercase text-on-surface-variant">{c.productCount ?? 0} products</p>
                </div>
                <Tag className="h-4 w-4 shrink-0 text-primary" />
              </div>
              <p className="mt-3 line-clamp-2 flex-1 text-xs text-on-surface-variant">{c.description || 'No description'}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-outline-variant pt-4">
                <Button size="sm" variant="secondary" onClick={() => openForm(c)} icon={<Pencil className="h-3.5 w-3.5" />}>Edit</Button>
                <Button size="sm" variant="danger" onClick={() => setDeleting(c)} icon={<Trash2 className="h-3.5 w-3.5" />}>Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit category' : 'Add category'}>
        <form onSubmit={submit} className="space-y-4" noValidate>
          {formError && <Alert tone="error">{formError}</Alert>}
          <Input label="Name" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} maxLength={60} autoFocus />
          <Textarea label="Description (optional)" name="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} error={errors.description} maxLength={500} />
          <div className="flex justify-end gap-3 border-t border-outline-variant pt-4">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={confirmDelete} loading={busy} title="Delete category" message={<>Delete <strong className="text-on-surface">{deleting?.name}</strong>? Its {deleting?.productCount ?? 0} products stay in the catalog as uncategorized.</>} />
    </>
  );
}
