import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Loader2 } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import {
  requestGet,
  requestPost,
  requestPut,
  requestDelete,
  getErrorMessage,
} from '@/utils/request';
import { confirmToast } from '@/utils/confirmToast';
import { useDebounce } from '@/hooks/useDebounce';
import AdminLayout from '@/components/AdminLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const STATUS_OPTIONS = [
  { value: 1, label: 'Aktif' },
  { value: 0, label: 'Nonaktif' },
];

export default function AdminSubCategoriesPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [filterCategoryId, setFilterCategoryId] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [categoryId, setCategoryId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await requestGet(API_ENDPOINTS.CATEGORIES.LIST, { limit: 100 });
        setCategories(res.data || []);
      } catch {
        // Ignore
      }
    };
    loadCategories();
  }, []);

  const fetchSubCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.SUB_CATEGORIES.LIST, {
        page,
        limit,
        search: debouncedSearch || undefined,
        category_id: filterCategoryId || undefined,
      });
      setItems(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, filterCategoryId]);

  useEffect(() => {
    fetchSubCategories();
  }, [fetchSubCategories]);

  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));

  const openCreateModal = () => {
    setEditing(null);
    setCategoryId(categories[0]?.id || null);
    setName('');
    setDescription('');
    setIsActive(1);
    setModalOpen(true);
  };

  const openEditModal = (sub) => {
    setEditing(sub);
    setCategoryId(sub.category_id);
    setName(sub.name);
    setDescription(sub.description || '');
    setIsActive(sub.is_active ? 1 : 0);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!categoryId || !name.trim()) {
      toast.error('Kategori induk dan nama sub kategori wajib diisi');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category_id: categoryId,
        name: name.trim(),
        description: description.trim(),
        is_active: isActive,
      };
      if (editing) {
        await requestPut(API_ENDPOINTS.SUB_CATEGORIES.DETAIL(editing.id), payload);
        toast.success('Sub kategori diperbarui');
      } else {
        await requestPost(API_ENDPOINTS.SUB_CATEGORIES.LIST, payload);
        toast.success('Sub kategori ditambahkan');
      }
      setModalOpen(false);
      fetchSubCategories();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (sub) => {
    confirmToast({
      title: 'Hapus Sub Kategori',
      message: `Hapus sub kategori "${sub.name}"?`,
      onConfirm: async () => {
        try {
          await requestDelete(API_ENDPOINTS.SUB_CATEGORIES.DETAIL(sub.id));
          toast.success('Sub kategori dihapus');
          fetchSubCategories();
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      },
    });
  };

  return (
    <AdminLayout title="Kelola Sub Kategori">
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari sub kategori..."
                className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            <div className="w-full sm:w-56">
              <AppSelect
                options={categoryOptions}
                value={categoryOptions.find((o) => o.value === filterCategoryId) || null}
                onChange={(opt) => {
                  setFilterCategoryId(opt ? opt.value : null);
                  setPage(1);
                }}
                placeholder="Filter Kategori"
                isClearable
              />
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tambah Sub Kategori
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          {loading ? (
            <LoadingSpinner text="Memuat sub kategori..." />
          ) : items.length === 0 ? (
            <EmptyState title="Belum ada sub kategori" description="Tambahkan sub kategori baru." />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Sub Kategori</th>
                      <th className="py-3 pr-4 font-semibold">Kategori Induk</th>
                      <th className="py-3 pr-4 font-semibold">Produk</th>
                      <th className="py-3 pr-4 font-semibold">Status</th>
                      <th className="py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((sub) => (
                      <tr key={sub.id}>
                        <td className="py-3 pr-4">
                          <p className="font-bold text-slate-900">{sub.name}</p>
                          {sub.description && (
                            <p className="text-xs text-slate-500 line-clamp-1">{sub.description}</p>
                          )}
                        </td>
                        <td className="py-3 pr-4 font-medium text-brand-700">
                          {sub.category_name}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{sub.products_count || 0}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-bold ${
                              sub.is_active
                                ? 'bg-brand-50 text-brand-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {sub.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(sub)}
                              className="p-2 rounded-lg text-slate-600 hover:text-brand-700 hover:bg-brand-50"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(sub)}
                              className="p-2 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={pagination.page}
                limit={pagination.limit}
                total={pagination.total}
                totalPages={pagination.totalPages}
                onPageChange={(p) => setPage(p)}
                onLimitChange={(l) => {
                  setLimit(l);
                  setPage(1);
                }}
              />
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Sub Kategori' : 'Tambah Sub Kategori'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Kategori Induk *
            </label>
            <AppSelect
              options={categoryOptions}
              value={categoryOptions.find((o) => o.value === categoryId) || null}
              onChange={(opt) => setCategoryId(opt ? opt.value : null)}
              placeholder="Pilih Kategori Induk"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nama Sub Kategori *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Deskripsi</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
            <AppSelect
              options={STATUS_OPTIONS}
              value={STATUS_OPTIONS.find((o) => o.value === isActive) || STATUS_OPTIONS[0]}
              onChange={(opt) => setIsActive(opt ? opt.value : 1)}
              isSearchable={false}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
