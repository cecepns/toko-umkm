import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Package,
  Search,
  Upload,
  Copy,
  Eye,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah, formatDate, ORDER_STATUS_META } from '@/utils/format';
import { useAuth } from '@/context/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import BuyerLayout from '@/components/BuyerLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import SafeImage from '@/components/SafeImage';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const STATUS_OPTIONS = [
  { value: '', label: 'Semua Status' },
  { value: 'pending', label: 'Menunggu Pembayaran' },
  { value: 'waiting_verification', label: 'Menunggu Verifikasi' },
  { value: 'paid', label: 'Sudah Dibayar' },
  { value: 'processing', label: 'Sedang Diproses' },
  { value: 'shipped', label: 'Dalam Pengiriman' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
];

export default function OrdersPage() {
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fetchOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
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
  }, [isAuthenticated, page, limit, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleUploadProof = async (orderId, file) => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('payment_proof', file);
      const res = await requestPost(API_ENDPOINTS.ORDERS.PAYMENT_PROOF(orderId), formData);
      if (res.success) {
        toast.success('Bukti pembayaran berhasil diunggah');
        setSelectedOrder((prev) =>
          prev && prev.id === orderId
            ? { ...prev, payment_proof_url: res.data.payment_proof_url, status: res.data.status }
            : prev
        );
        fetchOrders();
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <BuyerLayout>
        <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">Riwayat Pesanan</h2>
          <p className="text-sm text-slate-600">Masuk untuk melihat daftar pesanan Anda.</p>
          <Link
            to="/masuk?redirect=/pesanan"
            className="inline-block px-6 py-2.5 rounded-xl bg-brand-700 text-white font-semibold text-sm"
          >
            Masuk
          </Link>
        </div>
      </BuyerLayout>
    );
  }

  return (
    <BuyerLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Pesanan Saya</h2>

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
              placeholder="Cari kode pesanan..."
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <AppSelect
            options={STATUS_OPTIONS}
            value={STATUS_OPTIONS.find((o) => o.value === statusFilter) || STATUS_OPTIONS[0]}
            onChange={(opt) => {
              setStatusFilter(opt ? opt.value : '');
              setPage(1);
            }}
            isSearchable={false}
          />
        </div>

        {loading ? (
          <LoadingSpinner text="Memuat pesanan..." />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Belum ada pesanan"
            description="Pesanan yang Anda buat akan muncul di sini."
            action={
              <Link
                to="/katalog"
                className="px-4 py-2 rounded-xl bg-brand-700 text-white text-sm font-semibold"
              >
                Mulai Belanja
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <span className="text-sm font-extrabold text-slate-900">{order.order_code}</span>
                      <span className="block text-xs text-slate-500">{formatDate(order.created_at)}</span>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {(order.items || []).slice(0, 2).map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200/60 overflow-hidden shrink-0 flex items-center justify-center">
                            <SafeImage
                              src={item.product_image ? resolveAssetUrl(item.product_image) : ''}
                              alt={item.product_name}
                              className="w-full h-full object-cover"
                              fallbackClassName="w-4 h-4 text-slate-300"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 truncate">{item.product_name}</p>
                            <p className="text-xs text-slate-500">
                              {item.quantity} x {formatRupiah(item.price)}
                            </p>
                          </div>
                        </div>
                        <span className="font-bold text-slate-800 shrink-0">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </div>
                    ))}
                    {(order.items || []).length > 2 && (
                      <p className="text-xs text-slate-500">
                        + {order.items.length - 2} produk lainnya
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs text-slate-500">Total Pembayaran</span>
                      <p className="text-base font-extrabold text-brand-800">
                        {formatRupiah(order.total_amount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs sm:text-sm font-bold transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                      Detail & Pembayaran
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="bg-white rounded-2xl border border-slate-200/80 px-4 pb-4">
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
          </div>
        )}
      </div>

      {/* Order Detail & Payment Proof Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Detail Pesanan ${selectedOrder?.order_code || ''}`}
        maxWidth="max-w-xl"
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-200 space-y-2">
              <p className="font-bold text-brand-900">
                Metode: {selectedOrder.payment_bank_name}
              </p>
              {selectedOrder.payment_type === 'bank_transfer' ? (
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono font-bold text-slate-900">
                      {selectedOrder.payment_account_number}
                    </p>
                    <p className="text-xs text-slate-600">
                      a.n. {selectedOrder.payment_account_holder}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(selectedOrder.payment_account_number || '');
                      toast.success('Nomor rekening disalin');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-brand-200 text-xs font-semibold text-brand-700"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Salin
                  </button>
                </div>
              ) : (
                selectedOrder.payment_qris_image_url && (
                  <div className="flex flex-col items-center pt-1">
                    <img
                      src={resolveAssetUrl(selectedOrder.payment_qris_image_url)}
                      alt="QRIS"
                      className="w-44 h-44 object-contain bg-white p-2 rounded-xl border border-brand-200"
                    />
                  </div>
                )
              )}
              <p className="text-xs font-semibold text-brand-900 pt-1">
                Total Transfer: {formatRupiah(selectedOrder.total_amount)}
              </p>
            </div>

            <div className="space-y-1 text-xs text-slate-600">
              <p>
                <strong className="text-slate-800">Penerima:</strong> {selectedOrder.recipient_name} (
                {selectedOrder.recipient_phone})
              </p>
              <p>
                <strong className="text-slate-800">Alamat:</strong> {selectedOrder.shipping_address}
              </p>
            </div>

            {/* Upload Payment Proof */}
            <div className="p-3.5 rounded-xl border border-slate-200 space-y-2.5">
              <p className="font-bold text-slate-800 text-xs">Bukti Pembayaran</p>
              {selectedOrder.payment_proof_url && (
                <div className="flex items-center gap-3">
                  <img
                    src={resolveAssetUrl(selectedOrder.payment_proof_url)}
                    alt="Bukti Bayar"
                    className="w-20 h-20 object-cover rounded-lg border border-slate-200"
                  />
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                    <CheckCircle2 className="w-4 h-4" />
                    Sudah diunggah
                  </span>
                </div>
              )}

              {['pending', 'waiting_verification'].includes(selectedOrder.status) && (
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer transition-colors">
                  {uploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>
                    {selectedOrder.payment_proof_url ? 'Ganti Bukti Bayar' : 'Unggah Bukti Bayar'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => handleUploadProof(selectedOrder.id, e.target.files?.[0])}
                  />
                </label>
              )}
            </div>
          </div>
        )}
      </Modal>
    </BuyerLayout>
  );
}
