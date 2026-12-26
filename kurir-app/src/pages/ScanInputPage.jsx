import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Camera,
  PackagePlus,
  Loader2,
  MessageCircle,
  MapPin,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost, getErrorMessage } from '@/utils/request';
import { formatRupiah, buildWhatsappUrl } from '@/utils/format';
import { useDebounce } from '@/hooks/useDebounce';
import AppShell from '@/components/AppShell';
import BarcodeScannerModal from '@/components/BarcodeScannerModal';
import Pagination from '@/components/Pagination';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

export default function ScanInputPage() {
  const navigate = useNavigate();
  const [codeInput, setCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const fetchMyPackages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.COURIER.ORDERS, {
        page,
        limit,
        courier_state: 'sedang_diantar',
        search: debouncedSearch || undefined,
      });
      setOrders(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch]);

  useEffect(() => {
    fetchMyPackages();
  }, [fetchMyPackages]);

  const processScanInput = async (rawCode) => {
    const clean = String(rawCode || '').trim();
    if (!clean) return;
    setSubmitting(true);
    try {
      const res = await requestPost(API_ENDPOINTS.COURIER.SCAN_INPUT, { code: clean });
      toast.success(res.message || 'Paket berhasil masuk daftar antar');
      setCodeInput('');
      fetchMyPackages();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title="Scan Input Muat Paket" showBack>
      <div className="space-y-4">
        {/* Scan Input Card */}
        <div className="bg-brand-900 text-white rounded-2xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold">
                Scan Barcode Input (Sebelum Dikirim)
              </h2>
              <p className="text-[11px] text-brand-100">
                Scan barcode paket yang akan dibawa kurir. Otomatis masuk ke daftar paket antar &amp; status berubah Sedang Diantar.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="px-3.5 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 shrink-0 shadow-sm"
            >
              <Camera className="w-4 h-4" />
              Kamera Scan
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              processScanInput(codeInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Ketik atau scan nomor resi: RESI-..."
              className="flex-1 h-10 px-3.5 rounded-xl bg-white text-slate-900 text-sm font-mono placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-xs inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <PackagePlus className="w-4 h-4" />
              )}
              Input
            </button>
          </form>
        </div>

        {/* Daftar Paket Order (Tabel No | Paket | Qty sesuai sketsa) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Daftar Paket Sedang Diantar ({pagination.total})
              </h3>
              <p className="text-[11px] text-slate-500">
                Klik tombol Scan Output / Foto saat paket sampai di lokasi pelanggan.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama / resi / alamat..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>

          {loading ? (
            <LoadingSpinner text="Memuat daftar paket antar..." />
          ) : orders.length === 0 ? (
            <EmptyState
              title="Belum ada paket yang discan input"
              description="Gunakan tombol Kamera Scan atau ketik nomor resi di atas untuk memasukkan paket ke daftar antar."
            />
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                      <th className="py-2.5 px-2.5 font-bold w-10 text-center">No</th>
                      <th className="py-2.5 px-3 font-bold">Paket (Nama, Alamat, No. HP, Total)</th>
                      <th className="py-2.5 px-3 font-bold">Qty &amp; Barang</th>
                      <th className="py-2.5 px-3 font-bold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((ord, idx) => {
                      const isCod = ord.shipping_method === 'cod';
                      const itemCount = (ord.items || []).reduce(
                        (sum, it) => sum + Number(it.quantity || 1),
                        0
                      );
                      return (
                        <tr key={ord.id} className="align-top hover:bg-slate-50/70">
                          <td className="py-3 px-2.5 text-center font-extrabold text-slate-700">
                            {(page - 1) * limit + idx + 1}
                          </td>
                          <td className="py-3 px-3 space-y-1">
                            <p className="font-mono text-[11px] font-bold text-brand-700">
                              {ord.tracking_number || ord.order_code}
                            </p>
                            <p className="font-extrabold text-slate-900 text-xs sm:text-sm">
                              {ord.recipient_name}
                            </p>
                            <p className="text-slate-600 flex items-start gap-1">
                              <MapPin className="w-3.5 h-3.5 text-brand-700 shrink-0 mt-0.5" />
                              <span>{ord.shipping_address}</span>
                            </p>
                            <p className="font-semibold text-slate-700">
                              HP/WA: {ord.recipient_phone}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                                  isCod
                                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                {isCod ? 'COD' : 'LUNAS'}
                              </span>
                              <span className="font-extrabold text-brand-800">
                                {formatRupiah(ord.total_amount)}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 space-y-1 min-w-[140px]">
                            <p className="font-extrabold text-slate-800">{itemCount} item</p>
                            <ul className="space-y-0.5 text-[11px] text-slate-600">
                              {(ord.items || []).map((it) => (
                                <li key={it.id}>
                                  • {it.product_name} ({it.quantity})
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="flex flex-col items-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    `/scan-output?code=${encodeURIComponent(
                                      ord.tracking_number || ord.order_code
                                    )}`
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-[11px] font-bold whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Scan Output
                              </button>
                              {ord.recipient_phone && (
                                <a
                                  href={buildWhatsappUrl(
                                    ord.recipient_phone,
                                    `Halo ${ord.recipient_name}, kurir GERCEP EXPRES sedang mengantar paket ${ord.tracking_number || ord.order_code}.`
                                  )}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold whitespace-nowrap"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  Chat WA
                                </a>
                              )}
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

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        title="Scan Barcode Input Paket"
        onDetected={(code) => {
          setCodeInput(code);
          processScanInput(code);
        }}
      />
    </AppShell>
  );
}
