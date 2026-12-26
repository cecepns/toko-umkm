import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Zap, LogIn, Eye, EyeOff, Loader2, ShieldCheck, Truck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/utils/request';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/menu', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(identifier.trim(), password);
      toast.success(`Selamat datang, ${user.name}`);
      navigate('/menu', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-2xl bg-white border border-brand-100 p-2 flex items-center justify-center shadow-sm mb-3">
            <img
              src="/logo.png"
              alt="Logo GERCEP EXPRES"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">Login GERCEP EXPRES</h1>
          <p className="text-xs text-slate-500 mt-1">
            Masuk menggunakan akun Admin atau akun Kurir yang terdaftar
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ID / Email atau No. HP *
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin@mahatani.id atau 08..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Password *</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            Masuk Aplikasi
          </button>
        </form>

        <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2.5 text-[11px] text-slate-600">
          <div className="p-2.5 rounded-xl bg-brand-50 border border-brand-100 space-y-0.5">
            <p className="font-bold text-brand-900 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-700" />
              Akses Admin
            </p>
            <p>Akses penuh Menu 1, 2, 3, 4 &amp; kelola akun kurir.</p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-100 space-y-0.5">
            <p className="font-bold text-amber-900 flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-amber-700" />
              Akses Kurir
            </p>
            <p>Akses Menu 2 (Output), 3 (Cek Resi), dan 4 (Input).</p>
          </div>
        </div>
      </div>
    </div>
  );
}
