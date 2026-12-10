import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Search,
  Eye,
  Trash2,
  Loader2,
  CreditCard,
  Wallet,
  BadgeCheck,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import {
  requestGet,
  requestPatch,
  requestDelete,
  getErrorMessage,
} from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import {
  formatRupiah,
  formatDate,
  MEMBERSHIP_STATUS_META,
  MEMBERSHIP_PAYMENT_META,
} from '@/utils/format';
import { confirmToast } from '@/utils/confirmToast';
import { useDebounce } from '@/hooks/useDebounce';
import AdminLayout from '@/components/AdminLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Semua Status' },
  { value: 'pending', label: 'Menunggu Verifikasi' },
  { value: 'active', label: 'Member Aktif' },
  { value: 'expired', label: 'Masa Aktif Habis' },
  { value: 'rejected', label: 'Ditolak' },
];

const PAYMENT_FILTER_OPTIONS = [
  { value: '', label: 'Semua Metode' },
  { value: 'potongan_atm', label: 'Potongan Langsung ATM' },
  { value: 'potongan_manual', label: 'Potongan Manual' },
];

const UPDATE_STATUS_OPTIONS = STATUS_FILTER_OPTIONS.filter((o) => o.value !== '');

export default function AdminMembershipsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [selectedMember, setSelectedMember] = useState(null);
  const [nextStatus, setNextStatus] = useState('pending');
  const [adminNotes, setAdminNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchMemberships = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.MEMBERSHIPS.LIST, {
        page,
        limit,
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        payment_method: paymentFilter || undefined,
      });
      setItems(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, paymentFilter]);

  useEffect(() => {
    fetchMemberships();
  }, [fetchMemberships]);

  const openDetailModal = (member) => {
    setSelectedMember(member);
    setNextStatus(member.status);
    setAdminNotes(member.notes || '');
  };

  const handleUpdateStatus = async () => {
    if (!selectedMember) return;
    setUpdating(true);
    try {
      const res = await requestPatch(API_ENDPOINTS.MEMBERSHIPS.UPDATE_STATUS(selectedMember.id), {
        status: nextStatus,
        notes: adminNotes.trim() || null,
      });
      toast.success('Status keanggotaan diperbarui');
      setSelectedMember(res.data);
      fetchMemberships();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = (member) => {
    confirmToast({
      title: 'Hapus Data Member',
      message: `Hapus pendaftaran member "${member.ktp_name}" (NIK: ${member.nik})?`,
      onConfirm: async () => {
        try {
          await requestDelete(API_ENDPOINTS.MEMBERSHIPS.DELETE(member.id));
          toast.success('Data member dihapus');
          fetchMemberships();
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      },
    });
  };

  return (
    <AdminLayout title="Kelola Member Buah & Sayur">
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama KTP, NIK, kode..."
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <AppSelect
            options={STATUS_FILTER_OPTIONS}
            value={
              STATUS_FILTER_OPTIONS.find((o) => o.value === statusFilter) ||
              STATUS_FILTER_OPTIONS[0]
            }
            onChange={(opt) => {
              setStatusFilter(opt ? opt.value : '');
              setPage(1);
            }}
            isSearchable={false}
          />

          <AppSelect
            options={PAYMENT_FILTER_OPTIONS}
            value={
              PAYMENT_FILTER_OPTIONS.find((o) => o.value === paymentFilter) ||
              PAYMENT_FILTER_OPTIONS[0]
            }
            onChange={(opt) => {
              setPaymentFilter(opt ? opt.value : '');
              setPage(1);
            }}
            isSearchable={false}
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          {loading ? (
            <LoadingSpinner text="Memuat data member..." />
          ) : items.length === 0 ? (
            <EmptyState
              icon={BadgeCheck}
              title="Belum ada pendaftar member"
              description="Pendaftar member Buah & Sayur (Rp 20.000/bulan) akan muncul di sini."
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Kode &amp; Tanggal</th>
                      <th className="py-3 pr-4 font-semibold">Nama KTP &amp; NIK</th>
                      <th className="py-3 pr-4 font-semibold">Metode Potongan</th>
                      <th className="py-3 pr-4 font-semibold">Iuran</th>
                      <th className="py-3 pr-4 font-semibold">Status</th>
                      <th className="py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((member) => {
                      const meta =
                        MEMBERSHIP_STATUS_META[member.status] || MEMBERSHIP_STATUS_META.pending;
                      return (
                        <tr key={member.id}>
                          <td className="py-3 pr-4">
                            <p className="font-bold text-slate-900">{member.member_code}</p>
                            <p className="text-xs text-slate-500">
                              {formatDate(member.created_at)}
                            </p>
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-bold text-slate-800">{member.ktp_name}</p>
                            <p className="text-xs font-mono text-slate-500">NIK: {member.nik}</p>
                            {member.phone && (
                              <p className="text-xs text-slate-500">{member.phone}</p>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-xs">
                            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                              {member.payment_method === 'potongan_atm' ? (
                                <CreditCard className="w-3.5 h-3.5 text-brand-700" />
                              ) : (
                                <Wallet className="w-3.5 h-3.5 text-brand-700" />
                              )}
                              <span>
                                {MEMBERSHIP_PAYMENT_META[member.payment_method] ||
                                  member.payment_method}
                              </span>
                            </div>
                            {member.payment_method === 'potongan_atm' && member.atm_bank_name && (
                              <p className="text-slate-500 mt-0.5 font-mono">
                                {member.atm_bank_name} • {member.atm_account_number}
                              </p>
                            )}
                            {member.payment_method === 'potongan_manual' &&
                              member.store_bank_name && (
                                <p className="text-slate-500 mt-0.5">{member.store_bank_name}</p>
                              )}
                          </td>
                          <td className="py-3 pr-4 font-bold text-brand-800">
                            {formatRupiah(member.monthly_fee)}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`px-2 py-0.5 rounded-md text-xs font-bold border ${meta.color}`}
                            >
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openDetailModal(member)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-bold"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Verifikasi
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(member)}
                                className="p-2 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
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
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title={`Detail Member ${selectedMember?.member_code || ''}`}
        maxWidth="max-w-xl"
      >
        {selectedMember && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <p className="text-slate-500">Nama Sesuai KTP</p>
                <p className="font-bold text-slate-900">{selectedMember.ktp_name}</p>
              </div>
              <div>
                <p className="text-slate-500">Nomor Induk KTP (NIK)</p>
                <p className="font-mono font-bold text-slate-900">{selectedMember.nik}</p>
              </div>
              <div>
                <p className="text-slate-500">No. WhatsApp / HP</p>
                <p className="font-semibold text-slate-800">{selectedMember.phone || '-'}</p>
              </div>
              <div>
                <p className="text-slate-500">Iuran Bulanan</p>
                <p className="font-bold text-brand-800">
                  {formatRupiah(selectedMember.monthly_fee)} / bulan
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-slate-500">Metode Potongan</p>
                <p className="font-bold text-slate-800">
                  {MEMBERSHIP_PAYMENT_META[selectedMember.payment_method] ||
                    selectedMember.payment_method}
                </p>
                {selectedMember.payment_method === 'potongan_atm' ? (
                  <p className="font-mono text-slate-700 mt-0.5">
                    Bank: {selectedMember.atm_bank_name} • Rek/Kartu:{' '}
                    {selectedMember.atm_account_number}
                  </p>
                ) : (
                  selectedMember.store_bank_name && (
                    <p className="text-slate-700 mt-0.5">
                      Tujuan: {selectedMember.store_bank_name}
                    </p>
                  )
                )}
              </div>
              {selectedMember.expires_at && (
                <div className="sm:col-span-2">
                  <p className="text-slate-500">Masa Berlaku Member</p>
                  <p className="font-semibold text-emerald-700">
                    Aktif s.d. {formatDate(selectedMember.expires_at)}
                  </p>
                </div>
              )}
            </div>

            {selectedMember.payment_proof_url && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-700">Bukti Transfer Pembayaran</p>
                <img
                  src={resolveAssetUrl(selectedMember.payment_proof_url)}
                  alt="Bukti Transfer Member"
                  className="max-h-56 rounded-xl border border-slate-200 object-contain"
                />
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Update Status Keanggotaan
                </label>
                <AppSelect
                  options={UPDATE_STATUS_OPTIONS}
                  value={UPDATE_STATUS_OPTIONS.find((o) => o.value === nextStatus) || null}
                  onChange={(opt) => setNextStatus(opt ? opt.value : 'pending')}
                  isSearchable={false}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Catatan Admin
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Catatan verifikasi (opsional)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={handleUpdateStatus}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60"
                >
                  {updating && <Loader2 className="w-4 h-4 animate-spin" />}
                  Simpan Status
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
