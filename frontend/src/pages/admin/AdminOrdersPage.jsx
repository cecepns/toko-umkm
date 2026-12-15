import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Search, Eye, Loader2, ScanLine, ArrowRight, Truck, Printer } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPatch, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import {
  formatRupiah,
  formatDate,
  ORDER_STATUS_META,
  SHIPPING_METHOD_META,
} from '@/utils/format';
import { useDebounce } from '@/hooks/useDebounce';
import AdminLayout from '@/components/AdminLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import OrderBarcode from '@/components/OrderBarcode';
import OrderTrackingStepper from '@/components/OrderTrackingStepper';
import ShippingLabelModal from '@/components/ShippingLabelModal';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Semua Status' },
  { value: 'pending', label: 'Menunggu Pembayaran' },
  { value: 'waiting_verification', label: 'Menunggu Verifikasi' },
  { value: 'paid', label: 'Pembayaran Dikonfirmasi' },
  { value: 'processing', label: 'Sedang Diproses' },
  { value: 'ready_to_ship', label: 'Siap Dikirim (Scan Muat)' },
  { value: 'shipped', label: 'Sedang Diperjalanan' },
  { value: 'delivered', label: 'Sampai di Tujuan' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
];

const UPDATE_STATUS_OPTIONS = STATUS_FILTER_OPTIONS.filter((o) => o.value !== '');

const NEXT_STEP_MAP = {
  pending: { next: 'paid', label: 'Konfirmasi Pembayaran' },
  waiting_verification: { next: 'paid', label: 'Konfirmasi Pembayaran' },
  paid: { next: 'processing', label: 'Proses & Kemas Pesanan' },
  processing: { next: 'ready_to_ship', label: 'Scan Muat ke Armada' },
  ready_to_ship: { next: 'shipped', label: 'Scan Kirim / Diperjalanan' },
  shipped: { next: 'delivered', label: 'Scan Sampai di Tujuan' },
  delivered: { next: 'completed', label: 'Tandai Selesai' },
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  // Scan Resi / Barcode Quick Lookup
  const [scanInput, setScanInput] = useState('');
  const [scanning, setScanning] = useState(false);

  // Order Detail / Update state
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [labelOrder, setLabelOrder] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [courierName, setCourierName] = useState('');
  const [shippingCost, setShippingCost] = useState('0');
  const [scanLocation, setScanLocation] = useState('TOKO UMKM Sliyeg');
  const [scanNote, setScanNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.ORDERS.LIST, {
        page,
        limit,
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
      });
      setOrders(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const openDetail = (order) => {
    setSelectedOrder(order);
    setNextStatus(order.status);
    setTrackingNumber(order.tracking_number || '');
    setCourierName(order.courier_name || '');
    setShippingCost(String(order.shipping_cost ?? 0));
    setScanLocation('TOKO UMKM Sliyeg');
    setScanNote('');
  };

  const handleScanLookup = async (e) => {
    e.preventDefault();
    const code = scanInput.trim();
    if (!code) return;
    setScanning(true);
    try {
      const res = await requestGet(API_ENDPOINTS.ORDERS.BY_CODE(code));
      if (res?.data) {
        openDetail(res.data);
        setScanInput('');
        toast.success(`Paket ${res.data.order_code} ditemukan`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Resi atau kode pesanan tidak ditemukan'));
    } finally {
      setScanning(false);
    }
  };

  const submitStatusUpdate = async (overrideStatus) => {
    if (!selectedOrder) return;
    const statusToSend = overrideStatus || nextStatus;
    if (!statusToSend) return;

    setUpdating(true);
    try {
      const res = await requestPatch(API_ENDPOINTS.ORDERS.UPDATE_STATUS(selectedOrder.id), {
        status: statusToSend,
        tracking_number: trackingNumber.trim(),
        courier_name: courierName.trim(),
        shipping_cost: shippingCost !== '' ? Number(shippingCost) : undefined,
        scan_location: scanLocation.trim(),
        scan_note: scanNote.trim(),
      });
      toast.success('Status & pelacakan pesanan diperbarui');
      if (res?.data) {
        openDetail(res.data);
      }
      fetchOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  const quickNext = selectedOrder ? NEXT_STEP_MAP[selectedOrder.status] : null;

  return (
    <AdminLayout title="Kelola Pesanan & Pelacakan">
      <div className="space-y-4">
        {/* Scan Barcode / Resi Quick Bar */}
        <form
          onSubmit={handleScanLookup}
          className="bg-brand-900 text-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5 text-gold-400" />
            </div>
            <div>
              <p className="text-sm font-bold">Scan Barcode / Lacak Resi Paket</p>
              <p className="text-[11px] text-brand-100">
                Scan barcode atau masukkan nomor resi / kode order untuk update posisi paket.
              </p>
            </div>
          </div>

          <div className="flex gap-2 sm:w-80">
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Scan resi: RESI-UMKM-..."
              className="flex-1 h-10 px-3.5 rounded-xl bg-white text-slate-900 text-sm font-mono placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={scanning}
              className="px-4 h-10 rounded-xl bg-gold-500 hover:bg-gold-400 text-slate-950 font-bold text-xs sm:text-sm shrink-0"
            >
              {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Lacak'}
            </button>
          </div>
        </form>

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
              placeholder="Cari kode pesanan, resi, atau penerima..."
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
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          {loading ? (
            <LoadingSpinner text="Memuat pesanan..." />
          ) : orders.length === 0 ? (
            <EmptyState title="Belum ada pesanan" description="Belum ada pesanan masuk." />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Kode &amp; Resi</th>
                      <th className="py-3 pr-4 font-semibold">Penerima</th>
                      <th className="py-3 pr-4 font-semibold">Pengiriman / Bayar</th>
                      <th className="py-3 pr-4 font-semibold">Total</th>
                      <th className="py-3 pr-4 font-semibold">Status</th>
                      <th className="py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((ord) => {
                      const meta = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.pending;
                      return (
                        <tr key={ord.id}>
                          <td className="py-3 pr-4">
                            <p className="font-bold text-slate-900">{ord.order_code}</p>
                            {ord.tracking_number && (
                              <p className="text-[11px] font-mono text-slate-500">
                                {ord.tracking_number}
                              </p>
                            )}
                            <p className="text-[11px] text-slate-400">{formatDate(ord.created_at)}</p>
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-slate-800">{ord.recipient_name}</p>
                            <p className="text-xs text-slate-500">{ord.recipient_phone}</p>
                          </td>
                          <td className="py-3 pr-4 text-xs">
                            <p className="font-semibold text-slate-700">
                              {SHIPPING_METHOD_META[ord.shipping_method] || ord.courier_name}
                            </p>
                            <p className="text-slate-500">{ord.payment_bank_name}</p>
                          </td>
                          <td className="py-3 pr-4 font-bold text-brand-800">
                            {formatRupiah(ord.total_amount)}
                          </td>
                          <td className="py-3 pr-4">
                            <span className={`px-2 py-0.5 rounded-md text-xs font-bold border ${meta.color}`}>
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setLabelOrder(ord)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                                title="Cetak Resi & Barcode"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Cetak
                              </button>
                              <button
                                type="button"
                                onClick={() => openDetail(ord)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-bold"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Kelola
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
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Kelola Pesanan ${selectedOrder?.order_code || ''}`}
        maxWidth="max-w-2xl"
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            {/* Step-by-Step Tracking */}
            <OrderTrackingStepper
              status={selectedOrder.status}
              trackingLogs={selectedOrder.tracking_logs || []}
              showLogs
            />

            {/* Quick 1-click scan next stage */}
            {quickNext && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="text-xs text-emerald-900">
                  <p className="font-bold">Scan Cepat Tahap Berikutnya</p>
                  <p className="text-emerald-700">
                    Klik tombol untuk mencatat scan dan maju ke tahap: <strong>{quickNext.label}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => submitStatusUpdate(quickNext.next)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shrink-0 disabled:opacity-60"
                >
                  {updating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
                  {quickNext.label}
                </button>
              </div>
            )}

            {/* Barcode + Buyer Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <OrderBarcode
                  value={selectedOrder.tracking_number || selectedOrder.order_code}
                  label="Barcode & Nomor Resi Order"
                />
                <button
                  type="button"
                  onClick={() => setLabelOrder(selectedOrder)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak Label Pengiriman &amp; Barcode
                </button>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <p className="text-slate-500">Penerima &amp; Alamat</p>
                <p className="font-bold text-slate-900">
                  {selectedOrder.recipient_name} ({selectedOrder.recipient_phone})
                </p>
                <p className="text-slate-700">{selectedOrder.shipping_address}</p>
                <p className="pt-1 text-slate-600">
                  Pembayaran: <strong>{selectedOrder.payment_bank_name}</strong> • Total:{' '}
                  <strong className="text-brand-800">{formatRupiah(selectedOrder.total_amount)}</strong>
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-700">Item Pesanan</p>
              {(selectedOrder.items || []).map((it) => (
                <div key={it.id} className="flex justify-between text-xs py-1.5 border-b border-slate-100">
                  <span>
                    {it.product_name} ({it.quantity}x)
                  </span>
                  <span className="font-bold">{formatRupiah(it.subtotal)}</span>
                </div>
              ))}
            </div>

            {selectedOrder.payment_proof_url && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-700">Bukti Pembayaran</p>
                <img
                  src={resolveAssetUrl(selectedOrder.payment_proof_url)}
                  alt="Bukti Pembayaran"
                  className="max-h-48 rounded-xl border border-slate-200 object-contain"
                />
              </div>
            )}

            {/* Edit Resi, Kurir, Ongkir & Tracking Step */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-brand-700" />
                Update Resi, Ongkir &amp; Status Pengiriman
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Nomor Resi
                  </label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Nama Kurir / Ekspedisi
                  </label>
                  <input
                    type="text"
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="COD Tim Toko / J&T / Kurir"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Atur Ongkir (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={shippingCost}
                    onChange={(e) => setShippingCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:border-brand-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Lokasi Scan / Posisi Paket
                  </label>
                  <input
                    type="text"
                    value={scanLocation}
                    onChange={(e) => setScanLocation(e.target.value)}
                    placeholder="Contoh: Mobil Pengiriman Sliyeg"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Catatan Scan / Pelacakan
                  </label>
                  <input
                    type="text"
                    value={scanNote}
                    onChange={(e) => setScanNote(e.target.value)}
                    placeholder="Contoh: Paket dibawa kurir menuju tujuan"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-brand-600"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <div className="flex-1">
                  <AppSelect
                    options={UPDATE_STATUS_OPTIONS}
                    value={UPDATE_STATUS_OPTIONS.find((o) => o.value === nextStatus) || null}
                    onChange={(opt) => setNextStatus(opt ? opt.value : '')}
                    isSearchable={false}
                  />
                </div>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => submitStatusUpdate()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60"
                >
                  {updating && <Loader2 className="w-4 h-4 animate-spin" />}
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ShippingLabelModal
        isOpen={Boolean(labelOrder)}
        onClose={() => setLabelOrder(null)}
        order={labelOrder}
      />
    </AdminLayout>
  );
}
