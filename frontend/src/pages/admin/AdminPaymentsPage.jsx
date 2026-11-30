import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Upload,
  CreditCard,
  QrCode,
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
import { confirmToast } from '@/utils/confirmToast';
import { useDebounce } from '@/hooks/useDebounce';
import AdminLayout from '@/components/AdminLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const TYPE_FILTER_OPTIONS = [
  { value: '', label: 'Semua Metode' },
  { value: 'bank_transfer', label: 'Transfer Bank' },
  { value: 'qris', label: 'QRIS' },
];

const TYPE_OPTIONS = [
  { value: 'bank_transfer', label: 'Transfer Bank' },
  { value: 'qris', label: 'QRIS (Upload Gambar)' },
];

const STATUS_OPTIONS = [
  { value: 1, label: 'Aktif' },
  { value: 0, label: 'Nonaktif' },
];

export default function AdminPaymentsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [type, setType] = useState('bank_transfer');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(1);
  const [qrisFile, setQrisFile] = useState(null);
  const [qrisPreview, setQrisPreview] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.PAYMENT_ACCOUNTS.LIST, {
        page,
        limit,
        search: debouncedSearch || undefined,
        type: typeFilter || undefined,
      });
      setItems(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, typeFilter]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const openCreateModal = () => {
    setEditing(null);
    setType('bank_transfer');
    setBankName('');
    setAccountNumber('');
    setAccountHolder('');
    setNotes('');
    setIsActive(1);
    setQrisFile(null);
    setQrisPreview('');
    setModalOpen(true);
  };

  const openEditModal = (acc) => {
    setEditing(acc);
    setType(acc.type);
    setBankName(acc.bank_name || '');
    setAccountNumber(acc.account_number || '');
    setAccountHolder(acc.account_holder || '');
    setNotes(acc.notes || '');
    setIsActive(acc.is_active ? 1 : 0);
    setQrisFile(null);
    setQrisPreview(acc.qris_image_url ? resolveAssetUrl(acc.qris_image_url) : '');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!bankName.trim()) {
      toast.error('Nama bank atau QRIS wajib diisi');
      return;
    }
    if (type === 'bank_transfer' && (!accountNumber.trim() || !accountHolder.trim())) {
      toast.error('Nomor rekening dan nama pemilik wajib diisi');
      return;
    }
    if (type === 'qris' && !qrisFile && !qrisPreview) {
      toast.error('Gambar QRIS wajib diunggah');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('type', type);
      formData.append('bank_name', bankName.trim());
      formData.append('account_number', accountNumber.trim());
      formData.append('account_holder', accountHolder.trim());
      formData.append('notes', notes.trim());
      formData.append('is_active', String(isActive));
      if (qrisFile) formData.append('qris_image', qrisFile);

      if (editing) {
        await requestPut(API_ENDPOINTS.PAYMENT_ACCOUNTS.DETAIL(editing.id), formData);
        toast.success('Rekening pembayaran diperbarui');
      } else {
        await requestPost(API_ENDPOINTS.PAYMENT_ACCOUNTS.LIST, formData);
        toast.success('Rekening pembayaran ditambahkan');
      }
      setModalOpen(false);
      fetchPayments();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (acc) => {
    confirmToast({
      title: 'Hapus Rekening Pembayaran',
      message: `Hapus metode pembayaran "${acc.bank_name}"?`,
      onConfirm: async () => {
        try {
          await requestDelete(API_ENDPOINTS.PAYMENT_ACCOUNTS.DETAIL(acc.id));
          toast.success('Rekening pembayaran dihapus');
          fetchPayments();
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      },
    });
  };

  return (
    <AdminLayout title="Kelola Rekening & QRIS">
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
                placeholder="Cari bank atau pemilik..."
                className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            <div className="w-full sm:w-52">
              <AppSelect
                options={TYPE_FILTER_OPTIONS}
                value={TYPE_FILTER_OPTIONS.find((o) => o.value === typeFilter) || TYPE_FILTER_OPTIONS[0]}
                onChange={(opt) => {
                  setTypeFilter(opt ? opt.value : '');
                  setPage(1);
                }}
                isSearchable={false}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tambah Rekening / QRIS
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          {loading ? (
            <LoadingSpinner text="Memuat rekening pembayaran..." />
          ) : items.length === 0 ? (
            <EmptyState
              title="Belum ada rekening pembayaran"
              description="Tambahkan rekening bank atau QRIS toko."
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Metode</th>
                      <th className="py-3 pr-4 font-semibold">Nomor / QRIS</th>
                      <th className="py-3 pr-4 font-semibold">Atas Nama</th>
                      <th className="py-3 pr-4 font-semibold">Status</th>
                      <th className="py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((acc) => (
                      <tr key={acc.id}>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            {acc.type === 'qris' ? (
                              <QrCode className="w-4 h-4 text-brand-700 shrink-0" />
                            ) : (
                              <CreditCard className="w-4 h-4 text-brand-700 shrink-0" />
                            )}
                            <span className="font-bold text-slate-900">{acc.bank_name}</span>
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          {acc.type === 'qris' ? (
                            acc.qris_image_url ? (
                              <img
                                src={resolveAssetUrl(acc.qris_image_url)}
                                alt={acc.bank_name}
                                className="w-12 h-12 rounded-lg object-contain border border-slate-200 bg-white p-0.5"
                              />
                            ) : (
                              '-'
                            )
                          ) : (
                            <span className="font-mono font-semibold text-slate-800">
                              {acc.account_number}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-slate-700">{acc.account_holder || '-'}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-bold ${
                              acc.is_active
                                ? 'bg-brand-50 text-brand-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {acc.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(acc)}
                              className="p-2 rounded-lg text-slate-600 hover:text-brand-700 hover:bg-brand-50"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(acc)}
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
        title={editing ? 'Edit Rekening / QRIS' : 'Tambah Rekening / QRIS'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Tipe Pembayaran *
            </label>
            <AppSelect
              options={TYPE_OPTIONS}
              value={TYPE_OPTIONS.find((o) => o.value === type) || TYPE_OPTIONS[0]}
              onChange={(opt) => setType(opt ? opt.value : 'bank_transfer')}
              isSearchable={false}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {type === 'qris' ? 'Nama Merchant QRIS *' : 'Nama Bank *'}
            </label>
            <input
              type="text"
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder={type === 'qris' ? 'QRIS UD. Maha Tani' : 'Contoh: Bank BRI'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          {type === 'bank_transfer' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nomor Rekening *
              </label>
              <input
                type="text"
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="5890-01-012345-53-1"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Atas Nama {type === 'bank_transfer' ? '*' : '(Opsional)'}
            </label>
            <input
              type="text"
              required={type === 'bank_transfer'}
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
              placeholder="UD. MAHA TANI"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          {type === 'qris' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Upload Gambar QRIS *
              </label>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                {qrisPreview && (
                  <img
                    src={qrisPreview}
                    alt="Preview QRIS"
                    className="w-28 h-28 rounded-xl object-contain border border-slate-200 bg-white p-1"
                  />
                )}
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                  <Upload className="w-4 h-4 text-brand-700" />
                  {qrisPreview ? 'Ganti Gambar QRIS' : 'Unggah Gambar QRIS'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setQrisFile(file);
                        setQrisPreview(URL.createObjectURL(file));
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
