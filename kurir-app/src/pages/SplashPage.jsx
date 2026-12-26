import { useNavigate } from 'react-router-dom';
import { Zap, ArrowRight, ShieldCheck, Truck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function SplashPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const handleEnter = () => {
    navigate(isAuthenticated ? '/menu' : '/login');
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-6 text-white relative overflow-hidden"
      style={{
        background: 'linear-gradient(155deg, #064e29 0%, #00793a 52%, #159936 100%)',
      }}
    >
      <div className="max-w-sm w-full text-center space-y-8 relative z-10">
        {/* Clickable Logo GERCEP EXPRES */}
        <button
          type="button"
          onClick={handleEnter}
          className="group mx-auto flex flex-col items-center focus:outline-none"
        >
          <div className="w-36 h-36 rounded-[2rem] bg-white p-5 shadow-2xl ring-4 ring-gold-400/50 group-hover:scale-105 group-active:scale-95 transition-transform flex flex-col items-center justify-center">
            <div className="w-20 h-20 rounded-2xl bg-brand-700 flex items-center justify-center shadow-inner">
              <Zap className="w-12 h-12 fill-gold-400 text-gold-400" />
            </div>
            <span className="mt-2 text-[11px] font-extrabold tracking-widest text-brand-900 uppercase">
              TOKO UMKM
            </span>
          </div>

          <div className="mt-6 space-y-1.5">
            <h1 className="text-3xl font-extrabold tracking-tight flex items-center justify-center gap-1.5">
              <span>GERCEP EXPRES</span>
              <Zap className="w-7 h-7 fill-gold-400 text-gold-400" />
            </h1>
            <p className="text-xs sm:text-sm text-brand-100">
              Aplikasi Kurir, Scan Barcode &amp; Pengiriman Paket Terintegrasi TOKO UMKM
            </p>
          </div>
        </button>

        <div className="space-y-3">
          <button
            type="button"
            onClick={handleEnter}
            className="w-full py-3.5 px-6 rounded-2xl bg-gold-400 hover:bg-gold-300 active:scale-[0.99] text-slate-950 font-extrabold text-sm shadow-lg inline-flex items-center justify-center gap-2 transition-all"
          >
            <span>Tekan untuk Masuk Menu</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="grid grid-cols-2 gap-2 text-[11px] text-brand-100">
            <div className="p-2.5 rounded-xl bg-white/10 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
              <span>Admin Cabang</span>
            </div>
            <div className="p-2.5 rounded-xl bg-white/10 flex items-center justify-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-gold-400" />
              <span>Kurir Lapangan</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
