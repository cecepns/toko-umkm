import { useState } from 'react';
import { Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  GitBranch,
  CreditCard,
  ShoppingBag,
  Menu,
  X,
  LogOut,
  Store,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Settings,
  Users,
  UserCheck,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { LoadingSpinner } from './LoadingState';

const MENU_GROUPS = [
  {
    group: 'Utama',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    ],
  },
  {
    group: 'Manajemen Katalog',
    items: [
      { to: '/admin/produk', label: 'Produk', icon: Package },
      { to: '/admin/kategori', label: 'Kategori', icon: FolderTree },
      { to: '/admin/sub-kategori', label: 'Sub Kategori', icon: GitBranch },
      { to: '/admin/banner', label: 'Banner', icon: ImageIcon },
    ],
  },
  {
    group: 'Transaksi & Pembayaran',
    items: [
      { to: '/admin/pesanan', label: 'Pesanan & Lacak', icon: ShoppingBag },
      { to: '/admin/retur', label: 'Retur & Dana', icon: RotateCcw },
      { to: '/admin/member', label: 'Member Buah & Sayur', icon: Users },
      { to: '/admin/pelanggan', label: 'Database Pelanggan', icon: UserCheck },
      { to: '/admin/pembayaran', label: 'Rekening & QRIS', icon: CreditCard },
    ],
  },
  {
    group: 'Pengaturan',
    items: [
      { to: '/admin/pengaturan', label: 'Pengaturan Toko', icon: Settings },
    ],
  },
];

export default function AdminLayout({ title = 'Dashboard', children }) {
  const { user, isAuthenticated, isAdmin, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <LoadingSpinner text="Memeriksa sesi admin..." />
      </div>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/masuk?redirect=/admin" replace />;
  }

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'bg-brand-600 text-white shadow-sm font-semibold'
        : 'text-brand-100/80 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Dark Green Admin Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-brand-950 text-white flex flex-col transition-all duration-300 ease-in-out shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-20' : 'w-64'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="TOKO UMKM"
              className="w-9 h-9 object-contain shrink-0 bg-white rounded-full p-0.5"
            />
            {!collapsed && (
              <div className="min-w-0">
                <span className="block text-sm font-bold text-white truncate">
                  TOKO UMKM
                </span>
                <span className="block text-[10px] font-medium text-brand-300 uppercase tracking-wider">
                  Admin Panel
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-brand-200 hover:bg-white/10"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 rounded-lg text-brand-300 hover:text-white hover:bg-white/10"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          {MENU_GROUPS.map((section) => (
            <div key={section.group} className="space-y-1">
              {!collapsed && (
                <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-brand-400 mb-1.5">
                  {section.group}
                </p>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={navClass}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1 shrink-0">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-brand-200 hover:bg-white/10 hover:text-white transition-colors"
            title={collapsed ? 'Lihat Toko' : undefined}
          >
            <Store className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Lihat Toko</span>}
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/masuk');
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 transition-colors"
            title={collapsed ? 'Keluar' : undefined}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-bold text-slate-800">{user?.name}</p>
              <p className="text-[11px] text-slate-500">{user?.email}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-brand-700 text-white font-bold text-sm flex items-center justify-center">
              {user?.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
