import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { errorMessageFrom, notifyToast } from '@/shared/lib/toast/toast';
import { getErrorStatus } from '@/shared/lib/api/api-error';
import { useAdminCategories, useCreateCategory, useDeleteCategory, useUpdateCategory, type AdminCategory } from '../../../../entities/category/api/category.queries';
import { validateCategory, type CategoryFormValues } from '../components/category-validation';

const LIMIT = 25;
const emptyForm: CategoryFormValues = { name: '', description: '' };

function DialogShell({ children }: { children: ReactNode }) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4">{children}</div>;
}

function CategoryFormDialog({ category, categories, onClose }: { category: AdminCategory | null; categories: AdminCategory[]; onClose: () => void }) {
  const editing = Boolean(category);
  const [values, setValues] = useState<CategoryFormValues>(category ? { name: category.name, description: category.description || '' } : emptyForm);
  const [touched, setTouched] = useState({ name: false, description: false });
  const [errors, setErrors] = useState<Partial<Record<keyof CategoryFormValues, string>>>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const pending = create.isPending || update.isPending;
  const changed = !editing || values.name !== category?.name || values.description !== (category?.description || '');

  useEffect(() => { nameRef.current?.focus(); }, []);
  const validate = (next = values) => {
    const result = validateCategory(next, categories, category?.id);
    setErrors(result.errors);
    return result;
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const result = validate();
    setTouched({ name: true, description: true });
    if (Object.keys(result.errors).length) { nameRef.current?.focus(); return; }
    try {
      if (editing && category) {
        await update.mutateAsync({ id: category.id, name: result.values.name, description: result.values.description });
        notifyToast({ id: 'category-success', title: 'Category updated', description: 'Category “' + result.values.name + '” updated.', variant: 'success', duration: 4000 });
      } else {
        const payload: { name: string; description?: string } = { name: result.values.name };
        if (result.values.description) payload.description = result.values.description;
        await create.mutateAsync(payload);
        notifyToast({ id: 'category-success', title: 'Category added', description: 'Category “' + result.values.name + '” added.', variant: 'success', duration: 4000 });
      }
      onClose();
    } catch (error) {
      const status = getErrorStatus(error);
      if (status === 409) {
        setErrors((current) => ({ ...current, name: 'A category with this name already exists.' }));
        nameRef.current?.focus();
      } else if (status === 404) {
        notifyToast({ id: 'category-not-found', title: 'Category no longer exists', description: 'The category no longer exists. The list has been refreshed.', variant: 'warning', duration: 6000 });
        onClose();
      } else if (status !== 401) {
        notifyToast({ id: 'category-error', title: editing ? 'Couldn’t update category' : 'Couldn’t add category', description: errorMessageFrom(error), variant: 'destructive', duration: 8000 });
      }
    }
  };
  return <DialogShell><form role="dialog" aria-modal="true" aria-labelledby="category-form-title" onSubmit={submit} className="w-full max-w-lg rounded-admin-panel border border-admin-border bg-admin-surface p-6 text-admin-text shadow-lg">
    <div className="flex items-start justify-between gap-4"><div><h2 id="category-form-title" className="text-lg font-semibold">{editing ? 'Edit category' : 'Add category'}</h2><p className="mt-1 text-sm text-admin-text-secondary">Manage the category name and description.</p></div><button type="button" aria-label="Close dialog" disabled={pending} onClick={onClose} className="grid h-9 w-9 place-items-center rounded-admin-control text-admin-text-muted hover:bg-admin-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary"><X size={16} /></button></div>
    <div className="mt-6 grid gap-4">
      <label className="grid gap-1 text-sm font-medium">Name <span><span aria-hidden="true" className="text-admin-danger">*</span><span className="sr-only"> required</span><input ref={nameRef} required value={values.name} onBlur={() => { setTouched((v) => ({ ...v, name: true })); validate(); }} onChange={(e) => { const next = { ...values, name: e.target.value }; setValues(next); if (touched.name) validate(next); }} aria-invalid={Boolean(touched.name && errors.name)} aria-describedby={errors.name ? 'category-name-error' : undefined} className="h-9 rounded-admin-control border border-admin-border-strong bg-admin-surface px-3 text-sm font-normal outline-none focus:border-admin-primary focus:ring-2 focus:ring-admin-primary/40" />{touched.name && errors.name && <span id="category-name-error" className="text-xs font-normal text-admin-danger">{errors.name}</span>}</span></label>
      <label className="grid gap-1 text-sm font-medium">Description <span className="text-xs font-normal text-admin-text-muted">(optional)</span><textarea rows={3} maxLength={500} value={values.description} onBlur={() => { setTouched((v) => ({ ...v, description: true })); validate(); }} onChange={(e) => { const next = { ...values, description: e.target.value }; setValues(next); if (touched.description) validate(next); }} aria-invalid={Boolean(touched.description && errors.description)} aria-describedby={errors.description ? 'category-description-error' : undefined} className="rounded-admin-control border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm font-normal outline-none focus:border-admin-primary focus:ring-2 focus:ring-admin-primary/40" /><span className="text-xs font-normal text-admin-text-muted">{values.description.length} / 500</span>{touched.description && errors.description && <span id="category-description-error" className="text-xs font-normal text-admin-danger">{errors.description}</span>}</label>
    </div>
    <div className="mt-6 flex justify-end gap-2 border-t border-admin-border pt-4"><button type="button" disabled={pending} onClick={onClose} className="h-9 rounded-admin-control border border-admin-border-strong px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary">Cancel</button><button type="submit" disabled={pending || !changed} className="inline-flex h-9 items-center gap-2 rounded-admin-control bg-admin-primary px-3 text-sm font-medium text-white hover:bg-admin-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary disabled:opacity-60">{pending && <RefreshCw size={14} className="animate-spin" aria-hidden="true" />}{editing ? 'Save changes' : 'Add category'}</button></div>
  </form></DialogShell>;
}

function DeleteCategoryDialog({ category, onClose, onDeleted }: { category: AdminCategory; onClose: () => void; onDeleted: () => void }) {
  const mutation = useDeleteCategory();
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { cancelRef.current?.focus(); }, []);
  const submit = async () => {
    if (mutation.isPending) return;
    try {
      await mutation.mutateAsync(category.id);
      notifyToast({ id: 'category-success', title: 'Category deleted', description: 'Category “' + category.name + '” deleted.', variant: 'success', duration: 4000 });
      onDeleted();
    } catch (error) {
      const status = getErrorStatus(error);
      if (status === 404) {
        notifyToast({ id: 'category-not-found', title: 'Category no longer exists', description: 'The category no longer exists. The list has been refreshed.', variant: 'warning', duration: 6000 });
        onDeleted();
      } else if (status === 401) {
        return;
      } else {
        notifyToast({ id: 'category-delete-error', title: status === 409 ? 'Category is in use' : 'Couldn’t delete category', description: status === 409 ? 'Reassign software before deleting this category.' : status === 403 ? "You don't have permission to delete categories." : errorMessageFrom(error), variant: status === 409 ? 'warning' : 'destructive', duration: 8000 });
      }
    }
  };
  return <DialogShell><div role="dialog" aria-modal="true" aria-labelledby="delete-category-title" className="w-full max-w-sm rounded-admin-panel border border-admin-border bg-admin-surface p-6 shadow-lg"><h2 id="delete-category-title" className="text-lg font-semibold">Delete “{category.name}”?</h2><p className="mt-2 text-sm text-admin-text-secondary">This permanently removes the category. This can&apos;t be undone.</p><div className="mt-6 flex justify-end gap-2"><button ref={cancelRef} type="button" onClick={onClose} disabled={mutation.isPending} className="h-9 rounded-admin-control border border-admin-border-strong px-3 text-sm font-medium">Cancel</button><button type="button" onClick={submit} disabled={mutation.isPending} className="inline-flex h-9 items-center gap-2 rounded-admin-control bg-admin-danger px-3 text-sm font-medium text-white disabled:opacity-60">{mutation.isPending && <RefreshCw size={14} className="animate-spin" aria-hidden="true" />} Delete category</button></div></div></DialogShell>;
}

export default function CategoriesSection() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const search = params.get('q') || '';
  const page = Math.max(1, Number(params.get('page') || 1));
  const query = useAdminCategories({ limit: LIMIT, offset: (page - 1) * LIMIT });
  const rows = query.data?.items || [];
  const filtered = rows.filter((item) => (item.name + ' ' + (item.description || '')).toLowerCase().includes(search.toLowerCase()));
  const [dialog, setDialog] = useState<'add' | AdminCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { titleRef.current?.focus(); }, []);
  const updateSearch = (value: string) => {
    const next = new URLSearchParams(location.search);
    if (value) next.set('q', value); else next.delete('q');
    next.delete('page');
    navigate(location.pathname + (next.toString() ? '?' + next.toString() : '') + location.hash, { replace: true });
  };
  const updatePage = (value: number) => navigate(location.pathname + '?page=' + value + (search ? '&q=' + encodeURIComponent(search) : '') + location.hash);
  return <section className="grid gap-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-medium uppercase tracking-wide text-admin-primary">Catalog</p><h1 ref={titleRef} tabIndex={-1} className="text-2xl font-semibold leading-8 text-admin-text">Categories</h1><p className="mt-1 text-sm text-admin-text-secondary">Organize the software listed on Techpulse.</p></div><button type="button" onClick={() => setDialog('add')} className="inline-flex h-9 items-center gap-2 rounded-admin-control bg-admin-primary px-3 text-sm font-medium text-white hover:bg-admin-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary"><Plus size={16} /> Add category</button></header>
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="relative w-full max-w-sm"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-admin-text-muted" aria-hidden="true" /><input aria-label="Search categories" value={search} onChange={(e) => updateSearch(e.target.value)} placeholder="Search categories" className="h-9 w-full rounded-admin-control border border-admin-border-strong bg-admin-surface pl-9 pr-3 text-sm outline-none focus:border-admin-primary focus:ring-2 focus:ring-admin-primary/40" /></div><span className="text-xs tabular-nums text-admin-text-muted">{query.data?.total || filtered.length} categories</span></div>
    <div className="overflow-hidden rounded-admin-panel border border-admin-border bg-admin-surface">{query.isLoading ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-10 animate-pulse rounded-admin-control bg-admin-surface-muted" />)}</div> : query.isError ? <div className="p-8 text-center"><p className="text-sm text-admin-danger">Couldn&apos;t load categories. Please try again.</p><button type="button" onClick={() => query.refetch()} className="mt-3 h-9 rounded-admin-control border border-admin-border-strong px-3 text-sm">Retry</button></div> : filtered.length === 0 ? <div className="p-8 text-center"><p className="text-sm font-medium text-admin-text">{search ? 'No categories match “' + search + '”.' : 'No categories yet. Add one to start organizing software.'}</p><button type="button" onClick={() => search ? updateSearch('') : setDialog('add')} className="mt-3 h-9 rounded-admin-control border border-admin-border-strong px-3 text-sm">{search ? 'Clear search' : 'Add category'}</button></div> : <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm"><thead className="bg-admin-surface-muted text-left text-xs font-medium text-admin-text-secondary"><tr><th scope="col" className="px-3 py-3">Name</th><th scope="col" className="px-3 py-3 text-right">Updated</th><th scope="col" className="px-3 py-3 text-right">Actions</th></tr></thead><tbody>{filtered.map((category) => <tr key={category.id} className="border-t border-admin-border hover:bg-admin-surface-muted"><td className="max-w-md px-3 py-3"><div className="truncate font-medium text-admin-text" title={category.name}>{category.name}</div><div className="truncate text-xs text-admin-text-secondary" title={category.description || ''}>{category.description || 'No description'}</div></td><td className="whitespace-nowrap px-3 py-3 text-right text-xs tabular-nums text-admin-text-muted">{new Date(category.updated_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td><td className="px-3 py-3"><div className="flex justify-end gap-1"><button type="button" aria-label={'Edit ' + category.name} title={'Edit ' + category.name} onClick={() => setDialog(category)} className="grid h-8 w-8 place-items-center rounded-admin-control text-admin-text-secondary hover:bg-admin-primary-soft hover:text-admin-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary"><Pencil size={16} /></button><button type="button" aria-label={'Delete ' + category.name} title={'Delete ' + category.name} onClick={() => setDeleteTarget(category)} className="grid h-8 w-8 place-items-center rounded-admin-control text-admin-text-secondary hover:bg-admin-danger-bg hover:text-admin-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-danger"><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div>}</div>
    {query.data && query.data.total > LIMIT && <div className="flex items-center justify-between text-xs text-admin-text-muted"><span>{(page - 1) * LIMIT + 1}-{Math.min(page * LIMIT, query.data.total)} of {query.data.total}</span><div className="flex gap-2"><button type="button" disabled={!query.data.has_prev} onClick={() => updatePage(page - 1)} className="h-8 rounded-admin-control border border-admin-border-strong px-3 disabled:opacity-50">Previous</button><button type="button" disabled={!query.data.has_next} onClick={() => updatePage(page + 1)} className="h-8 rounded-admin-control border border-admin-border-strong px-3 disabled:opacity-50">Next</button></div></div>}
    {dialog && <CategoryFormDialog category={dialog === 'add' ? null : dialog} categories={rows} onClose={() => setDialog(null)} />}
    {deleteTarget && <DeleteCategoryDialog category={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={() => { setDeleteTarget(null); query.refetch(); }} />}
  </section>;
}
