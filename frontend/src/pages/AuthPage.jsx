import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Loader2, LogIn, UserPlus, Eye, EyeOff, KeyRound, ArrowLeft, MailCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestPost, getErrorMessage } from '@/utils/request';
import BuyerLayout from '@/components/BuyerLayout';

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '';
  const navigate = useNavigate();
  const { login, register, isAuthenticated, isAdmin } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? '/admin' : redirect || '/', { replace: true });
    }
  }, [isAuthenticated, isAdmin, redirect, navigate]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Forgot Password states
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotStep, setForgotStep] = useState(1); // 1 = lookup/send OTP, 2 = enter OTP + new password
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotInfo, setForgotInfo] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const loggedUser = await login(email, password);
        toast.success('Berhasil masuk');
        if (loggedUser?.role === 'admin' || loggedUser?.data?.user?.role === 'admin') {
          navigate('/admin', { replace: true });
        } else if (redirect) {
          navigate(redirect, { replace: true });
        } else {
          navigate('/', { replace: true });
        }
      } else {
        await register({ name, email, phone, address, password });
        toast.success('Registrasi berhasil');
        navigate(redirect || '/');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestResetOtp = async (e) => {
    e.preventDefault();
    if (!forgotIdentifier.trim()) {
      toast.error('Masukkan email atau nomor WhatsApp Anda');
      return;
    }
    setSubmitting(true);
    try {
      const res = await requestPost(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, {
        identifier: forgotIdentifier.trim(),
      });
      setForgotInfo(res.data || null);
      if (res.data?.emailSent) {
        toast.success(res.message || 'Kode OTP dikirim ke email Anda');
        setForgotStep(2);
      } else {
        toast.error(res.message || 'Email OTP gagal dikirim. Hubungi Admin toko untuk reset.');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmResetPassword = async (e) => {
    e.preventDefault();
    if (!otpCode.trim()) {
      toast.error('Masukkan kode OTP 6 digit dari email');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password baru minimal 6 karakter');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error('Konfirmasi password tidak cocok');
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestPost(API_ENDPOINTS.AUTH.RESET_PASSWORD, {
        identifier: forgotIdentifier.trim(),
        code: otpCode.trim(),
        new_password: newPassword,
      });
      toast.success(res.message || 'Password berhasil direset');
      setEmail(forgotIdentifier.trim());
      setPassword('');
      setOtpCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setForgotStep(1);
      setForgotInfo(null);
      setMode('login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BuyerLayout>
      <div className="max-w-md mx-auto px-4 py-8 sm:py-12">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col items-center text-center">
            <img src="/logo.png" alt="TOKO UMKM" className="w-16 h-16 object-contain mb-2" />
            <h2 className="text-xl font-extrabold text-slate-900">
              {mode === 'login'
                ? 'Masuk ke TOKO UMKM'
                : mode === 'register'
                ? 'Daftar Akun Pembeli'
                : 'Lupa Password'}
            </h2>
            {mode === 'forgot' && (
              <p className="text-xs text-slate-500 mt-1">
                Cari akun dengan Email atau No. WhatsApp terdaftar untuk reset password.
              </p>
            )}
          </div>

          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                  mode === 'login' ? 'bg-white text-brand-800 shadow-xs' : 'text-slate-500'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                  mode === 'register' ? 'bg-white text-brand-800 shadow-xs' : 'text-slate-500'
                }`}
              >
                Daftar
              </button>
            </div>
          )}

          {mode !== 'forgot' ? (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nama Lengkap *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      No. WhatsApp / HP
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {mode === 'login' ? 'Email atau No. WhatsApp *' : 'Email / Gmail *'}
                </label>
                <input
                  type={mode === 'login' ? 'text' : 'email'}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'login' ? 'nama@gmail.com atau 08...' : 'nama@gmail.com'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-600">Password *</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setForgotIdentifier(email);
                        setForgotStep(1);
                        setForgotInfo(null);
                        setMode('forgot');
                      }}
                      className="text-xs font-bold text-brand-700 hover:text-brand-800"
                    >
                      Lupa Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Alamat</label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : mode === 'login' ? (
                  <LogIn className="w-4 h-4" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                {mode === 'login' ? 'Masuk' : 'Daftar Sekarang'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {forgotStep === 1 ? (
                <form onSubmit={handleRequestResetOtp} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Email atau No. WhatsApp Terdaftar *
                    </label>
                    <input
                      type="text"
                      required
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      placeholder="Contoh: budi@gmail.com atau 0856..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <KeyRound className="w-4 h-4" />
                    )}
                    Kirim Kode Reset via Email
                  </button>

                  {forgotInfo && !forgotInfo.emailSent && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                      <p className="font-bold">Akun ditemukan ({forgotInfo.name})</p>
                      <p>
                        Email OTP tidak terkirim otomatis. Anda dapat menghubungi Admin TOKO UMKM
                        agar password direset langsung dan diberikan login baru.
                      </p>
                    </div>
                  )}
                </form>
              ) : (
                <form onSubmit={handleConfirmResetPassword} className="space-y-3.5">
                  <div className="p-3 rounded-xl bg-brand-50 border border-brand-200 text-xs text-brand-900 flex items-start gap-2">
                    <MailCheck className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Kode OTP dikirim ke email</p>
                      <p>
                        Cek kotak masuk / folder spam{' '}
                        <strong>{forgotInfo?.maskedEmail || 'email Anda'}</strong>.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Kode OTP (6 Digit) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tracking-widest focus:outline-none focus:border-brand-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Password Baru *
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Ulangi Password Baru *
                    </label>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Ulangi password baru"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <KeyRound className="w-4 h-4" />
                    )}
                    Simpan Password Baru
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setForgotStep(1);
                }}
                className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs inline-flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Kembali ke Halaman Masuk
              </button>
            </div>
          )}
        </div>
      </div>
    </BuyerLayout>
  );
}
