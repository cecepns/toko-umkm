import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Banknote,
  ShoppingBag,
  Clock,
  Package,
  FolderTree,
  GitBranch,
  ArrowRight,
  Users,
  Copy,
  Printer,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet } from '@/utils/request';
import { formatRupiah, formatDate, ORDER_STATUS_META } from '@/utils/format';
import { formatOrderCopyText, copyTextToClipboard } from '@/utils/orderExport';
import AdminLayout from '@/components/AdminLayout';
import ShippingLabelModal from '@/components/ShippingLabelModal';
import { LoadingSpinner } from '@/components/LoadingState';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [labelOrder, setLabelOrder] = useState(null);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await requestGet(API_ENDPOINTS.ADMIN.STATS);
        setStats(res.data);
      } catch {
        setStats(null);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  const cards = stats
    ? [
        {
          label: 'Total Pendapatan',
          value: formatRupiah(stats.total_revenue),
          icon: Banknote,
          color: 'bg-brand-50 text-brand-700',
        },
        {
          label: 'Total Pesanan',
          value: stats.total_orders,
          icon: ShoppingBag,
          color: 'bg-emerald-50 text-emerald-700',
        },
        {
          label: 'Perlu Verifikasi',
          value: stats.pending_orders,
          icon: Clock,
          color: 'bg-amber-50 text-amber-700',
        },
        {
          label: 'Total Produk',
          value: stats.total_products,
          icon: Package,
          color: 'bg-teal-50 text-teal-700',
        },
        {
          label: 'Member Buah & Sayur',
          value: stats.total_memberships || 0,
          icon: Users,
          color: 'bg-rose-50 text-rose-700',
        },
      ]
    : [];

  return (
    <AdminLayout title="Dashboard">
      {loading ? (
        <LoadingSpinner text="Memuat ringkasan toko..." />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                    <p className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                      {card.value}
                    </p>
                  </div>
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${card.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Links */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/admin/produk"
              className="bg-white rounded-2xl border border-slate-200/80 p-4 hover:border-brand-400 transition-colors flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <Package className="w-5 h-5 text-brand-700" />
                <span className="text-sm font-bold text-slate-800">Kelola Produk</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
            <Link
              to="/admin/kategori"
              className="bg-white rounded-2xl border border-slate-200/80 p-4 hover:border-brand-400 transition-colors flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <FolderTree className="w-5 h-5 text-brand-700" />
                <span className="text-sm font-bold text-slate-800">
                  Kategori ({stats?.total_categories || 0})
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
            <Link
              to="/admin/sub-kategori"
              className="bg-white rounded-2xl border border-slate-200/80 p-4 hover:border-brand-400 transition-colors flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <GitBranch className="w-5 h-5 text-brand-700" />
                <span className="text-sm font-bold text-slate-800">
                  Sub Kategori ({stats?.total_sub_categories || 0})
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>

          {/* Recent Orders */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">Pesanan Terbaru</h2>
              <Link
                to="/admin/pesanan"
                className="text-xs font-bold text-brand-700 hover:text-brand-800"
              >
                Lihat Semua
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Kode</th>
                    <th className="py-2.5 pr-4 font-semibold">Pembeli</th>
                    <th className="py-2.5 pr-4 font-semibold">Tanggal</th>
                    <th className="py-2.5 pr-4 font-semibold">Total</th>
                    <th className="py-2.5 pr-4 font-semibold">Status</th>
                    <th className="py-2.5 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(stats?.recent_orders || []).map((ord) => {
                    const meta = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.pending;
                    return (
                      <tr key={ord.id}>
                        <td className="py-3 pr-4 font-bold text-slate-900">{ord.order_code}</td>
                        <td className="py-3 pr-4 text-slate-700">{ord.recipient_name}</td>
                        <td className="py-3 pr-4 text-xs text-slate-500">
                          {formatDate(ord.created_at)}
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
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await copyTextToClipboard(formatOrderCopyText(ord));
                                toast.success(`Info order ${ord.order_code} disalin`);
                              }}
                              title="Salin data order (Nama, Produk, Resi)"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setLabelOrder(ord)}
                              title="Cetak Resi"
                              className="p-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-800"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ShippingLabelModal
        isOpen={Boolean(labelOrder)}
        onClose={() => setLabelOrder(null)}
        order={labelOrder}
      />
    </AdminLayout>
  );
}
