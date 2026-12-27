import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import InstallPwaButton from '@/components/InstallPwaButton';

import SplashPage from '@/pages/SplashPage';
import LoginPage from '@/pages/LoginPage';
import MenuPage from '@/pages/MenuPage';
import AdminOrdersFolderPage from '@/pages/AdminOrdersFolderPage';
import ScanOutputPage from '@/pages/ScanOutputPage';
import TrackingPage from '@/pages/TrackingPage';
import ScanInputPage from '@/pages/ScanInputPage';

function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/menu" replace />;
  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 3000,
              style: { borderRadius: '12px', fontSize: '13px', fontWeight: 600 },
            }}
          />
          <InstallPwaButton />
          <Routes>
            <Route path="/" element={<SplashPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/menu"
              element={
                <ProtectedRoute>
                  <MenuPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/data-order"
              element={
                <ProtectedRoute adminOnly>
                  <AdminOrdersFolderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/scan-output"
              element={
                <ProtectedRoute>
                  <ScanOutputPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/cek-status"
              element={
                <ProtectedRoute>
                  <TrackingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/scan-input"
              element={
                <ProtectedRoute>
                  <ScanInputPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
