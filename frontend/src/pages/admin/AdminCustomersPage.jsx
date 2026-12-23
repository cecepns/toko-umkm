import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Search,
  KeyRound,
  Copy,
  RefreshCw,
  Loader2,
  UserCheck,
  UserX,
  Users,
  Phone,
  Mail,
  CheckCircle2,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost, getErrorMessage } from '@/utils/request';
import { formatDate } from '@/utils/format';
import { copyTextToClipboard } from '@/utils/orderExport';
import { useDebounce } from '@/hooks/useDebounce';
import AdminLayout from '@/components/AdminLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const MEMBER_FILTER_OPTIONS = [
  { value: '', label: 'Semua Status Member' },
  { value: 'non_member', label: 'Bukan Member (Merah)' },
  { value: 'member', label: 'Member Aktif (Hijau)' },
];

const generatePassword = () => {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < 8; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState({
    total_buyers: 0,
    active_members: 0,
    non_members: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [memberFilter, setMemberFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  // Reset Password Modal state
  const [resetUser, setResetUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetSuccessInfo, setResetSuccessInfo] = useState(null);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.ADMIN.USERS, {
        page,
        limit,
        role: 'buyer',
        search: debouncedSearch || undefined,
        member_status: memberFilter || undefined,
      });
      setCustomers(res.data || []);
      if (res.summary) setSummary(res.summary);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, memberFilter]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const openResetModal = (cust) => {
    setResetUser(cust);
    setNewPassword(generatePassword());
    setResetSuccessInfo(null);
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (!resetUser) return;
    if (newPassword.trim().length < 6) {
      toast.error('Password baru minimal 6 karakter');
      return;
    }

    setResetting(true);
    try {
      const res = await requestPost(API_ENDPOINTS.ADMIN.RESET_USER_PASSWORD(resetUser.id), {
        new_password: newPassword.trim(),
      });
      toast.success(res.message || 'Password berhasil direset');
      setResetSuccessInfo({
        name: resetUser.name,
        email: resetUser.email,
        phone: resetUser.phone,
        password: newPassword.trim(),
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  const handleCopyLoginInfo = async (info) => {
    const loginText = [
      `Halo ${info.name}, berikut info login baru akun TOKO UMKM Anda:`,
      info.email ? `Email : ${info.email}` : null,
      info.phone ? `No. HP: ${info.phone}` : null,
      `Password Baru: ${info.password}`,
      `Silakan login menggunakan Email atau No. HP di atas.`,
    ]
      .filter(Boolean)
      .join('\n');

    await copyTextToClipboard(loginText);
    toast.success('Info login baru berhasil disalin');
  };

  return (
    <AdminLayout title="Database Pelanggan">
      <div className="space-y-4">
        {/* Ringkasan Member vs Non-Member */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Akun Terdaftar</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                {summary.total_buyers}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-200 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-700">Member Aktif (Buah &amp; Sayur)</p>
              <p className="text-2xl font-extrabold text-emerald-800 mt-0.5">
                {summary.active_members}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-rose-50/80 rounded-2xl border border-rose-200 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-rose-700">Bukan Member (Merah)</p>
              <p className="text-2xl font-extrabold text-rose-800 mt-0.5">
                {summary.non_members}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <UserX className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama, no HP / WA, atau Gmail pelanggan..."
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <AppSelect
            options={MEMBER_FILTER_OPTIONS}
            value={
              MEMBER_FILTER_OPTIONS.find((o) => o.value === memberFilter) ||
              MEMBER_FILTER_OPTIONS[0]
            }
            onChange={(opt) => {
              setMemberFilter(opt ? opt.value : '');
              setPage(1);
            }}
            isSearchable={false}
          />
        </div>

        {/* Table / Cards */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          {loading ? (
            <LoadingSpinner text="Memuat database pelanggan..." />
          ) : customers.length === 0 ? (
            <EmptyState
              title="Data pelanggan tidak ditemukan"
              description="Belum ada akun pelanggan yang sesuai dengan filter pencarian."
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Nama Pelanggan</th>
                      <th className="py-3 pr-4 font-semibold">No. HP / WhatsApp &amp; Gmail</th>
                      <th className="py-3 pr-4 font-semibold">Status Member</th>
                      <th className="py-3 pr-4 font-semibold">Order</th>
                      <th className="py-3 text-right font-semibold">Kontrol Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.map((cust) => {
                      const isNonMember = !cust.is_active_member;
                      return (
                        <tr
                          key={cust.id}
                          className={
                            isNonMember
                              ? 'bg-rose-50/75 hover:bg-rose-100/60 transition-colors'
                              : 'hover:bg-slate-50/60 transition-colors'
                          }
                        >
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  isNonMember ? 'bg-rose-600' : 'bg-emerald-600'
                                }`}
                              />
                              <div>
                                <p className="font-bold text-slate-900">{cust.name}</p>
                                <p className="text-[11px] text-slate-500">
                                  Daftar: {formatDate(cust.created_at)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs space-y-0.5">
                            <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {cust.phone || '-'}
                            </p>
                            <p className="text-slate-600 flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {cust.email}
                            </p>
                          </td>
                          <td className="py-3 pr-4">
                            {cust.is_active_member ? (
                              <div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Member Aktif
                                </span>
                                {cust.member_code && (
                                  <p className="text-[11px] font-mono text-emerald-700 mt-0.5">
                                    {cust.member_code}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-rose-600 text-white shadow-2xs">
                                  <UserX className="w-3.5 h-3.5" />
                                  Bukan Member
                                </span>
                                {cust.membership_raw_status === 'pending' && (
                                  <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
                                    Menunggu verifikasi
                                  </p>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-4 font-bold text-slate-700">
                            {cust.orders_count}x
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => openResetModal(cust)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-brand-600 hover:text-brand-700 text-slate-700 text-xs font-bold shadow-2xs transition-colors"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              Reset Password
                            </button>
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

      {/* Modal Reset Password Pelanggan */}
      <Modal
        isOpen={Boolean(resetUser)}
        onClose={() => {
          setResetUser(null);
          setResetSuccessInfo(null);
        }}
        title={`Reset Password Akun • ${resetUser?.name || ''}`}
        maxWidth="max-w-md"
      >
        {resetUser && (
          <div className="space-y-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p>
                <span className="text-slate-500">Nama:</span>{' '}
                <strong className="text-slate-900">{resetUser.name}</strong>
              </p>
              <p>
                <span className="text-slate-500">Email / Gmail:</span>{' '}
                <strong className="text-slate-900">{resetUser.email}</strong>
              </p>
              <p>
                <span className="text-slate-500">No. WhatsApp / HP:</span>{' '}
                <strong className="text-slate-900">{resetUser.phone || '-'}</strong>
              </p>
            </div>

            {resetSuccessInfo ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                    <CheckCircle2 className="w-4 h-4" />
                    Password berhasil diperbarui! Berikan info login baru berikut ke pelanggan:
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-emerald-200 text-xs font-mono space-y-1 text-slate-800">
                    <div>Login (Email): {resetSuccessInfo.email}</div>
                    {resetSuccessInfo.phone && <div>Login (No. HP): {resetSuccessInfo.phone}</div>}
                    <div>Password Baru: {resetSuccessInfo.password}</div>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyLoginInfo(resetSuccessInfo)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Salin Info Login Baru
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetUser(null);
                      setResetSuccessInfo(null);
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Password Baru (Min. 6 Karakter) *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-brand-600"
                    />
                    <button
                      type="button"
                      onClick={() => setNewPassword(generatePassword())}
                      title="Buat password acak baru"
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Acak
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setResetUser(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={resetting}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold disabled:opacity-60"
                  >
                    {resetting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <KeyRound className="w-3.5 h-3.5" />
                    )}
                    Simpan Password Baru
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
