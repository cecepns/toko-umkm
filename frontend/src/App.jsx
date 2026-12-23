import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { MembershipProvider } from '@/context/MembershipContext';
import InstallPwaButton from '@/components/InstallPwaButton';
import ScrollToTop from '@/components/ScrollToTop';

import HomePage from '@/pages/HomePage';
import CatalogPage from '@/pages/CatalogPage';
import ProductDetailPage from '@/pages/ProductDetailPage';
import CartPage from '@/pages/CartPage';
import CheckoutPage from '@/pages/CheckoutPage';
import OrdersPage from '@/pages/OrdersPage';
import ReturnsPage from '@/pages/ReturnsPage';
import AuthPage from '@/pages/AuthPage';
import AccountPage from '@/pages/AccountPage';

import AdminDashboardPage from '@/pages/admin/AdminDashboardPage';
import AdminProductsPage from '@/pages/admin/AdminProductsPage';
import AdminCategoriesPage from '@/pages/admin/AdminCategoriesPage';
import AdminSubCategoriesPage from '@/pages/admin/AdminSubCategoriesPage';
import AdminPaymentsPage from '@/pages/admin/AdminPaymentsPage';
import AdminOrdersPage from '@/pages/admin/AdminOrdersPage';
import AdminBannersPage from '@/pages/admin/AdminBannersPage';
import AdminSettingsPage from '@/pages/admin/AdminSettingsPage';
import AdminMembershipsPage from '@/pages/admin/AdminMembershipsPage';
import AdminCustomersPage from '@/pages/admin/AdminCustomersPage';
import AdminReturnsPage from '@/pages/admin/AdminReturnsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <MembershipProvider>
            <Toaster
            position="top-center"
            toastOptions={{
              duration: 3000,
              style: {
                borderRadius: '12px',
                fontSize: '13px',
                fontWeight: 600,
              },
            }}
          />
          <ScrollToTop />
          <InstallPwaButton />
          <Routes>
            {/* Buyer Storefront Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/katalog" element={<CatalogPage />} />
            <Route path="/produk/:id" element={<ProductDetailPage />} />
            <Route path="/keranjang" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/pesanan" element={<OrdersPage />} />
            <Route path="/retur" element={<ReturnsPage />} />
            <Route path="/masuk" element={<AuthPage />} />
            <Route path="/akun" element={<AccountPage />} />

            {/* Admin Routes */}
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/produk" element={<AdminProductsPage />} />
            <Route path="/admin/kategori" element={<AdminCategoriesPage />} />
            <Route path="/admin/sub-kategori" element={<AdminSubCategoriesPage />} />
            <Route path="/admin/pembayaran" element={<AdminPaymentsPage />} />
            <Route path="/admin/pesanan" element={<AdminOrdersPage />} />
            <Route path="/admin/retur" element={<AdminReturnsPage />} />
            <Route path="/admin/member" element={<AdminMembershipsPage />} />
            <Route path="/admin/pelanggan" element={<AdminCustomersPage />} />
            <Route path="/admin/banner" element={<AdminBannersPage />} />
            <Route path="/admin/pengaturan" element={<AdminSettingsPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </MembershipProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
