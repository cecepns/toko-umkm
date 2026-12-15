import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Search, Eye, Loader2, RotateCcw } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPatch, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah, formatDate, RETURN_STATUS_META } from '@/utils/format';
import { useDebounce } from '@/hooks/useDebounce';
import AdminLayout from '@/components/AdminLayout';
import AppSelect from '@/components/AppSelect';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Semua Status' },
  { value: 'pending', label: 'Menunggu Tinjauan' },
  { value: 'approved', label: 'Disetujui' },
  { value: 'refunded', label: 'Dana Dikembalikan' },
  { value: 'rejected', label: 'Ditolak' },
];

const UPDATE_STATUS_OPTIONS = STATUS_FILTER_OPTIONS.filter((o) => o.value !== '');

export default function AdminReturnsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState('pending');
  const [adminNotes, setAdminNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchReturns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.RETURNS.LIST, {
        page,
        limit,
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
      });
      setItems(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  const openDetail = (ret) => {
    setSelected(ret);
    setNextStatus(ret.status);
    setAdminNotes(ret.admin_notes || '');
  };

  const handleUpdate = async () => {
    if (!selected) return;
    setUpdating(true);
    try {
      const res = await requestPatch(API_ENDPOINTS.RETURNS.UPDATE_STATUS(selected.id), {
        status: nextStatus,
        admin_notes: adminNotes.trim() || null,
      });
      toast.success('Status retur diperbarui');
      setSelected((prev) => (prev ? { ...prev, ...res.data } : null));
      fetchReturns();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AdminLayout title="Retur & Pengembalian Dana">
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
              placeholder="Cari kode retur, pesanan, atau pembeli..."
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
            <LoadingSpinner text="Memuat pengajuan retur..." />
          ) : items.length === 0 ? (
            <EmptyState
              icon={RotateCcw}
              title="Belum ada pengajuan retur"
              description="Pengajuan retur dan pengembalian dana dari pembeli akan tampil di sini."
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Kode &amp; Pesanan</th>
                      <th className="py-3 pr-4 font-semibold">Pembeli</th>
                      <th className="py-3 pr-4 font-semibold">Alasan</th>
                      <th className="py-3 pr-4 font-semibold">Nominal</th>
                      <th className="py-3 pr-4 font-semibold">Status</th>
                      <th className="py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((ret) => {
                      const meta = RETURN_STATUS_META[ret.status] || RETURN_STATUS_META.pending;
                      return (
                        <tr key={ret.id}>
                          <td className="py-3 pr-4">
                            <p className="font-bold text-slate-900">{ret.return_code}</p>
                            <p className="text-xs text-slate-500">
                              {ret.order_code} • {formatDate(ret.created_at)}
                            </p>
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-slate-800">{ret.buyer_name}</p>
                            <p className="text-xs text-slate-500">{ret.buyer_phone || '-'}</p>
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-700">{ret.reason}</td>
                          <td className="py-3 pr-4 font-bold text-brand-800">
                            {formatRupiah(ret.refund_amount)}
                          </td>
                          <td className="py-3 pr-4">
                            <span className={`px-2 py-0.5 rounded-md text-xs font-bold border ${meta.color}`}>
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => openDetail(ret)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-bold"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Proses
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
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Retur ${selected?.return_code || ''}`}
        maxWidth="max-w-lg"
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p>
                <strong>Pembeli:</strong> {selected.buyer_name} ({selected.buyer_phone || '-'})
              </p>
              <p>
                <strong>Pesanan:</strong> {selected.order_code}
              </p>
              <p>
                <strong>Alasan:</strong> {selected.reason}
              </p>
              {selected.description && (
                <p>
                  <strong>Keterangan:</strong> {selected.description}
                </p>
              )}
              <p>
                <strong>Nominal Dana:</strong>{' '}
                <span className="font-bold text-brand-800">
                  {formatRupiah(selected.refund_amount)}
                </span>
              </p>
              {selected.refund_method && (
                <p>
                  <strong>Tujuan Pengembalian:</strong> {selected.refund_method}
                </p>
              )}
            </div>

            {selected.evidence_url && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-700">Bukti Lampiran Pembeli</p>
                {/\.(mp4|webm|mov|ogg)$/i.test(selected.evidence_url) ? (
                  <video
                    src={resolveAssetUrl(selected.evidence_url)}
                    controls
                    className="max-h-52 rounded-xl border border-slate-200"
                  />
                ) : (
                  <img
                    src={resolveAssetUrl(selected.evidence_url)}
                    alt="Bukti Retur"
                    className="max-h-52 rounded-xl border border-slate-200 object-contain"
                  />
                )}
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status Retur</label>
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
                  placeholder="Informasi transfer balik atau alasan keputusan"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={handleUpdate}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60"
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
