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
  Star,
  RotateCcw,
  Truck,
  Camera,
  Printer,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import {
  formatRupiah,
  formatDate,
  ORDER_STATUS_META,
  getBuyerShippingLabel,
} from '@/utils/format';
import { useAuth } from '@/context/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import BuyerLayout from '@/components/BuyerLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import SafeImage from '@/components/SafeImage';
import OrderBarcode from '@/components/OrderBarcode';
import OrderTrackingStepper from '@/components/OrderTrackingStepper';
import ShippingLabelModal from '@/components/ShippingLabelModal';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const STATUS_OPTIONS = [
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
  const [labelOrder, setLabelOrder] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Review Modal state
  const [reviewTarget, setReviewTarget] = useState(null); // { order_id, item }
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewPhoto, setReviewPhoto] = useState(null);
  const [reviewPreview, setReviewPreview] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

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
      const list = res.data || [];
      setOrders(list);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
      setSelectedOrder((prev) => {
        if (!prev) return null;
        return list.find((o) => o.id === prev.id) || prev;
      });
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
        setSelectedOrder(res.data);
        fetchOrders();
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const openReviewModal = (orderId, item) => {
    setReviewTarget({ order_id: orderId, item });
    setRating(5);
    setComment('');
    setReviewPhoto(null);
    setReviewPreview('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmittingReview(true);
    try {
      const formData = new FormData();
      formData.append('order_id', String(reviewTarget.order_id));
      formData.append('product_id', String(reviewTarget.item.product_id));
      formData.append('rating', String(rating));
      if (comment.trim()) formData.append('comment', comment.trim());
      if (reviewPhoto) formData.append('photo', reviewPhoto);

      await requestPost(API_ENDPOINTS.REVIEWS.CREATE, formData);
      toast.success('Terima kasih atas ulasan & penilaian Anda!');
      setReviewTarget(null);
      fetchOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Pesanan Saya</h2>
          <Link
            to="/retur"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-bold transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Retur &amp; Pengembalian Dana
          </Link>
        </div>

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
              placeholder="Cari kode pesanan atau nomor resi..."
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
              const canReviewOrder = ['delivered', 'completed'].includes(order.status);
              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-slate-900">
                          {order.order_code}
                        </span>
                        {order.tracking_number && (
                          <span className="text-[11px] font-mono font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            Resi: {order.tracking_number}
                          </span>
                        )}
                      </div>
                      <span className="block text-xs text-slate-500 mt-0.5">
                        {formatDate(order.created_at)} • {getBuyerShippingLabel(order)}
                      </span>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>

                  {/* Compact Step-by-step Tracking preview */}
                  <OrderTrackingStepper
                    status={order.status}
                    trackingLogs={order.tracking_logs || []}
                    showLogs={false}
                  />

                  <div className="space-y-2 pt-1">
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
                        <div className="text-right shrink-0 space-y-1">
                          <span className="block font-bold text-slate-800">
                            {formatRupiah(item.subtotal)}
                          </span>
                          {canReviewOrder && item.product_id && !item.review_id && (
                            <button
                              type="button"
                              onClick={() => openReviewModal(order.id, item)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 hover:text-amber-700"
                            >
                              <Star className="w-3 h-3 fill-amber-400" />
                              Beri Ulasan
                            </button>
                          )}
                          {item.review_id && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                              {item.review_rating}/5 Diulas
                            </span>
                          )}
                        </div>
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
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setLabelOrder(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold transition-colors"
                      >
                        <Printer className="w-4 h-4" />
                        Cetak Resi
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs sm:text-sm font-bold transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        Lacak &amp; Detail
                      </button>
                    </div>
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

      {/* Order Detail, Tracking Stepper, Barcode & Payment Proof Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Lacak & Detail Pesanan ${selectedOrder?.order_code || ''}`}
        maxWidth="max-w-2xl"
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            {/* Step-by-Step Tracking + Scan History */}
            <OrderTrackingStepper
              status={selectedOrder.status}
              trackingLogs={selectedOrder.tracking_logs || []}
              showLogs
            />

            {/* Barcode & Resi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <OrderBarcode
                  value={selectedOrder.tracking_number || selectedOrder.order_code}
                  label="Barcode & Nomor Resi"
                />
                <button
                  type="button"
                  onClick={() => setLabelOrder(selectedOrder)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak Label / Resi Barcode
                </button>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Truck className="w-4 h-4 text-brand-700" />
                  <span>Info Pengiriman</span>
                </div>
                <p className="text-slate-600">
                  Metode:{' '}
                  <strong className="text-slate-800">{getBuyerShippingLabel(selectedOrder)}</strong>
                </p>
                {selectedOrder.courier_name && (
                  <p className="text-slate-600">
                    Kurir: <strong className="text-slate-800">{selectedOrder.courier_name}</strong>
                  </p>
                )}
                <p className="text-slate-600">
                  Ongkir:{' '}
                  <strong className="text-slate-800">
                    {selectedOrder.shipping_cost === 0
                      ? 'Gratis'
                      : formatRupiah(selectedOrder.shipping_cost)}
                  </strong>
                </p>
                {selectedOrder.cod_fee > 0 && (
                  <p className="text-slate-600">
                    Biaya Admin COD:{' '}
                    <strong className="text-slate-800">{formatRupiah(selectedOrder.cod_fee)}</strong>
                  </p>
                )}
              </div>
            </div>

            {/* Delivery Proof Photo from Courier */}
            {selectedOrder.delivery_photo_url && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <p className="font-bold text-emerald-900 text-xs">
                  Bukti Foto Paket Sampai dari Kurir
                </p>
                <a
                  href={resolveAssetUrl(selectedOrder.delivery_photo_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block"
                >
                  <img
                    src={resolveAssetUrl(selectedOrder.delivery_photo_url)}
                    alt="Bukti pengiriman kurir"
                    className="w-44 h-44 object-cover rounded-xl border border-emerald-200 bg-white"
                  />
                </a>
                {selectedOrder.delivery_note && (
                  <p className="text-xs text-emerald-800">{selectedOrder.delivery_note}</p>
                )}
              </div>
            )}

            {/* Payment Info */}
            <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-200 space-y-2">
              <p className="font-bold text-brand-900">
                Pembayaran: {selectedOrder.payment_bank_name}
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
              ) : selectedOrder.payment_type === 'qris' && selectedOrder.payment_qris_image_url ? (
                <div className="flex flex-col items-center pt-1">
                  <img
                    src={resolveAssetUrl(selectedOrder.payment_qris_image_url)}
                    alt="QRIS"
                    className="w-44 h-44 object-contain bg-white p-2 rounded-xl border border-brand-200"
                  />
                </div>
              ) : (
                <p className="text-xs text-brand-800">
                  Siapkan pembayaran tunai saat kurir tiba di alamat Anda.
                </p>
              )}
              <p className="text-xs font-semibold text-brand-900 pt-1">
                Total Tagihan: {formatRupiah(selectedOrder.total_amount)}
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

            {/* Order Items & Reviews */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Daftar Produk</p>
              {(selectedOrder.items || []).map((it) => {
                const canReview = ['delivered', 'completed'].includes(selectedOrder.status);
                return (
                  <div
                    key={it.id}
                    className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {it.product_name} ({it.quantity}x)
                      </p>
                      <p className="text-slate-500">{formatRupiah(it.subtotal)}</p>
                    </div>
                    {canReview && it.product_id && !it.review_id && (
                      <button
                        type="button"
                        onClick={() => openReviewModal(selectedOrder.id, it)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-bold"
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        Beri Ulasan
                      </button>
                    )}
                    {it.review_id && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {it.review_rating}/5
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Upload Payment Proof (for non-COD) */}
            {selectedOrder.shipping_method !== 'cod' && (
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
            )}
          </div>
        )}
      </Modal>

      {/* Buyer Review & Star Rating Modal */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Beri Ulasan & Rating Produk"
        maxWidth="max-w-md"
      >
        {reviewTarget && (
          <form onSubmit={handleSubmitReview} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <p className="text-slate-500">Produk yang diulas:</p>
              <p className="font-bold text-slate-900 mt-0.5">{reviewTarget.item.product_name}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Rating Bintang *
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 transition-transform hover:scale-110"
                    aria-label={`${star} bintang`}
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-bold text-slate-700">{rating}/5</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Komentar / Ulasan (Opsional)
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Bagaimana kualitas produk & pengirimannya?"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Foto Produk (Opsional)
              </label>
              <div className="flex items-center gap-3">
                {reviewPreview && (
                  <img
                    src={reviewPreview}
                    alt="Preview Ulasan"
                    className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                  />
                )}
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                  <Camera className="w-4 h-4 text-brand-700" />
                  <span>{reviewPreview ? 'Ganti Foto' : 'Unggah Foto Produk'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setReviewPhoto(file);
                        setReviewPreview(URL.createObjectURL(file));
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingReview}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60"
              >
                {submittingReview && <Loader2 className="w-4 h-4 animate-spin" />}
                Kirim Ulasan
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ShippingLabelModal
        isOpen={Boolean(labelOrder)}
        onClose={() => setLabelOrder(null)}
        order={labelOrder}
      />
    </BuyerLayout>
  );
}
