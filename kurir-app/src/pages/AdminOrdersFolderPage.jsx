import { useState, useEffect, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Folder,
  FileText,
  Mail,
  Trash2,
  UserPlus,
  Users,
  Loader2,
  CalendarDays,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost, requestDelete, getErrorMessage } from '@/utils/request';
import { formatRupiah, ORDER_STATUS_META } from '@/utils/format';
import { printBranchDailyPdf } from '@/utils/reportExport';
import { useAuth } from '@/context/AuthContext';
import AppShell from '@/components/AppShell';
import Modal from '@/components/Modal';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

export default function AdminOrdersFolderPage() {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState('folders'); // 'folders' | 'couriers'

  // Daily folders state
  const [folders, setFolders] = useState([]);
  const [loadingFolders, setLoadingFolders] = useState(true);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [dayOrders, setDayOrders] = useState([]);
  const [loadingDayOrders, setLoadingDayOrders] = useState(false);

  // Email to Kepala Cabang modal
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [branchEmail, setBranchEmail] = useState('');
  const [branchName, setBranchName] = useState('Cabang Sliyeg');
  const [sendingEmail, setSendingEmail] = useState(false);

  // Couriers management state
  const [couriers, setCouriers] = useState([]);
  const [loadingCouriers, setLoadingCouriers] = useState(false);
  const [courierModalOpen, setCourierModalOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cBranch, setCBranch] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cPassword, setCPassword] = useState('');
  const [savingCourier, setSavingCourier] = useState(false);

  const fetchFolders = useCallback(async () => {
    setLoadingFolders(true);
    try {
      const res = await requestGet(API_ENDPOINTS.COURIER.DAILY_FOLDERS);
      setFolders(res.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingFolders(false);
    }
  }, []);

  const fetchCouriers = useCallback(async () => {
    setLoadingCouriers(true);
    try {
      const res = await requestGet(API_ENDPOINTS.ADMIN.COURIERS);
      setCouriers(res.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingCouriers(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    fetchFolders();
    fetchCouriers();
  }, [isAdmin, fetchFolders, fetchCouriers]);

  if (!isAdmin) {
    return <Navigate to="/menu" replace />;
  }

  const openFolder = async (folder) => {
    setSelectedFolder(folder);
    setLoadingDayOrders(true);
    try {
      const res = await requestGet(API_ENDPOINTS.COURIER.ORDERS, {
        date: folder.order_date,
        limit: 100,
      });
      setDayOrders(res.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingDayOrders(false);
    }
  };

  const handleDeleteOrder = async (ord) => {
    if (!window.confirm(`Hapus order ${ord.order_code} (${ord.recipient_name})?`)) return;
    try {
      await requestDelete(API_ENDPOINTS.ORDERS.DELETE(ord.id));
      toast.success(`Order ${ord.order_code} dihapus`);
      if (selectedFolder) openFolder(selectedFolder);
      fetchFolders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSendBranchEmail = async (e) => {
    e.preventDefault();
    if (!selectedFolder) return;
    setSendingEmail(true);
    try {
      const res = await requestPost(API_ENDPOINTS.COURIER.SEND_BRANCH_REPORT, {
        email: branchEmail.trim(),
        date: selectedFolder.order_date,
        branch_name: branchName.trim(),
      });
      toast.success(res.message || 'Laporan berhasil dikirim ke email kepala cabang');
      setEmailModalOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSendingEmail(false);
    }
  };

  const handleCreateCourier = async (e) => {
    e.preventDefault();
    setSavingCourier(true);
    try {
      await requestPost(API_ENDPOINTS.ADMIN.COURIERS, {
        name: cName.trim(),
        email: cEmail.trim(),
        phone: cPhone.trim(),
        branch_name: cBranch.trim(),
        address: cAddress.trim(),
        password: cPassword,
      });
      toast.success('Akun kurir berhasil dibuat');
      setCourierModalOpen(false);
      setCName('');
      setCEmail('');
      setCPhone('');
      setCBranch('');
      setCAddress('');
      setCPassword('');
      fetchCouriers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingCourier(false);
    }
  };

  const handleDeleteCourier = async (c) => {
    if (!window.confirm(`Hapus akun kurir ${c.name}?`)) return;
    try {
      await requestDelete(API_ENDPOINTS.ADMIN.DELETE_COURIER(c.id));
      toast.success('Akun kurir dihapus');
      fetchCouriers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <AppShell title="Data Orderan & Admin" showBack>
      <div className="space-y-4">
        {/* Admin Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-white border border-slate-200">
          <button
            type="button"
            onClick={() => {
              setTab('folders');
              setSelectedFolder(null);
            }}
            className={`py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'folders' ? 'bg-brand-700 text-white' : 'text-slate-600'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            Folder Order Harian
          </button>
          <button
            type="button"
            onClick={() => setTab('couriers')}
            className={`py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'couriers' ? 'bg-brand-700 text-white' : 'text-slate-600'
            }`}
          >
            <Users className="w-4 h-4" />
            Kelola Kurir ({couriers.length})
          </button>
        </div>

        {tab === 'folders' ? (
          !selectedFolder ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  Folder Daftar Resi per Tanggal (Tgl 1–31)
                </h2>
                <p className="text-xs text-slate-500">
                  Pilih tanggal untuk melihat daftar order, cetak PDF, atau kirim laporan ke email Kepala Cabang.
                </p>
              </div>

              {loadingFolders ? (
                <LoadingSpinner text="Memuat folder orderan..." />
              ) : folders.length === 0 ? (
                <EmptyState
                  title="Belum ada order masuk"
                  description="Folder tanggal akan otomatis terbentuk saat ada order dari TOKO UMKM."
                />
              ) : (
                <div className="space-y-2">
                  {folders.map((f) => (
                    <button
                      key={f.order_date}
                      type="button"
                      onClick={() => openFolder(f)}
                      className="w-full text-left p-3.5 rounded-2xl border border-slate-200 hover:border-brand-500 hover:bg-brand-50/30 transition-all flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                          <Folder className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-slate-900">{f.folder_label}</p>
                          <p className="text-[11px] text-slate-500">
                            <strong>{f.total_orders} Order</strong> • COD: {f.cod_count} • Transfer:{' '}
                            {f.transfer_count} • {formatRupiah(f.total_amount)}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedFolder(null)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-700"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Semua Folder Tanggal
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        printBranchDailyPdf({
                          dateLabel: selectedFolder.folder_label,
                          branchName,
                          orders: dayOrders,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Export PDF Cabang
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmailModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Kirim Email Kepala Cabang
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-brand-50 border border-brand-200 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-brand-900">
                    Tanggal: {selectedFolder.folder_label} ({dayOrders.length} Orang Order)
                  </span>
                  <span className="font-bold text-brand-800">
                    COD: {selectedFolder.cod_count} • Transfer/Lunas: {selectedFolder.transfer_count} •{' '}
                    {formatRupiah(selectedFolder.total_amount)}
                  </span>
                </div>

                {loadingDayOrders ? (
                  <LoadingSpinner text="Memuat order harian..." />
                ) : dayOrders.length === 0 ? (
                  <EmptyState title="Tidak ada order pada tanggal ini" />
                ) : (
                  <div className="space-y-2.5">
                    {dayOrders.map((ord, idx) => {
                      const meta = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.pending;
                      const isCod = ord.shipping_method === 'cod';
                      return (
                        <div
                          key={ord.id}
                          className="p-3.5 rounded-xl border border-slate-200 space-y-1.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-mono font-bold text-brand-700">
                                #{idx + 1} • {ord.tracking_number || ord.order_code}
                              </span>
                              <p className="text-sm font-extrabold text-slate-900">
                                {ord.recipient_name} ({ord.recipient_phone})
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded-md font-bold border ${meta.color}`}>
                                {meta.label}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(ord)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700"
                                title="Hapus order"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="text-slate-600">{ord.shipping_address}</p>
                          <div className="text-[11px] text-slate-700 bg-slate-50 p-2 rounded-lg">
                            {(ord.items || []).map((it) => (
                              <div key={it.id}>
                                • <strong>{it.product_name}</strong> ({it.quantity} {it.unit || 'Pcs'})
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span
                              className={`px-2 py-0.5 rounded font-extrabold text-[10px] ${
                                isCod
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {isCod ? 'COD' : 'TRANSFER / LUNAS'}
                            </span>
                            <span className="font-extrabold text-brand-800">
                              {formatRupiah(ord.total_amount)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  Daftar Akun Kurir (Akses Menu 2, 3, 4)
                </h2>
                <p className="text-xs text-slate-500">
                  Buat akun login kurir per cabang/kecamatan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCourierModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
              >
                <UserPlus className="w-4 h-4" />
                Tambah Kurir
              </button>
            </div>

            {loadingCouriers ? (
              <LoadingSpinner text="Memuat akun kurir..." />
            ) : couriers.length === 0 ? (
              <EmptyState
                title="Belum ada akun kurir"
                description="Klik Tambah Kurir agar kurir lapangan bisa login ke GERCEP EXPRES."
              />
            ) : (
              <div className="space-y-2">
                {couriers.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">{c.name}</p>
                      <p className="text-slate-600">
                        Login: <strong>{c.email}</strong> • HP: {c.phone || '-'}
                      </p>
                      <p className="text-slate-500">
                        Cabang: <strong>{c.branch_name || '-'}</strong>
                        {c.address ? ` • ${c.address}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCourier(c)}
                      className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Kirim Email ke Kepala Cabang */}
      <Modal
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        title="Kirim Laporan Order ke Kepala Cabang"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSendBranchEmail} className="space-y-3.5 text-sm">
          <p className="text-xs text-slate-600">
            Mengirim daftar resi &amp; order tanggal{' '}
            <strong>{selectedFolder?.folder_label}</strong> ({dayOrders.length} paket) ke email
            Kepala Cabang untuk pengecekan fisik barang.
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Email Kepala Cabang *
            </label>
            <input
              type="email"
              required
              value={branchEmail}
              onChange={(e) => setBranchEmail(e.target.value)}
              placeholder="kepalacabang@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nama Cabang / Wilayah
            </label>
            <input
              type="text"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder="Cabang Sliyeg / Balongan / Juntinyuat"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEmailModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={sendingEmail}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold disabled:opacity-60"
            >
              {sendingEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
              Kirim Email Sekarang
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Tambah Akun Kurir */}
      <Modal
        isOpen={courierModalOpen}
        onClose={() => setCourierModalOpen(false)}
        title="Tambah Akun Kurir Baru"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateCourier} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Kurir *</label>
            <input
              type="text"
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Contoh: Ahmad Kurir Sliyeg"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Email / ID Login *
              </label>
              <input
                type="text"
                required
                value={cEmail}
                onChange={(e) => setCEmail(e.target.value)}
                placeholder="kurir1@tokoumkm.id"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">No. HP / WA</label>
              <input
                type="text"
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Cabang / Kecamatan
            </label>
            <input
              type="text"
              value={cBranch}
              onChange={(e) => setCBranch(e.target.value)}
              placeholder="Kec. Sliyeg / Balongan / Juntinyuat"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Alamat</label>
            <input
              type="text"
              value={cAddress}
              onChange={(e) => setCAddress(e.target.value)}
              placeholder="Desa / alamat kurir"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Password Login (Min. 6 Karakter) *
            </label>
            <input
              type="text"
              required
              minLength={6}
              value={cPassword}
              onChange={(e) => setCPassword(e.target.value)}
              placeholder="kurir123"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-brand-600"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setCourierModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingCourier}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold disabled:opacity-60"
            >
              {savingCourier && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Simpan Akun Kurir
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
