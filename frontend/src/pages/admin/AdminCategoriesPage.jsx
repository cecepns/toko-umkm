import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Loader2, Upload } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import {
  requestGet,
  requestPost,
  requestPut,
  requestDelete,
  getErrorMessage,
} from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { confirmToast } from '@/utils/confirmToast';
import { useDebounce } from '@/hooks/useDebounce';
import AdminLayout from '@/components/AdminLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const ICON_OPTIONS = [
  { value: 'Sprout', label: 'Sprout (Pupuk/Tunas)' },
  { value: 'ShieldCheck', label: 'ShieldCheck (Obat/Perlindungan)' },
  { value: 'Wheat', label: 'Wheat (Benih/Padi)' },
  { value: 'Wrench', label: 'Wrench (Alat Tani)' },
  { value: 'Droplets', label: 'Droplets (Hidroponik/Cair)' },
  { value: 'Layers', label: 'Layers (Mulsa/Media)' },
];

const STATUS_OPTIONS = [
  { value: 1, label: 'Aktif' },
  { value: 0, label: 'Nonaktif' },
];

export default function AdminCategoriesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState('Sprout');
  const [isActive, setIsActive] = useState(1);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.CATEGORIES.LIST, {
        page,
        limit,
        search: debouncedSearch || undefined,
      });
      setItems(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const openCreateModal = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setIconName('Sprout');
    setIsActive(1);
    setImageFile(null);
    setImagePreview('');
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setIconName(cat.icon_name || 'Sprout');
    setIsActive(cat.is_active ? 1 : 0);
    setImageFile(null);
    setImagePreview(cat.image_url ? resolveAssetUrl(cat.image_url) : '');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Nama kategori wajib diisi');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('description', description.trim());
      formData.append('icon_name', iconName);
      formData.append('is_active', String(isActive));
      if (imageFile) formData.append('image', imageFile);

      if (editing) {
        await requestPut(API_ENDPOINTS.CATEGORIES.DETAIL(editing.id), formData);
        toast.success('Kategori berhasil diperbarui');
      } else {
        await requestPost(API_ENDPOINTS.CATEGORIES.LIST, formData);
        toast.success('Kategori berhasil ditambahkan');
      }
      setModalOpen(false);
      fetchCategories();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (cat) => {
    confirmToast({
      title: 'Hapus Kategori',
      message: `Hapus kategori "${cat.name}"? Sub kategori di dalamnya juga akan terhapus.`,
      onConfirm: async () => {
        try {
          await requestDelete(API_ENDPOINTS.CATEGORIES.DETAIL(cat.id));
          toast.success('Kategori dihapus');
          fetchCategories();
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      },
    });
  };

  return (
    <AdminLayout title="Kelola Kategori">
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari kategori..."
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tambah Kategori
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          {loading ? (
            <LoadingSpinner text="Memuat kategori..." />
          ) : items.length === 0 ? (
            <EmptyState title="Belum ada kategori" description="Tambahkan kategori produk pertanian." />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Kategori</th>
                      <th className="py-3 pr-4 font-semibold">Sub Kategori</th>
                      <th className="py-3 pr-4 font-semibold">Produk</th>
                      <th className="py-3 pr-4 font-semibold">Status</th>
                      <th className="py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((cat) => (
                      <tr key={cat.id}>
                        <td className="py-3 pr-4">
                          <p className="font-bold text-slate-900">{cat.name}</p>
                          {cat.description && (
                            <p className="text-xs text-slate-500 line-clamp-1">{cat.description}</p>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{cat.sub_categories_count || 0}</td>
                        <td className="py-3 pr-4 text-slate-600">{cat.products_count || 0}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-bold ${
                              cat.is_active
                                ? 'bg-brand-50 text-brand-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {cat.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(cat)}
                              className="p-2 rounded-lg text-slate-600 hover:text-brand-700 hover:bg-brand-50"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(cat)}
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
        title={editing ? 'Edit Kategori' : 'Tambah Kategori'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nama Kategori *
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Icon</label>
              <AppSelect
                options={ICON_OPTIONS}
                value={ICON_OPTIONS.find((o) => o.value === iconName) || ICON_OPTIONS[0]}
                onChange={(opt) => setIconName(opt ? opt.value : 'Sprout')}
                isSearchable={false}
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
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Gambar Kategori (Opsional)
            </label>
            <div className="flex items-center gap-3">
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                />
              )}
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                <Upload className="w-4 h-4" />
                Pilih Gambar
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setImageFile(file);
                      setImagePreview(URL.createObjectURL(file));
                    }
                  }}
                />
              </label>
            </div>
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
