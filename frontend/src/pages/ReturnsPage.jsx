import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { RotateCcw, Plus, Upload, Loader2, ShieldCheck } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah, formatDate, RETURN_STATUS_META } from '@/utils/format';
import { useAuth } from '@/context/AuthContext';
import BuyerLayout from '@/components/BuyerLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const REASON_OPTIONS = [
  { value: 'Produk Rusak / Tidak Segar', label: 'Produk Rusak / Tidak Segar' },
  { value: 'Barang Kurang / Tidak Lengkap', label: 'Barang Kurang / Tidak Lengkap' },
  { value: 'Produk Salah Kirim', label: 'Produk Salah Kirim' },
  { value: 'Pesanan Tidak Kunjung Tiba', label: 'Pesanan Tidak Kunjung Tiba' },
  { value: 'Lainnya', label: 'Alasan Lainnya' },
];

export default function ReturnsPage() {
  const { isAuthenticated } = useAuth();
  const [returns, setReturns] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [reason, setReason] = useState(REASON_OPTIONS[0].value);
  const [description, setDescription] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundMethod, setRefundMethod] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchReturns = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [retRes, ordRes] = await Promise.all([
        requestGet(API_ENDPOINTS.RETURNS.LIST, { page, limit }),
        requestGet(API_ENDPOINTS.ORDERS.LIST, { limit: 50 }),
      ]);
      setReturns(retRes.data || []);
      setPagination(retRes.pagination || { page: 1, limit, total: 0, totalPages: 1 });
      const eligibleOrders = (ordRes.data || []).filter((o) =>
        ['paid', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'completed'].includes(o.status)
      );
      setOrders(eligibleOrders);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, page, limit]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  const openModal = () => {
    const firstOrder = orders[0];
    setSelectedOrderId(firstOrder?.id || null);
    setReason(REASON_OPTIONS[0].value);
    setDescription('');
    setRefundAmount(firstOrder ? String(firstOrder.total_amount) : '');
    setRefundMethod('');
    setEvidenceFile(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrderId) {
      toast.error('Pilih pesanan yang ingin diretur');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('order_id', String(selectedOrderId));
      formData.append('reason', reason);
      formData.append('description', description.trim());
      if (refundAmount) formData.append('refund_amount', refundAmount);
      formData.append('refund_method', refundMethod.trim());
      if (evidenceFile) formData.append('evidence', evidenceFile);

      await requestPost(API_ENDPOINTS.RETURNS.CREATE, formData);
      toast.success('Pengajuan retur & pengembalian dana terkirim!');
      setModalOpen(false);
      fetchReturns();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <BuyerLayout>
        <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto">
            <RotateCcw className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Retur &amp; Pengembalian Dana</h2>
          <p className="text-sm text-slate-600">
            Masuk terlebih dahulu untuk mengajukan retur barang atau pengembalian dana pesanan Anda.
          </p>
          <Link
            to="/masuk?redirect=/retur"
            className="inline-block px-6 py-2.5 rounded-xl bg-brand-700 text-white font-semibold text-sm"
          >
            Masuk Sekarang
          </Link>
        </div>
      </BuyerLayout>
    );
  }

  const orderOptions = orders.map((o) => ({
    value: o.id,
    label: `${o.order_code} (${formatRupiah(o.total_amount)})`,
  }));

  return (
    <BuyerLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <RotateCcw className="w-6 h-6 text-brand-700" />
              Retur &amp; Pengembalian Dana
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Jaminan pengembalian dana apabila produk rusak, kurang, atau tidak sesuai pesanan.
            </p>
          </div>
          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ajukan Retur / Dana
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-brand-50 border border-brand-200 flex items-start gap-3 text-xs text-brand-900">
          <ShieldCheck className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">Garansi Belanja Aman TOKO UMKM</p>
            <p className="text-brand-800">
              Sertakan foto atau video unboxing maksimal 1x24 jam setelah paket diterima untuk proses verifikasi pengembalian dana yang lebih cepat.
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner text="Memuat pengajuan retur..." />
        ) : returns.length === 0 ? (
          <EmptyState
            icon={RotateCcw}
            title="Belum ada pengajuan retur"
            description="Jika ada kendala pada pesanan Anda, klik Ajukan Retur / Dana."
          />
        ) : (
          <div className="space-y-4">
            {returns.map((ret) => {
              const meta = RETURN_STATUS_META[ret.status] || RETURN_STATUS_META.pending;
              return (
                <div
                  key={ret.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <span className="text-sm font-extrabold text-slate-900">{ret.return_code}</span>
                      <span className="block text-xs text-slate-500">
                        Pesanan: {ret.order_code} • {formatDate(ret.created_at)}
                      </span>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-slate-500">Alasan Retur</p>
                      <p className="font-bold text-slate-800">{ret.reason}</p>
                      {ret.description && <p className="text-slate-600 mt-1">{ret.description}</p>}
                    </div>
                    <div>
                      <p className="text-slate-500">Nominal Pengembalian</p>
                      <p className="text-sm font-extrabold text-brand-800">
                        {formatRupiah(ret.refund_amount)}
                      </p>
                      {ret.refund_method && (
                        <p className="text-slate-600 mt-0.5">Tujuan: {ret.refund_method}</p>
                      )}
                    </div>
                  </div>

                  {ret.evidence_url && (
                    <div className="pt-1">
                      <p className="text-[11px] font-semibold text-slate-500 mb-1">Bukti Lampiran:</p>
                      {/\.(mp4|webm|mov|ogg)$/i.test(ret.evidence_url) ? (
                        <video
                          src={resolveAssetUrl(ret.evidence_url)}
                          controls
                          className="max-h-40 rounded-xl border border-slate-200"
                        />
                      ) : (
                        <img
                          src={resolveAssetUrl(ret.evidence_url)}
                          alt="Bukti Retur"
                          className="w-24 h-24 object-cover rounded-xl border border-slate-200"
                        />
                      )}
                    </div>
                  )}

                  {ret.admin_notes && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <strong className="text-slate-800">Catatan Admin:</strong> {ret.admin_notes}
                    </div>
                  )}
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Ajukan Retur & Pengembalian Dana"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Pilih Pesanan *
            </label>
            <AppSelect
              options={orderOptions}
              value={orderOptions.find((o) => o.value === selectedOrderId) || null}
              onChange={(opt) => {
                const ordId = opt ? opt.value : null;
                setSelectedOrderId(ordId);
                const ord = orders.find((o) => o.id === ordId);
                if (ord) setRefundAmount(String(ord.total_amount));
              }}
              placeholder="Pilih kode pesanan"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Alasan *</label>
            <AppSelect
              options={REASON_OPTIONS}
              value={REASON_OPTIONS.find((o) => o.value === reason) || REASON_OPTIONS[0]}
              onChange={(opt) => setReason(opt ? opt.value : REASON_OPTIONS[0].value)}
              isSearchable={false}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nominal Dana (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Rekening / E-Wallet Tujuan
              </label>
              <input
                type="text"
                value={refundMethod}
                onChange={(e) => setRefundMethod(e.target.value)}
                placeholder="Contoh: BRI 123456 a.n. Siti"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Keterangan Detail
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi barang yang bermasalah..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Foto / Video Bukti (Opsional)
            </label>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
              <Upload className="w-4 h-4 text-brand-700" />
              <span>{evidenceFile ? evidenceFile.name : 'Pilih Foto / Video'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                className="hidden"
                onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
              />
            </label>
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
              disabled={submitting || orders.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Kirim Pengajuan
            </button>
          </div>
        </form>
      </Modal>
    </BuyerLayout>
  );
}
