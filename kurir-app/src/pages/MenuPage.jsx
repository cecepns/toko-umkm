import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FolderKanban,
  ScanBarcode,
  MapPinned,
  PackageCheck,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet } from '@/utils/request';
import { useAuth } from '@/context/AuthContext';
import AppShell from '@/components/AppShell';

export default function MenuPage() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSummary = async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.COURIER.SUMMARY);
      setSummary(res.data || null);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const menuCards = [
    {
      num: '1',
      title: 'Data Orderan (Qty)',
      desc: 'Folder tanggal harian, cek fisik, PDF & email kepala cabang',
      icon: FolderKanban,
      to: '/data-order',
      adminOnly: true,
      accent: 'from-brand-800 to-brand-600',
      badge: isAdmin ? `${summary?.today_orders ?? 0} Hari Ini` : 'Khusus Admin',
    },
    {
      num: '2',
      title: 'Scan Output & Status',
      desc: 'Belum kirim, terkirim + foto bukti, tertunda & transfer salah sortir',
      icon: ScanBarcode,
      to: '/scan-output',
      adminOnly: false,
      accent: 'from-emerald-700 to-teal-600',
      badge: `${summary?.belum_kirim ?? 0} Belum Kirim`,
    },
    {
      num: '3',
      title: 'Cek Status Pengiriman',
      desc: 'Lacak nomor resi 5 tahap sinkron Toko UMKM & edit status',
      icon: MapPinned,
      to: '/cek-status',
      adminOnly: false,
      accent: 'from-amber-600 to-gold-500',
      badge: `${summary?.terkirim ?? 0} Terkirim`,
    },
    {
      num: '4',
      title: 'Scan Input Paket',
      desc: 'Scan barcode paket sebelum dikirim, otomatis masuk daftar antar',
      icon: PackageCheck,
      to: '/scan-input',
      adminOnly: false,
      accent: 'from-brand-950 to-brand-700',
      badge: `${summary?.sedang_diantar ?? 0} Diantar`,
    },
  ];

  const handleOpenMenu = (card) => {
    if (card.adminOnly && !isAdmin) {
      toast.error('Menu 1 (Data Orderan) khusus diakses oleh Admin');
      return;
    }
    navigate(card.to);
  };

  return (
    <AppShell title="GERCEP EXPRES">
      <div className="space-y-5">
        {/* Welcome & Live Qty Strip */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500">Halo, {isAdmin ? 'Admin' : 'Kurir'}</p>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {user?.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={loadSummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="p-2 rounded-xl bg-amber-50 border border-amber-100">
              <p className="text-lg font-extrabold text-amber-800">{summary?.belum_kirim ?? '-'}</p>
              <p className="text-[10px] font-semibold text-amber-700">Belum Kirim</p>
            </div>
            <div className="p-2 rounded-xl bg-purple-50 border border-purple-100">
              <p className="text-lg font-extrabold text-purple-800">{summary?.sedang_diantar ?? '-'}</p>
              <p className="text-[10px] font-semibold text-purple-700">Diantar</p>
            </div>
            <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100">
              <p className="text-lg font-extrabold text-emerald-800">{summary?.terkirim ?? '-'}</p>
              <p className="text-[10px] font-semibold text-emerald-700">Terkirim</p>
            </div>
            <div className="p-2 rounded-xl bg-rose-50 border border-rose-100">
              <p className="text-lg font-extrabold text-rose-800">
                {(summary?.tertunda ?? 0) + (summary?.transfer_paket ?? 0)}
              </p>
              <p className="text-[10px] font-semibold text-rose-700">Tunda/Pindah</p>
            </div>
          </div>
        </div>

        {/* 4 Icon Menu Grid (2x2) */}
        <div className="grid grid-cols-2 gap-3.5">
          {menuCards.map((card) => {
            const Icon = card.icon;
            const locked = card.adminOnly && !isAdmin;
            return (
              <button
                key={card.num}
                type="button"
                onClick={() => handleOpenMenu(card)}
                className={`relative text-left rounded-2xl p-4 sm:p-5 border transition-all flex flex-col justify-between min-h-[175px] shadow-xs ${
                  locked
                    ? 'bg-slate-100 border-slate-200 opacity-75 cursor-not-allowed'
                    : 'bg-white border-slate-200 hover:border-brand-500 hover:shadow-md active:scale-[0.98]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.accent} text-white flex items-center justify-center shadow-sm`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      locked
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-brand-50 text-brand-800 border border-brand-200'
                    }`}
                  >
                    {locked && <Lock className="w-2.5 h-2.5" />}
                    {card.badge}
                  </span>
                </div>

                <div className="mt-4 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Menu {card.num}
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                    {card.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
