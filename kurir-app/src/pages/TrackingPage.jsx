import { useState } from 'react';
import toast from 'react-hot-toast';
import { Search, Camera, Loader2, Save, MessageCircle, MapPin } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPatch, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah, buildWhatsappUrl, ORDER_STATUS_META } from '@/utils/format';
import AppShell from '@/components/AppShell';
import OrderTrackingStepper from '@/components/OrderTrackingStepper';
import BarcodeScannerModal from '@/components/BarcodeScannerModal';

const STATUS_OPTIONS = [
  { value: 'paid', label: 'Dikonfirmasi' },
  { value: 'processing', label: 'Disiapkan / Diproses' },
  { value: 'ready_to_ship', label: 'Siap Kirim (Scan Muat)' },
  { value: 'shipped', label: 'Sedang Diantar / Diperjalanan' },
  { value: 'delivered', label: 'Terkirim / Sampai di Tujuan' },
  { value: 'completed', label: 'Selesai' },
];

export default function TrackingPage() {
  const [resiInput, setResiInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  // Edit status form
  const [nextStatus, setNextStatus] = useState('');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const lookupResi = async (codeStr) => {
    const clean = String(codeStr || '').trim();
    if (!clean) return;
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.ORDERS.BY_CODE(clean));
      setOrder(res.data);
      setNextStatus(res.data.status);
      setLocation(res.data.branch_name || 'Gercep Expres Sliyeg');
      setNote('');
    } catch (err) {
      setOrder(null);
      toast.error(getErrorMessage(err, 'Nomor resi tidak ditemukan'));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!order) return;
    setSaving(true);
    try {
      const res = await requestPatch(API_ENDPOINTS.COURIER.UPDATE_STATUS(order.id), {
        status: nextStatus,
        scan_location: location.trim(),
        scan_note: note.trim(),
      });
      setOrder(res.data);
      setNote('');
      toast.success('Status pengiriman diperbarui & sinkron ke Toko UMKM');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="Cek Status Pengiriman" showBack>
      <div className="space-y-4">
        {/* Search / Scan Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupResi(resiInput);
          }}
          className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
        >
          <p className="text-xs font-bold text-slate-700">
            Masukkan Nomor Resi atau Scan Barcode Paket
          </p>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={resiInput}
                onChange={(e) => setResiInput(e.target.value)}
                placeholder="RESI-2026... / UMKM-..."
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-brand-600"
              />
            </div>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="px-3.5 h-10 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 border border-brand-200 font-bold text-xs inline-flex items-center gap-1.5 shrink-0"
            >
              <Camera className="w-4 h-4" />
              Scan
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 h-10 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Cek'}
            </button>
          </div>
        </form>

        {order && (
          <div className="space-y-4">
            {/* Order Header & Buyer Contact */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-slate-900">{order.order_code}</p>
                  <p className="text-xs font-mono text-brand-700 font-bold">
                    {order.tracking_number || order.order_code}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                    (ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending).color
                  }`}
                >
                  {(ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending).label}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <p className="font-bold text-slate-900">
                  {order.recipient_name} • {order.recipient_phone}
                </p>
                <p className="text-slate-600 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-700 shrink-0 mt-0.5" />
                  <span>{order.shipping_address}</span>
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="font-bold text-brand-800">
                    {order.shipping_method === 'cod' ? 'COD' : 'Lunas/Transfer'} •{' '}
                    {formatRupiah(order.total_amount)}
                  </span>
                  {order.recipient_phone && (
                    <a
                      href={buildWhatsappUrl(
                        order.recipient_phone,
                        `Halo ${order.recipient_name}, paket ${order.tracking_number || order.order_code} dari TOKO UMKM sedang kami proses.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Chat WA Pembeli
                    </a>
                  )}
                </div>
              </div>

              {/* 5-step visual stepper synced with Toko UMKM */}
              <OrderTrackingStepper
                status={order.status}
                trackingLogs={order.tracking_logs || []}
                showLogs
              />

              {order.delivery_photo_url && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                  <p className="text-xs font-bold text-emerald-900">Foto Bukti Pengiriman</p>
                  <img
                    src={resolveAssetUrl(order.delivery_photo_url)}
                    alt="Bukti paket sampai"
                    className="w-40 h-40 object-cover rounded-xl border border-emerald-200 bg-white"
                  />
                </div>
              )}
            </div>

            {/* Edit Status Form (Bisa diedit semua & sinkron dengan Toko UMKM) */}
            <form
              onSubmit={handleSaveStatus}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
            >
              <h3 className="text-sm font-extrabold text-slate-900">
                Edit Status Pengiriman (Sinkron Toko &amp; Pembeli)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Status Pengiriman
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-600"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Lokasi / Cabang
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Contoh: Cabang Sliyeg"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Catatan Update (Opsional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Paket sedang menuju desa Tugu Lor"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Simpan &amp; Sinkronkan Status
              </button>
            </form>
          </div>
        )}
      </div>

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        title="Scan Resi untuk Cek Status"
        onDetected={(code) => {
          setResiInput(code);
          lookupResi(code);
        }}
      />
    </AppShell>
  );
}
