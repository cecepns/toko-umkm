import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Upload,
  X,
  Image as ImageIcon,
  BadgeCheck,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import {
  requestGet,
  requestPost,
  requestPut,
  requestDelete,
  getErrorMessage,
} from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah } from '@/utils/format';
import { confirmToast } from '@/utils/confirmToast';
import { useDebounce } from '@/hooks/useDebounce';
import AdminLayout from '@/components/AdminLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const ICON_OPTIONS = [
  { value: 'Apple', label: 'Apple (Buah & Sayur)' },
  { value: 'ShoppingBasket', label: 'ShoppingBasket (Sembako)' },
  { value: 'Utensils', label: 'Utensils (Makanan & Minuman)' },
  { value: 'Shirt', label: 'Shirt (Fashion & Aksesoris)' },
  { value: 'Home', label: 'Home (Rumah Tangga)' },
  { value: 'Smartphone', label: 'Smartphone (Elektronik)' },
  { value: 'ShoppingBag', label: 'ShoppingBag (Umum)' },
  { value: 'Gift', label: 'Gift (Promo / Paket)' },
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
  const [iconName, setIconName] = useState('ShoppingBag');
  const [hasMembership, setHasMembership] = useState(false);
  const [membershipFee, setMembershipFee] = useState('20000');
  const [isActive, setIsActive] = useState(1);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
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
    setIconName('ShoppingBag');
    setHasMembership(false);
    setMembershipFee('20000');
    setIsActive(1);
    setImageFile(null);
    setImagePreview('');
    setRemoveImage(false);
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setIconName(cat.icon_name || 'ShoppingBag');
    setHasMembership(Boolean(cat.has_membership));
    setMembershipFee(String(Number(cat.membership_fee) > 0 ? Number(cat.membership_fee) : 20000));
    setIsActive(cat.is_active ? 1 : 0);
    setImageFile(null);
    setImagePreview(cat.image_url ? resolveAssetUrl(cat.image_url) : '');
    setRemoveImage(false);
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
      formData.append('has_membership', hasMembership ? '1' : '0');
      formData.append('membership_fee', hasMembership ? String(Number(membershipFee || 20000)) : '0');
      formData.append('is_active', String(isActive));
      if (imageFile) {
        formData.append('image', imageFile);
      } else if (removeImage) {
        formData.append('remove_image', '1');
      }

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
            <EmptyState title="Belum ada kategori" description="Tambahkan kategori produk untuk toko Anda." />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Icon</th>
                      <th className="py-3 pr-4 font-semibold">Kategori</th>
                      <th className="py-3 pr-4 font-semibold">Program Member</th>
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
                          <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center overflow-hidden p-1">
                            {cat.image_url ? (
                              <img
                                src={resolveAssetUrl(cat.image_url)}
                                alt={cat.name}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <ImageIcon className="w-5 h-5 text-slate-300" />
                            )}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-bold text-slate-900">{cat.name}</p>
                          {cat.description && (
                            <p className="text-xs text-slate-500 line-clamp-1">{cat.description}</p>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          {cat.has_membership ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                              <BadgeCheck className="w-3.5 h-3.5" />
                              {formatRupiah(cat.membership_fee || 20000)}/bln
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">-</span>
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
              placeholder="Contoh: Buah & Sayur"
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
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Upload Gambar Icon Kategori (Rekomendasi PNG/JPG/WEBP 1:1)
            </label>
            <div className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70">
              {imagePreview ? (
                <div className="relative shrink-0">
                  <img
                    src={imagePreview}
                    alt="Preview Icon Kategori"
                    className="w-16 h-16 rounded-xl object-contain bg-white border border-slate-200 p-1"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview('');
                      setRemoveImage(true);
                    }}
                    title="Hapus gambar icon"
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-300 shrink-0">
                  <ImageIcon className="w-6 h-6" />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer shadow-2xs">
                  <Upload className="w-4 h-4 text-brand-700" />
                  {imagePreview ? 'Ganti Icon Gambar' : 'Unggah Icon Gambar'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setImageFile(file);
                        setImagePreview(URL.createObjectURL(file));
                        setRemoveImage(false);
                      }
                    }}
                  />
                </label>
                <p className="text-[11px] text-slate-500">
                  Icon gambar tampil di beranda seperti kartu kategori marketplace.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Icon Cadangan (Lucide)
              </label>
              <AppSelect
                options={ICON_OPTIONS}
                value={ICON_OPTIONS.find((o) => o.value === iconName) || ICON_OPTIONS[6]}
                onChange={(opt) => setIconName(opt ? opt.value : 'ShoppingBag')}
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

          {/* Tautan Member Kategori */}
          <div className="p-3.5 rounded-xl bg-brand-50/60 border border-brand-200/80 space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hasMembership}
                onChange={(e) => setHasMembership(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-brand-700 focus:ring-brand-600"
              />
              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Tautkan Gabung Member Bulanan
                </span>
                <span className="block text-[11px] text-slate-500">
                  Saat kategori diklik di beranda, muncul form daftar member (KTP &amp; NIK).
                </span>
              </div>
            </label>

            {hasMembership && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Biaya Member per Bulan (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={membershipFee}
                  onChange={(e) => setMembershipFee(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold focus:outline-none focus:border-brand-600"
                />
              </div>
            )}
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
