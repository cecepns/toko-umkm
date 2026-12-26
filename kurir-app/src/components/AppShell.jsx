import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Zap,
  ArrowLeft,
  User,
  LogOut,
  ShieldCheck,
  Phone,
  MapPin,
  Building2,
  Menu,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Modal from './Modal';

export default function AppShell({ title = 'GERCEP EXPRES', showBack = false, children }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-40 bg-brand-900 text-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {showBack ? (
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
                aria-label="Kembali ke menu"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <Link
                to={isAdmin ? '/data-order' : '/menu'}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
                title={isAdmin ? 'Menu Admin' : 'Menu Utama'}
              >
                <Menu className="w-5 h-5" />
              </Link>
            )}
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-white p-0.5 shrink-0 flex items-center justify-center shadow-2xs">
                <img
                  src="/logo.png"
                  alt="Logo GERCEP EXPRES"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-sm font-extrabold tracking-tight truncate">{title}</span>
                </div>
                <p className="text-[10px] text-brand-200 leading-none">
                  {isAdmin ? 'Mode Admin Cabang' : 'Mode Kurir Lapangan'}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold shrink-0 transition-colors"
          >
            {isAdmin ? (
              <ShieldCheck className="w-4 h-4 text-gold-400" />
            ) : (
              <User className="w-4 h-4 text-gold-400" />
            )}
            <span className="max-w-[96px] truncate">{user?.name || 'Login'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-4 sm:py-6">{children}</main>

      <Modal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Profil Akun GERCEP EXPRES"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4 text-sm">
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-brand-50 border border-brand-200">
            <div className="w-11 h-11 rounded-full bg-brand-700 text-white font-extrabold flex items-center justify-center text-base shrink-0">
              {(user?.name || 'G').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="font-extrabold text-slate-900 truncate">{user?.name}</p>
              <span className="inline-block px-2 py-0.5 rounded-md bg-brand-700 text-white text-[10px] font-bold uppercase">
                {isAdmin ? 'Admin' : 'Kurir'}
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-700">
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-brand-700 shrink-0" />
              <span>No. HP: <strong>{user?.phone || '-'}</strong></span>
            </p>
            <p className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-brand-700 shrink-0" />
              <span>Cabang: <strong>{user?.branch_name || 'Pusat Sliyeg, Indramayu'}</strong></span>
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
              <span>Alamat: <strong>{user?.address || '-'}</strong></span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setProfileOpen(false);
              logout();
              navigate('/login', { replace: true });
            }}
            className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs inline-flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            Keluar Akun
          </button>
        </div>
      </Modal>
    </div>
  );
}
