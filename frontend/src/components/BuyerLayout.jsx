import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Search,
  ShoppingCart,
  Package,
  User,
  ShieldCheck,
  LogOut,
  MapPin,
  Phone,
  Instagram,
  Facebook,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet } from '@/utils/request';

function TikTokIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
    </svg>
  );
}

const DEFAULT_SETTINGS = {
  store_name: 'TOKO UMKM',
  tagline: 'Belanja Kebutuhan Harian & Produk UMKM Terlengkap',
  address: 'Gang Nyilapda Kriya, RT.30/RW.07, Desa Tugu Lor, Kec. Sliyeg, Kab. Indramayu, Jawa Barat 45281, Indonesia',
  phone: '',
  instagram_url: '',
  tiktok_url: '',
  facebook_url: '',
};

export default function BuyerLayout({ children }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  useEffect(() => {
    let active = true;
    const loadSettings = async () => {
      try {
        const res = await requestGet(API_ENDPOINTS.SETTINGS.GET);
        if (active && res?.data) {
          setSettings({ ...DEFAULT_SETTINGS, ...res.data });
        }
      } catch {
        // Keep defaults on error
      }
    };
    loadSettings();
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/katalog?search=${encodeURIComponent(q)}` : '/katalog');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
      isActive
        ? 'text-brand-800 bg-brand-50'
        : 'text-slate-600 hover:text-brand-700 hover:bg-slate-50'
    }`;

  const mobileNavClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-0.5 flex-1 py-1.5 text-[11px] font-medium transition-colors ${
      isActive ? 'text-brand-700 font-semibold' : 'text-slate-500'
    }`;

  const hasSocmed = Boolean(
    settings.instagram_url || settings.tiktok_url || settings.facebook_url
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 pb-16 md:pb-0">
      {/* Top Store Info Strip (Desktop - Dynamic Address & Tagline) */}
      <div className="hidden md:block bg-brand-900 text-brand-100 text-[11px] font-medium">
        <div className="max-w-7xl mx-auto px-6 h-8 flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-gold-400 shrink-0" />
            <span className="truncate">
              {settings.store_name}
              {settings.address ? ` • ${settings.address}` : ''}
            </span>
          </span>
          {settings.tagline && <span className="shrink-0">{settings.tagline}</span>}
        </div>
      </div>

      {/* Desktop Header */}
      <header className="hidden md:block sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <img src="/logo.png" alt={settings.store_name} className="w-11 h-11 object-contain" />
            <div>
              <span className="block text-base font-extrabold text-brand-900 leading-tight tracking-tight">
                {settings.store_name}
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Belanja Online Terpercaya
              </span>
            </div>
          </Link>

          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari buah, sayur, sembako, fashion..."
              className="w-full h-10 pl-10 pr-20 rounded-xl bg-slate-100 border border-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/15 transition-all"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold transition-colors"
            >
              Cari
            </button>
          </form>

          <nav className="flex items-center gap-1.5">
            <NavLink to="/" end className={navLinkClass}>
              Beranda
            </NavLink>
            <NavLink to="/katalog" className={navLinkClass}>
              Katalog
            </NavLink>
            <NavLink to="/pesanan" className={navLinkClass}>
              Pesanan
            </NavLink>
            <NavLink to="/retur" className={navLinkClass}>
              <span className="inline-flex items-center gap-1">
                <RotateCcw className="w-3.5 h-3.5" />
                Retur
              </span>
            </NavLink>

            <div className="h-5 w-px bg-slate-200 mx-2" />

            <Link
              to="/keranjang"
              className="relative inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-brand-50 text-brand-800 hover:bg-brand-100 font-semibold text-sm transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Keranjang</span>
              {totalItems > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand-700 text-white text-[11px] font-bold flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="flex items-center gap-1.5 ml-1">
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-semibold transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Admin
                  </Link>
                )}
                <Link
                  to="/akun"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 transition-colors"
                >
                  <User className="w-4 h-4 text-brand-700" />
                  <span className="max-w-[100px] truncate">{user?.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    if (location.pathname.startsWith('/admin')) navigate('/');
                  }}
                  title="Keluar"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/masuk"
                className="ml-1 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold transition-colors"
              >
                Masuk
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Mobile & Tablet Top Header */}
      <header className="md:hidden sticky top-0 z-40 bg-brand-900 text-white shadow-sm">
        <div className="px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <Link to="/" className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white p-1 shadow-xs shrink-0 flex items-center justify-center">
                <img
                  src="/logo.png"
                  alt={settings.store_name}
                  className="w-full h-full object-contain"
                />
              </div>
              <h1 className="text-base font-extrabold tracking-tight truncate leading-tight">
                {settings.store_name}
              </h1>
            </Link>
            <div className="flex items-center gap-2 shrink-0">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin
                </Link>
              )}
              <Link
                to="/keranjang"
                className="relative p-2 rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
                aria-label="Keranjang"
              >
                <ShoppingCart className="w-5 h-5" />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gold-500 text-brand-950 text-[10px] font-extrabold flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </Link>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari buah, sayur, sembako, fashion..."
              className="w-full h-9 pl-10 pr-4 rounded-xl bg-white text-slate-800 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </form>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Store Footer (Dynamic Address & Optional Social Media) */}
      <footer className="bg-white border-t border-slate-200/80 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex items-start gap-3 max-w-md">
              <img
                src="/logo.png"
                alt={settings.store_name}
                className="w-11 h-11 object-contain shrink-0"
              />
              <div className="space-y-1">
                <p className="font-bold text-slate-900 text-sm">{settings.store_name}</p>
                {settings.address && (
                  <p className="text-xs text-slate-600 flex items-start gap-1.5 leading-relaxed">
                    <MapPin className="w-3.5 h-3.5 text-brand-700 shrink-0 mt-0.5" />
                    <span>{settings.address}</span>
                  </p>
                )}
                {settings.phone && (
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-brand-700 shrink-0" />
                    <span>{settings.phone}</span>
                  </p>
                )}
              </div>
            </div>

            {hasSocmed && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-800">Ikuti Kami</p>
                <div className="flex items-center gap-2.5">
                  {settings.instagram_url && (
                    <a
                      href={settings.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-brand-500 hover:text-brand-700 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <Instagram className="w-4 h-4" />
                      <span>Instagram</span>
                    </a>
                  )}
                  {settings.tiktok_url && (
                    <a
                      href={settings.tiktok_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-brand-500 hover:text-brand-700 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <TikTokIcon className="w-4 h-4" />
                      <span>TikTok</span>
                    </a>
                  )}
                  {settings.facebook_url && (
                    <a
                      href={settings.facebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-brand-500 hover:text-brand-700 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <Facebook className="w-4 h-4" />
                      <span>Facebook</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              © {new Date().getFullYear()} {settings.store_name}. Toko Online Kebutuhan Harian &amp; Produk UMKM.
            </span>
            {settings.tagline && <span>{settings.tagline}</span>}
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 flex items-center justify-around h-16 px-1 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
        <NavLink to="/" end className={mobileNavClass}>
          <Home className="w-5 h-5" />
          <span>Beranda</span>
        </NavLink>
        <NavLink to="/katalog" className={mobileNavClass}>
          <Search className="w-5 h-5" />
          <span>Katalog</span>
        </NavLink>
        <NavLink to="/keranjang" className={mobileNavClass}>
          <div className="relative">
            <ShoppingCart className="w-5 h-5" />
            {totalItems > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-brand-700 text-white text-[9px] font-bold flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </div>
          <span>Keranjang</span>
        </NavLink>
        <NavLink to="/pesanan" className={mobileNavClass}>
          <Package className="w-5 h-5" />
          <span>Pesanan</span>
        </NavLink>
        <NavLink to={isAuthenticated ? '/akun' : '/masuk'} className={mobileNavClass}>
          <User className="w-5 h-5" />
          <span>{isAuthenticated ? 'Akun' : 'Masuk'}</span>
        </NavLink>
      </nav>
    </div>
  );
}
