import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Camera,
  CheckCircle2,
  Clock,
  ArrowLeftRight,
  MessageCircle,
  Phone,
  MapPin,
  Upload,
  Loader2,
  Search,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah, buildWhatsappUrl, COURIER_STATE_META } from '@/utils/format';
import { useDebounce } from '@/hooks/useDebounce';
import AppShell from '@/components/AppShell';
import BarcodeScannerModal from '@/components/BarcodeScannerModal';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

export default function ScanOutputPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [summary, setSummary] = useState(null);
  const [stateFilter, setStateFilter] = useState('sedang_diantar');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [scannerOpen, setScannerOpen] = useState(false);

  // Active package output modal
  const [activeOrder, setActiveOrder] = useState(null);
  const [actionType, setActionType] = useState('delivered'); // delivered | delayed | transferred
  const [deliveryPhoto, setDeliveryPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [note, setNote] = useState('');
  const [targetBranch, setTargetBranch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchSummaryAndOrders = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, ordRes] = await Promise.all([
        requestGet(API_ENDPOINTS.COURIER.SUMMARY),
        requestGet(API_ENDPOINTS.COURIER.ORDERS, {
          page,
          limit,
          courier_state: stateFilter || undefined,
          search: debouncedSearch || undefined,
        }),
      ]);
      setSummary(sumRes.data || null);
      setOrders(ordRes.data || []);
      setPagination(ordRes.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, stateFilter, debouncedSearch]);

  useEffect(() => {
    fetchSummaryAndOrders();
  }, [fetchSummaryAndOrders]);

  const openOrderByCode = useCallback(async (code) => {
    const clean = String(code || '').trim();
    if (!clean) return;
    try {
      const res = await requestGet(API_ENDPOINTS.ORDERS.BY_CODE(clean));
      if (res?.data) {
        setActiveOrder(res.data);
        setActionType('delivered');
        setDeliveryPhoto(null);
        setPhotoPreview('');
        setNote('');
        setTargetBranch(res.data.branch_name || '');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, `Resi ${clean} tidak ditemukan`));
    }
  }, []);

  useEffect(() => {
    const codeParam = searchParams.get('code');
    if (codeParam) {
      openOrderByCode(codeParam);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openOrderByCode]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDeliveryPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmitOutput = async (e) => {
    e.preventDefault();
    if (!activeOrder) return;
    if (actionType === 'transferred' && !targetBranch.trim()) {
      toast.error('Masukkan nama cabang / kota tujuan transfer paket');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('code', activeOrder.tracking_number || activeOrder.order_code);
      formData.append('action', actionType);
      formData.append('note', note.trim());
      if (actionType === 'transferred') {
        formData.append('branch_name', targetBranch.trim());
      }
      if (actionType === 'delivered' && deliveryPhoto) {
        formData.append('delivery_photo', deliveryPhoto);
      }

      const res = await requestPost(API_ENDPOINTS.COURIER.SCAN_OUTPUT, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.message || 'Status paket diperbarui');
      setActiveOrder(null);
      fetchSummaryAndOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const filterTabs = [
    { key: 'belum_kirim', label: 'Belum Kirim', qty: summary?.belum_kirim ?? 0, tone: 'amber' },
    { key: 'sedang_diantar', label: 'Diantar', qty: summary?.sedang_diantar ?? 0, tone: 'purple' },
    { key: 'terkirim', label: 'Terkirim', qty: summary?.terkirim ?? 0, tone: 'emerald' },
    { key: 'tertunda', label: 'Tertunda', qty: summary?.tertunda ?? 0, tone: 'orange' },
    { key: 'transfer', label: 'Transfer', qty: summary?.transfer_paket ?? 0, tone: 'rose' },
  ];

  return (
    <AppShell title="Scan Output & Status Paket" showBack>
      <div className="space-y-4">
        {/* Top Scan CTA */}
        <div className="bg-brand-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold">
              Scan Barcode Output / Bukti Sampai
            </h2>
            <p className="text-[11px] text-brand-100">
              Scan resi saat sampai (foto bukti + WA pembeli), tandai tertunda, atau transfer salah sortir.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm"
          >
            <Camera className="w-4 h-4" />
            Buka Kamera Scan
          </button>
        </div>

        {/* Qty Status Tabs */}
        <div className="grid grid-cols-5 gap-2">
          {filterTabs.map((tab) => {
            const active = stateFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStateFilter(tab.key);
                  setPage(1);
                }}
                className={`p-2.5 rounded-xl border text-center transition-all ${
                  active
                    ? 'bg-brand-700 text-white border-brand-700 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-brand-400'
                }`}
              >
                <p className="text-base sm:text-lg font-extrabold leading-none">{tab.qty}</p>
                <p className="text-[10px] font-semibold mt-1 truncate">{tab.label}</p>
              </button>
            );
          })}
        </div>

        {/* Search & Order List */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari resi, nama penerima, HP, atau alamat..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          {loading ? (
            <LoadingSpinner text="Memuat data paket..." />
          ) : orders.length === 0 ? (
            <EmptyState
              title="Tidak ada paket pada kategori ini"
              description="Gunakan Kamera Scan atau pilih tab status lainnya."
            />
          ) : (
            <div className="space-y-2.5">
              {orders.map((ord) => {
                const cMeta = COURIER_STATE_META[ord.courier_state] || COURIER_STATE_META.pending;
                const isCod = ord.shipping_method === 'cod';
                return (
                  <div
                    key={ord.id}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-brand-400 transition-colors space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono font-bold text-brand-700">
                          {ord.tracking_number || ord.order_code}
                        </p>
                        <p className="text-sm font-extrabold text-slate-900">{ord.recipient_name}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                            isCod
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isCod ? `COD ${formatRupiah(ord.total_amount)}` : 'LUNAS'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${cMeta.color}`}>
                          {cMeta.label}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-700 shrink-0 mt-0.5" />
                      <span>{ord.shipping_address}</span>
                    </p>

                    {ord.delivery_note && (
                      <p className="text-[11px] text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-lg">
                        Catatan: {ord.delivery_note}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                      <div className="flex items-center gap-1.5">
                        {ord.recipient_phone && (
                          <>
                            <a
                              href={buildWhatsappUrl(
                                ord.recipient_phone,
                                `Halo ${ord.recipient_name}, paket ${ord.tracking_number || ord.order_code} dari TOKO UMKM.`
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WA Pelanggan
                            </a>
                            <a
                              href={`tel:${ord.recipient_phone}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              Telp
                            </a>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveOrder(ord);
                          setActionType('delivered');
                          setDeliveryPhoto(null);
                          setPhotoPreview('');
                          setNote('');
                          setTargetBranch(ord.branch_name || '');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Update / Foto Sampai
                      </button>
                    </div>
                  </div>
                );
              })}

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

      {/* Modal Scan Output: Terkirim + Foto / Tertunda / Transfer Salah Sortir */}
      <Modal
        isOpen={Boolean(activeOrder)}
        onClose={() => setActiveOrder(null)}
        title={`Proses Paket • ${activeOrder?.tracking_number || activeOrder?.order_code || ''}`}
        maxWidth="max-w-lg"
      >
        {activeOrder && (
          <form onSubmit={handleSubmitOutput} className="space-y-4 text-xs">
            {/* Customer Contact & Address */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="text-sm font-extrabold text-slate-900">{activeOrder.recipient_name}</p>
              <p className="text-slate-700">{activeOrder.shipping_address}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="font-bold text-brand-800">
                  {activeOrder.shipping_method === 'cod'
                    ? `TAGIH COD: ${formatRupiah(activeOrder.total_amount)}`
                    : `LUNAS (${formatRupiah(activeOrder.total_amount)})`}
                </span>
                {activeOrder.recipient_phone && (
                  <a
                    href={buildWhatsappUrl(
                      activeOrder.recipient_phone,
                      `Halo ${activeOrder.recipient_name}, paket ${activeOrder.tracking_number || activeOrder.order_code} sudah sampai di lokasi Anda.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WA {activeOrder.recipient_phone}
                  </a>
                )}
              </div>
            </div>

            {/* Action Selector */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setActionType('delivered')}
                className={`p-2.5 rounded-xl border font-bold flex flex-col items-center gap-1 ${
                  actionType === 'delivered'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Terkirim</span>
              </button>
              <button
                type="button"
                onClick={() => setActionType('delayed')}
                className={`p-2.5 rounded-xl border font-bold flex flex-col items-center gap-1 ${
                  actionType === 'delayed'
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Tertunda</span>
              </button>
              <button
                type="button"
                onClick={() => setActionType('transferred')}
                className={`p-2.5 rounded-xl border font-bold flex flex-col items-center gap-1 ${
                  actionType === 'transferred'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>Transfer Cabang</span>
              </button>
            </div>

            {actionType === 'delivered' && (
              <div className="space-y-2">
                <label className="block font-bold text-slate-700">
                  Foto Bukti Paket Sampai (Penting jika pelanggan tidak di rumah)
                </label>
                <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-brand-300 bg-brand-50/40 hover:bg-brand-50 cursor-pointer text-brand-800 font-bold">
                  <Upload className="w-4 h-4" />
                  <span>{deliveryPhoto ? deliveryPhoto.name : 'Ambil Foto Kamera / Pilih Galeri'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
                {(photoPreview || activeOrder.delivery_photo_url) && (
                  <img
                    src={photoPreview || resolveAssetUrl(activeOrder.delivery_photo_url)}
                    alt="Preview bukti"
                    className="w-36 h-36 object-cover rounded-xl border border-slate-200"
                  />
                )}
              </div>
            )}

            {actionType === 'transferred' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Cabang / Kota Tujuan Transfer (Salah Sortir) *
                </label>
                <input
                  type="text"
                  required
                  value={targetBranch}
                  onChange={(e) => setTargetBranch(e.target.value)}
                  placeholder="Contoh: Cabang Balongan / Cabang Juntinyuat"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">Catatan Kurir</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  actionType === 'delivered'
                    ? 'Contoh: Paket ditaruh di teras rumah / diterima keluarga'
                    : actionType === 'delayed'
                    ? 'Contoh: Rumah kosong, dijadwalkan ulang besok'
                    : 'Contoh: Salah sortir masuk Cabang A, dipindah ke Cabang B'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveOrder(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Simpan &amp; Sinkronkan
              </button>
            </div>
          </form>
        )}
      </Modal>

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        title="Scan Barcode Paket Output"
        onDetected={openOrderByCode}
      />
    </AppShell>
  );
}
