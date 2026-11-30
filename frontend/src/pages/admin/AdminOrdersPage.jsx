import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Search, Eye, Loader2 } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPatch, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah, formatDate, ORDER_STATUS_META } from '@/utils/format';
import { useDebounce } from '@/hooks/useDebounce';
import AdminLayout from '@/components/AdminLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Semua Status' },
  { value: 'pending', label: 'Menunggu Pembayaran' },
  { value: 'waiting_verification', label: 'Menunggu Verifikasi' },
  { value: 'paid', label: 'Sudah Dibayar' },
  { value: 'processing', label: 'Sedang Diproses' },
  { value: 'shipped', label: 'Dalam Pengiriman' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
];

const UPDATE_STATUS_OPTIONS = STATUS_FILTER_OPTIONS.filter((o) => o.value !== '');

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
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
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder || !nextStatus) return;
    setUpdating(true);
    try {
      await requestPatch(API_ENDPOINTS.ORDERS.UPDATE_STATUS(selectedOrder.id), {
        status: nextStatus,
      });
      toast.success('Status pesanan diperbarui');
      setSelectedOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
      fetchOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AdminLayout title="Kelola Pesanan">
      <div className="space-y-4">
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
              placeholder="Cari kode pesanan atau penerima..."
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
                      <th className="py-3 pr-4 font-semibold">Kode</th>
                      <th className="py-3 pr-4 font-semibold">Penerima</th>
                      <th className="py-3 pr-4 font-semibold">Metode</th>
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
                            <p className="text-xs text-slate-500">{formatDate(ord.created_at)}</p>
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-slate-800">{ord.recipient_name}</p>
                            <p className="text-xs text-slate-500">{ord.recipient_phone}</p>
                          </td>
                          <td className="py-3 pr-4 text-xs font-medium text-slate-700">
                            {ord.payment_bank_name}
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
                            <button
                              type="button"
                              onClick={() => openDetail(ord)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-bold"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Detail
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

      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Pesanan ${selectedOrder?.order_code || ''}`}
        maxWidth="max-w-xl"
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <p className="text-slate-500">Penerima</p>
                <p className="font-bold text-slate-900">{selectedOrder.recipient_name}</p>
                <p className="text-slate-600">{selectedOrder.recipient_phone}</p>
              </div>
              <div>
                <p className="text-slate-500">Pembayaran</p>
                <p className="font-bold text-slate-900">{selectedOrder.payment_bank_name}</p>
                <p className="font-bold text-brand-800">
                  {formatRupiah(selectedOrder.total_amount)}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-slate-500">Alamat Pengiriman</p>
                <p className="font-medium text-slate-800">{selectedOrder.shipping_address}</p>
              </div>
            </div>

            <div className="space-y-2">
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
                  className="max-h-56 rounded-xl border border-slate-200 object-contain"
                />
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <label className="block text-xs font-bold text-slate-700">Update Status Pesanan</label>
              <div className="flex flex-col sm:flex-row gap-2">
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
