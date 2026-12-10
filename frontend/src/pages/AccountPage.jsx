import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldCheck, LogOut, Save, Loader2, User, BadgeCheck } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, getErrorMessage } from '@/utils/request';
import { formatRupiah, formatDate, MEMBERSHIP_STATUS_META } from '@/utils/format';
import { useAuth } from '@/context/AuthContext';
import BuyerLayout from '@/components/BuyerLayout';

export default function AccountPage() {
  const { user, isAuthenticated, isAdmin, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [memberships, setMemberships] = useState([]);

  useEffect(() => {
    if (!isAuthenticated) return;
    requestGet(API_ENDPOINTS.MEMBERSHIPS.MY)
      .then((res) => setMemberships(res.data || []))
      .catch(() => setMemberships([]));
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <BuyerLayout>
        <div className="max-w-md mx-auto px-4 py-12 text-center space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">Akun Saya</h2>
          <Link
            to="/masuk"
            className="inline-block px-6 py-2.5 rounded-xl bg-brand-700 text-white font-semibold text-sm"
          >
            Masuk / Daftar
          </Link>
        </div>
      </BuyerLayout>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        name,
        phone,
        address,
        password: password.trim() ? password : undefined,
      });
      setPassword('');
      toast.success('Profil berhasil diperbarui');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <BuyerLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">{user?.name}</h2>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
              >
                <ShieldCheck className="w-4 h-4" />
                Panel Admin
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </button>
          </div>
        </div>

        {memberships.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-brand-700" />
              <h3 className="text-base font-extrabold text-slate-900">
                Status Member Buah &amp; Sayur
              </h3>
            </div>
            <div className="space-y-2.5">
              {memberships.map((m) => {
                const meta = MEMBERSHIP_STATUS_META[m.status] || MEMBERSHIP_STATUS_META.pending;
                return (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-900">
                        {m.member_code} • {m.ktp_name}
                      </p>
                      <p className="text-slate-600 font-mono">NIK: {m.nik}</p>
                      <p className="text-slate-500">
                        Iuran: {formatRupiah(m.monthly_fee)}/bulan
                        {m.expires_at ? ` • Aktif s.d. ${formatDate(m.expires_at)}` : ''}
                      </p>
                    </div>
                    <span className={`self-start sm:self-center px-2.5 py-1 rounded-lg font-bold border ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4"
        >
          <h3 className="text-base font-extrabold text-slate-900">Edit Profil</h3>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Lengkap *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">No. HP / WA</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Alamat</label>
            <textarea
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Password Baru (Kosongkan jika tidak diubah)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Simpan Perubahan
          </button>
        </form>
      </div>
    </BuyerLayout>
  );
}
