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
import SafeImage from '@/components/SafeImage';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const STATUS_OPTIONS = [
  { value: 1, label: 'Aktif' },
  { value: 0, label: 'Nonaktif' },
];

export default function AdminBannersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(1);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.BANNERS.LIST, {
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
    fetchBanners();
  }, [fetchBanners]);

  const openCreateModal = () => {
    setEditing(null);
    setTitle('');
    setSubtitle('');
    setLinkUrl('');
    setSortOrder('0');
    setIsActive(1);
    setImageFile(null);
    setImagePreview('');
    setModalOpen(true);
  };

  const openEditModal = (banner) => {
    setEditing(banner);
    setTitle(banner.title || '');
    setSubtitle(banner.subtitle || '');
    setLinkUrl(banner.link_url || '');
    setSortOrder(String(banner.sort_order ?? 0));
    setIsActive(banner.is_active ? 1 : 0);
    setImageFile(null);
    setImagePreview(banner.image_url ? resolveAssetUrl(banner.image_url) : '');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editing && !imageFile) {
      toast.error('Gambar banner wajib diunggah');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('subtitle', subtitle.trim());
      formData.append('link_url', linkUrl.trim());
      formData.append('sort_order', String(sortOrder || 0));
      formData.append('is_active', String(isActive));
      if (imageFile) formData.append('image', imageFile);

      if (editing) {
        await requestPut(API_ENDPOINTS.BANNERS.DETAIL(editing.id), formData);
        toast.success('Banner berhasil diperbarui');
      } else {
        await requestPost(API_ENDPOINTS.BANNERS.LIST, formData);
        toast.success('Banner berhasil ditambahkan');
      }
      setModalOpen(false);
      fetchBanners();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (banner) => {
    confirmToast({
      title: 'Hapus Banner',
      message: `Hapus banner "${banner.title}"?`,
      onConfirm: async () => {
        try {
          await requestDelete(API_ENDPOINTS.BANNERS.DETAIL(banner.id));
          toast.success('Banner dihapus');
          fetchBanners();
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      },
    });
  };

  return (
    <AdminLayout title="Kelola Banner">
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
              placeholder="Cari judul banner..."
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tambah Banner
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          {loading ? (
            <LoadingSpinner text="Memuat banner..." />
          ) : items.length === 0 ? (
            <EmptyState
              title="Belum ada banner"
              description="Jika belum ada banner aktif, bagian banner tidak akan ditampilkan di halaman utama."
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Banner</th>
                      <th className="py-3 pr-4 font-semibold">Judul</th>
                      <th className="py-3 pr-4 font-semibold">Urutan</th>
                      <th className="py-3 pr-4 font-semibold">Status</th>
                      <th className="py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((banner) => (
                      <tr key={banner.id}>
                        <td className="py-3 pr-4">
                          <div className="w-28 h-14 rounded-xl bg-slate-100 border border-slate-200/70 overflow-hidden flex items-center justify-center">
                            <SafeImage
                              src={banner.image_url ? resolveAssetUrl(banner.image_url) : ''}
                              alt={banner.title || `Banner ${banner.id}`}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          {banner.title ? (
                            <p className="font-bold text-slate-900">{banner.title}</p>
                          ) : (
                            <p className="text-xs italic text-slate-400">Tanpa judul (hanya gambar)</p>
                          )}
                          {banner.subtitle && (
                            <p className="text-xs text-slate-500 line-clamp-1">{banner.subtitle}</p>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{banner.sort_order}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-bold ${
                              banner.is_active
                                ? 'bg-brand-50 text-brand-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {banner.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(banner)}
                              className="p-2 rounded-lg text-slate-600 hover:text-brand-700 hover:bg-brand-50"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(banner)}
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
        title={editing ? 'Edit Banner' : 'Tambah Banner'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Judul Banner (Opsional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Kosongkan jika hanya ingin menampilkan gambar"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Subjudul (Opsional)
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Deskripsi singkat promo"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Link Tujuan (Opsional)
              </label>
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="/katalog"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Urutan</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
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

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Gambar Banner {editing ? '(Opsional jika tidak diubah)' : '*'}
            </label>
            <div className="space-y-2.5">
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Preview Banner"
                  className="w-full max-h-48 rounded-xl object-contain border border-slate-200 bg-slate-100"
                />
              )}
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                <Upload className="w-4 h-4 text-brand-700" />
                {imagePreview ? 'Ganti Gambar Banner' : 'Unggah Gambar Banner'}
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
