import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  User,
  Home,
  LayoutGrid,
  Package,
  Shield,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/katalog?search=${encodeURIComponent(q)}` : '/katalog');
  };

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Desktop & Tablet Header */}
      <header className="sticky top-0 z-40 bg-brand-900 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* Logo & Brand */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <img
                src="/logo.png"
                alt="UD. Maha Tani"
                className="w-10 h-10 object-contain drop-shadow-sm"
              />
              <div className="leading-tight">
                <span className="block text-base font-extrabold tracking-tight text-white">
                  UD. Maha Tani
                </span>
                <span className="hidden sm:block text-[11px] text-brand-200 font-medium">
                  Obat &amp; Pupuk Pertanian
                </span>
              </div>
            </Link>

            {/* Desktop Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex flex-1 max-w-md mx-4"
            >
              <div className="relative w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari pupuk, fungisida, benih..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-white text-slate-800 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>
            </form>

            {/* Right Actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/katalog"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-brand-100 hover:bg-brand-800 hover:text-white transition-colors"
              >
                <LayoutGrid className="w-4 h-4" />
                <span>Katalog</span>
              </Link>

              {isAuthenticated && (
                <Link
                  to="/pesanan"
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-brand-100 hover:bg-brand-800 hover:text-white transition-colors"
                >
                  <Package className="w-4 h-4" />
                  <span>Pesanan</span>
                </Link>
              )}

              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold bg-gold-500 text-slate-950 hover:bg-gold-400 transition-colors"
                >
                  <Shield className="w-4 h-4" />
                  <span>Admin</span>
                </Link>
              )}

              <Link
                to="/keranjang"
                className="relative p-2 rounded-xl text-brand-100 hover:bg-brand-800 hover:text-white transition-colors"
                aria-label="Keranjang"
              >
                <ShoppingCart className="w-5 h-5" />
                {totalItems > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gold-500 text-slate-950 text-[10px] font-extrabold flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </Link>

              {isAuthenticated ? (
                <div className="hidden md:flex items-center gap-1.5">
                  <Link
                    to="/akun"
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-brand-800 hover:bg-brand-700 text-sm font-medium transition-colors"
                  >
                    <User className="w-4 h-4 text-brand-200" />
                    <span className="max-w-[110px] truncate">{user?.name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    title="Keluar"
                    className="p-2 rounded-xl text-brand-200 hover:bg-brand-800 hover:text-white transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/masuk"
                  className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-brand-900 hover:bg-brand-50 text-sm font-bold transition-colors"
                >
                  <User className="w-4 h-4" />
                  <span>Masuk</span>
                </Link>
              )}
            </div>
          </div>

          {/* Mobile Search Bar inside Header */}
          <form onSubmit={handleSearchSubmit} className="pb-3 md:hidden">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari produk pertanian..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white text-slate-800 text-sm placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </form>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="grid grid-cols-5 h-16">
          <Link
            to="/"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              isActive('/') ? 'text-brand-700 font-bold' : 'text-slate-500'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Beranda</span>
          </Link>
          <Link
            to="/katalog"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              isActive('/katalog') ? 'text-brand-700 font-bold' : 'text-slate-500'
            }`}
          >
            <LayoutGrid className="w-5 h-5" />
            <span>Katalog</span>
          </Link>
          <Link
            to="/keranjang"
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              isActive('/keranjang') ? 'text-brand-700 font-bold' : 'text-slate-500'
            }`}
          >
            <div className="relative">
              <ShoppingCart className="w-5 h-5" />
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-brand-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </div>
            <span>Keranjang</span>
          </Link>
          <Link
            to="/pesanan"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              isActive('/pesanan') ? 'text-brand-700 font-bold' : 'text-slate-500'
            }`}
          >
            <Package className="w-5 h-5" />
            <span>Pesanan</span>
          </Link>
          <Link
            to={isAuthenticated ? '/akun' : '/masuk'}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              isActive('/akun') || isActive('/masuk')
                ? 'text-brand-700 font-bold'
                : 'text-slate-500'
            }`}
          >
            <User className="w-5 h-5" />
            <span>{isAuthenticated ? 'Akun' : 'Masuk'}</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
