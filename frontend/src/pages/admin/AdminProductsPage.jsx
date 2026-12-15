import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Upload,
  Star,
  X,
  Image as ImageIcon,
  Video,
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
import SafeImage from '@/components/SafeImage';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const STATUS_OPTIONS = [
  { value: 1, label: 'Aktif' },
  { value: 0, label: 'Nonaktif' },
];

const FEATURED_OPTIONS = [
  { value: 1, label: 'Produk Terlaris / Unggulan' },
  { value: 0, label: 'Reguler' },
];

export default function AdminProductsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [filterCategoryId, setFilterCategoryId] = useState(null);
  const [filterSubCategoryId, setFilterSubCategoryId] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [subCategoryId, setSubCategoryId] = useState(null);
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [unit, setUnit] = useState('Pcs');
  const [weightGram, setWeightGram] = useState('500');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(0);
  const [isActive, setIsActive] = useState(1);

  // Multi-image state
  const [existingImages, setExistingImages] = useState([]);
  const [deletedImageIds, setDeletedImageIds] = useState([]);
  const [primaryImageId, setPrimaryImageId] = useState(null);
  const [newFiles, setNewFiles] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);
  const [primaryNewIndex, setPrimaryNewIndex] = useState(0);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState('');
  const [removeVideo, setRemoveVideo] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [catRes, subRes] = await Promise.all([
          requestGet(API_ENDPOINTS.CATEGORIES.LIST, { limit: 100 }),
          requestGet(API_ENDPOINTS.SUB_CATEGORIES.LIST, { limit: 100 }),
        ]);
        setCategories(catRes.data || []);
        setSubCategories(subRes.data || []);
      } catch {
        // Ignore
      }
    };
    loadRefs();
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.PRODUCTS.LIST, {
        page,
        limit,
        search: debouncedSearch || undefined,
        category_id: filterCategoryId || undefined,
        sub_category_id: filterSubCategoryId || undefined,
      });
      setItems(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, filterCategoryId, filterSubCategoryId]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));
  const filterSubOptions = (
    filterCategoryId
      ? subCategories.filter((s) => s.category_id === filterCategoryId)
      : subCategories
  ).map((s) => ({ value: s.id, label: s.name }));

  const modalSubOptions = (
    categoryId ? subCategories.filter((s) => s.category_id === categoryId) : []
  ).map((s) => ({ value: s.id, label: s.name }));

  const openCreateModal = () => {
    setEditing(null);
    setName('');
    setSku('');
    setCategoryId(categories[0]?.id || null);
    setSubCategoryId(null);
    setPrice('');
    setDiscountPrice('');
    setStock('10');
    setUnit('Pcs');
    setWeightGram('500');
    setDescription('');
    setIsFeatured(0);
    setIsActive(1);
    setExistingImages([]);
    setDeletedImageIds([]);
    setPrimaryImageId(null);
    setNewFiles([]);
    setNewPreviews([]);
    setPrimaryNewIndex(0);
    setVideoFile(null);
    setVideoPreview('');
    setRemoveVideo(false);
    setModalOpen(true);
  };

  const openEditModal = (prod) => {
    setEditing(prod);
    setName(prod.name);
    setSku(prod.sku || '');
    setCategoryId(prod.category_id);
    setSubCategoryId(prod.sub_category_id || null);
    setPrice(String(prod.price || ''));
    setDiscountPrice(prod.discount_price ? String(prod.discount_price) : '');
    setStock(String(prod.stock ?? 0));
    setUnit(prod.unit || 'Pcs');
    setWeightGram(String(prod.weight_gram ?? 500));
    setDescription(prod.description || '');
    setIsFeatured(prod.is_featured ? 1 : 0);
    setIsActive(prod.is_active ? 1 : 0);

    const imgs = prod.images || [];
    setExistingImages(imgs);
    setDeletedImageIds([]);
    const primary = imgs.find((im) => im.is_primary) || imgs[0];
    setPrimaryImageId(primary ? primary.id : null);
    setNewFiles([]);
    setNewPreviews([]);
    setPrimaryNewIndex(0);
    setVideoFile(null);
    setVideoPreview(prod.video_url ? resolveAssetUrl(prod.video_url) : '');
    setRemoveVideo(false);
    setModalOpen(true);
  };

  const handleVideoSelected = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Ukuran video maksimal 50 MB');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      if (probe.duration > 60.5) {
        URL.revokeObjectURL(objectUrl);
        toast.error('Durasi video maksimal 1 menit (60 detik)');
        return;
      }
      setVideoFile(file);
      setVideoPreview(objectUrl);
      setRemoveVideo(false);
    };
    probe.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      toast.error('File video tidak dapat dibaca. Gunakan format MP4/WEBM.');
    };
    probe.src = objectUrl;
  };

  const handleFilesSelected = (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    setNewFiles((prev) => [...prev, ...selected]);
    const urls = selected.map((file) => URL.createObjectURL(file));
    setNewPreviews((prev) => [...prev, ...urls]);
    e.target.value = '';
  };

  const removeNewFile = (idx) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
    setNewPreviews((prev) => prev.filter((_, i) => i !== idx));
    if (primaryNewIndex >= idx && primaryNewIndex > 0) {
      setPrimaryNewIndex((p) => p - 1);
    }
  };

  const removeExistingImage = (imgId) => {
    setExistingImages((prev) => prev.filter((im) => im.id !== imgId));
    setDeletedImageIds((prev) => [...prev, imgId]);
    if (primaryImageId === imgId) {
      setPrimaryImageId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!categoryId || !name.trim() || !price) {
      toast.error('Kategori, nama produk, dan harga wajib diisi');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('category_id', String(categoryId));
      if (subCategoryId) formData.append('sub_category_id', String(subCategoryId));
      formData.append('name', name.trim());
      formData.append('sku', sku.trim());
      formData.append('price', String(price));
      if (discountPrice) formData.append('discount_price', String(discountPrice));
      formData.append('stock', String(stock || 0));
      formData.append('unit', unit.trim() || 'Pcs');
      formData.append('weight_gram', String(weightGram || 500));
      formData.append('description', description.trim());
      formData.append('is_featured', String(isFeatured));
      formData.append('is_active', String(isActive));

      if (editing) {
        if (deletedImageIds.length > 0) {
          formData.append('deleted_image_ids', JSON.stringify(deletedImageIds));
        }
        if (primaryImageId) {
          formData.append('primary_image_id', String(primaryImageId));
        }
      } else {
        formData.append('primary_index', String(primaryNewIndex));
      }

      newFiles.forEach((file) => {
        formData.append('images', file);
      });
      if (videoFile) {
        formData.append('video', videoFile);
      } else if (editing && removeVideo) {
        formData.append('remove_video', '1');
      }

      if (editing) {
        await requestPut(API_ENDPOINTS.PRODUCTS.DETAIL(editing.id), formData);
        toast.success('Produk berhasil diperbarui');
      } else {
        await requestPost(API_ENDPOINTS.PRODUCTS.LIST, formData);
        toast.success('Produk berhasil ditambahkan');
      }

      setModalOpen(false);
      fetchProducts();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (prod) => {
    confirmToast({
      title: 'Hapus Produk',
      message: `Hapus produk "${prod.name}" beserta seluruh fotonya?`,
      onConfirm: async () => {
        try {
          await requestDelete(API_ENDPOINTS.PRODUCTS.DETAIL(prod.id));
          toast.success('Produk dihapus');
          fetchProducts();
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      },
    });
  };

  return (
    <AdminLayout title="Kelola Produk">
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari nama atau SKU..."
                  className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <AppSelect
                options={categoryOptions}
                value={categoryOptions.find((o) => o.value === filterCategoryId) || null}
                onChange={(opt) => {
                  setFilterCategoryId(opt ? opt.value : null);
                  setFilterSubCategoryId(null);
                  setPage(1);
                }}
                placeholder="Filter Kategori"
                isClearable
              />

              <AppSelect
                options={filterSubOptions}
                value={filterSubOptions.find((o) => o.value === filterSubCategoryId) || null}
                onChange={(opt) => {
                  setFilterSubCategoryId(opt ? opt.value : null);
                  setPage(1);
                }}
                placeholder="Filter Sub Kategori"
                isClearable
              />
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
              Tambah Produk
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          {loading ? (
            <LoadingSpinner text="Memuat produk..." />
          ) : items.length === 0 ? (
            <EmptyState title="Belum ada produk" description="Tambahkan produk baru untuk toko Anda." />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Produk</th>
                      <th className="py-3 pr-4 font-semibold">Kategori</th>
                      <th className="py-3 pr-4 font-semibold">Harga</th>
                      <th className="py-3 pr-4 font-semibold">Stok</th>
                      <th className="py-3 pr-4 font-semibold">Foto</th>
                      <th className="py-3 pr-4 font-semibold">Status</th>
                      <th className="py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((prod) => (
                      <tr key={prod.id}>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200/60 overflow-hidden shrink-0 flex items-center justify-center">
                              <SafeImage
                                src={prod.primary_image ? resolveAssetUrl(prod.primary_image) : ''}
                                alt={prod.name}
                                className="w-full h-full object-cover"
                                fallbackClassName="w-5 h-5 text-slate-300"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 line-clamp-1">{prod.name}</p>
                              <p className="text-xs text-slate-500">
                                {prod.sku || '-'} • {prod.unit}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-slate-800">{prod.category_name}</p>
                          {prod.sub_category_name && (
                            <p className="text-xs text-slate-500">{prod.sub_category_name}</p>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          {prod.discount_price ? (
                            <div>
                              <span className="font-bold text-brand-800 block">
                                {formatRupiah(prod.discount_price)}
                              </span>
                              <span className="text-xs text-slate-400 line-through">
                                {formatRupiah(prod.price)}
                              </span>
                            </div>
                          ) : (
                            <span className="font-bold text-slate-900">
                              {formatRupiah(prod.price)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-slate-700">{prod.stock}</td>
                        <td className="py-3 pr-4 text-xs font-semibold text-slate-600">
                          {prod.images?.length || 0} foto
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-bold ${
                              prod.is_active
                                ? 'bg-brand-50 text-brand-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {prod.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(prod)}
                              className="p-2 rounded-lg text-slate-600 hover:text-brand-700 hover:bg-brand-50"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(prod)}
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

      {/* Create/Edit Product Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Produk' : 'Tambah Produk Baru'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Kategori *
              </label>
              <AppSelect
                options={categoryOptions}
                value={categoryOptions.find((o) => o.value === categoryId) || null}
                onChange={(opt) => {
                  setCategoryId(opt ? opt.value : null);
                  setSubCategoryId(null);
                }}
                placeholder="Pilih Kategori"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Sub Kategori
              </label>
              <AppSelect
                options={modalSubOptions}
                value={modalSubOptions.find((o) => o.value === subCategoryId) || null}
                onChange={(opt) => setSubCategoryId(opt ? opt.value : null)}
                placeholder="Pilih Sub Kategori"
                isClearable
                isDisabled={!categoryId}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nama Produk *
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
              <label className="block text-xs font-semibold text-slate-600 mb-1">SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="PPK-NPK-01"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Harga Normal (Rp) *</label>
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Harga Promo (Merah)</label>
              <input
                type="number"
                min={0}
                value={discountPrice}
                onChange={(e) => setDiscountPrice(e.target.value)}
                placeholder="Opsional"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Stok *</label>
              <input
                type="number"
                required
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Satuan *</label>
              <input
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="1 Liter / 5 Kg"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Berat (Gram)</label>
              <input
                type="number"
                min={1}
                value={weightGram}
                onChange={(e) => setWeightGram(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Tipe Tampil</label>
              <AppSelect
                options={FEATURED_OPTIONS}
                value={FEATURED_OPTIONS.find((o) => o.value === isFeatured) || FEATURED_OPTIONS[1]}
                onChange={(opt) => setIsFeatured(opt ? opt.value : 0)}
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
            <label className="block text-xs font-semibold text-slate-600 mb-1">Deskripsi</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          {/* Multiple Images Upload */}
          <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Foto Produk (Bisa lebih dari 1 gambar)
                </p>
                <p className="text-[11px] text-slate-500">
                  Klik ikon bintang untuk memilih foto utama.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Tambah Foto
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleFilesSelected}
                />
              </label>
            </div>

            {(existingImages.length > 0 || newPreviews.length > 0) && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                {existingImages.map((img) => {
                  const isPrim = primaryImageId === img.id;
                  return (
                    <div
                      key={img.id}
                      className={`relative aspect-square rounded-xl overflow-hidden border-2 bg-slate-100 flex items-center justify-center ${
                        isPrim ? 'border-brand-600' : 'border-slate-200'
                      }`}
                    >
                      <SafeImage
                        src={resolveAssetUrl(img.image_url)}
                        alt="Produk"
                        className="w-full h-full object-cover"
                        fallbackClassName="w-6 h-6 text-slate-300"
                      />
                      <button
                        type="button"
                        onClick={() => setPrimaryImageId(img.id)}
                        title="Jadikan foto utama"
                        className={`absolute top-1 left-1 p-1 rounded-md ${
                          isPrim ? 'bg-brand-700 text-white' : 'bg-white/80 text-slate-600'
                        }`}
                      >
                        <Star className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeExistingImage(img.id)}
                        title="Hapus foto"
                        className="absolute top-1 right-1 p-1 rounded-md bg-rose-600 text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}

                {newPreviews.map((url, idx) => {
                  const isPrim = !editing && primaryNewIndex === idx;
                  return (
                    <div
                      key={url}
                      className={`relative aspect-square rounded-xl overflow-hidden border-2 bg-white ${
                        isPrim ? 'border-brand-600' : 'border-slate-200'
                      }`}
                    >
                      <img src={url} alt="Baru" className="w-full h-full object-cover" />
                      {!editing && (
                        <button
                          type="button"
                          onClick={() => setPrimaryNewIndex(idx)}
                          title="Jadikan foto utama"
                          className={`absolute top-1 left-1 p-1 rounded-md ${
                            isPrim ? 'bg-brand-700 text-white' : 'bg-white/80 text-slate-600'
                          }`}
                        >
                          <Star className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeNewFile(idx)}
                        title="Hapus foto"
                        className="absolute top-1 right-1 p-1 rounded-md bg-rose-600 text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Product Video Upload (Max 1 Minute) */}
          <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Video Produk (Opsional, Maks. 1 Menit)
                </p>
                <p className="text-[11px] text-slate-500">
                  Format MP4/WEBM/MOV, durasi maksimal 60 detik.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">
                <Video className="w-3.5 h-3.5 text-brand-700" />
                {videoPreview ? 'Ganti Video' : 'Tambah Video'}
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/ogg"
                  className="hidden"
                  onChange={handleVideoSelected}
                />
              </label>
            </div>

            {videoPreview && (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-black">
                <video src={videoPreview} controls className="w-full max-h-48 object-contain" />
                <button
                  type="button"
                  onClick={() => {
                    setVideoFile(null);
                    setVideoPreview('');
                    setRemoveVideo(true);
                  }}
                  className="absolute top-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold shadow"
                >
                  <X className="w-3.5 h-3.5" />
                  Hapus Video
                </button>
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
              Simpan Produk
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
