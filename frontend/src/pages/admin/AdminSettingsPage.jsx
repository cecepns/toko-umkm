import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Save, Loader2, Store, MapPin, Share2, Truck, Megaphone } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPut, getErrorMessage } from '@/utils/request';
import AdminLayout from '@/components/AdminLayout';
import { LoadingSpinner } from '@/components/LoadingState';

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [storeName, setStoreName] = useState('TOKO UMKM');
  const [tagline, setTagline] = useState('');
  const [heroBadge, setHeroBadge] = useState('TOKO UMKM • Sliyeg, Indramayu');
  const [heroTitle, setHeroTitle] = useState('Belanja Kebutuhan Harian & Produk UMKM Terlengkap');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultShippingCost, setDefaultShippingCost] = useState('15000');
  const [freeShippingMin, setFreeShippingMin] = useState('100000');
  const [gercepFreshMin, setGercepFreshMin] = useState('30000');
  const [codAdminFee, setCodAdminFee] = useState('5000');
  const [membershipFee, setMembershipFee] = useState('20000');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [tiktokUrl, setTiktokUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await requestGet(API_ENDPOINTS.SETTINGS.GET);
        const s = res.data;
        if (s) {
          setStoreName(s.store_name || 'TOKO UMKM');
          setTagline(s.tagline || '');
          setHeroBadge(s.hero_badge ?? 'TOKO UMKM • Sliyeg, Indramayu');
          setHeroTitle(s.hero_title || 'Belanja Kebutuhan Harian & Produk UMKM Terlengkap');
          setHeroSubtitle(s.hero_subtitle || '');
          setAddress(s.address || '');
          setPhone(s.phone || '');
          setDefaultShippingCost(String(s.default_shipping_cost ?? 15000));
          setFreeShippingMin(String(s.free_shipping_min ?? 100000));
          setGercepFreshMin(String(s.gercep_fresh_min ?? 30000));
          setCodAdminFee(String(s.cod_admin_fee ?? 5000));
          setMembershipFee(String(s.membership_fee ?? 20000));
          setInstagramUrl(s.instagram_url || '');
          setTiktokUrl(s.tiktok_url || '');
          setFacebookUrl(s.facebook_url || '');
        }
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!storeName.trim()) {
      toast.error('Nama toko wajib diisi');
      return;
    }

    setSaving(true);
    try {
      await requestPut(API_ENDPOINTS.SETTINGS.UPDATE, {
        store_name: storeName.trim(),
        tagline: tagline.trim(),
        hero_badge: heroBadge.trim(),
        hero_title: heroTitle.trim(),
        hero_subtitle: heroSubtitle.trim(),
        address: address.trim(),
        phone: phone.trim(),
        default_shipping_cost: Number(defaultShippingCost || 15000),
        free_shipping_min: Number(freeShippingMin || 100000),
        gercep_fresh_min: Number(gercepFreshMin || 30000),
        cod_admin_fee: Number(codAdminFee || 5000),
        membership_fee: Number(membershipFee || 20000),
        instagram_url: instagramUrl.trim(),
        tiktok_url: tiktokUrl.trim(),
        facebook_url: facebookUrl.trim(),
      });
      toast.success('Pengaturan toko berhasil disimpan');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Pengaturan Toko">
      {loading ? (
        <LoadingSpinner text="Memuat pengaturan toko..." />
      ) : (
        <form onSubmit={handleSubmit} className="max-w-3xl space-y-5">
          {/* Info Toko & Alamat */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Store className="w-5 h-5 text-brand-700" />
              <h2 className="text-base font-bold text-slate-900">Informasi Toko</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Toko *
                </label>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  No. WhatsApp / Telepon
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="081229001234"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tagline (Tampil di Header)
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Belanja Kebutuhan Harian & Produk UMKM Terlengkap"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1">
                <MapPin className="w-3.5 h-3.5 text-brand-700" />
                Alamat Toko (Tampil di Header &amp; Footer)
              </label>
              <textarea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Gang Nyilapda Kriya, RT.30/RW.07, Desa Tugu Lor, Kec. Sliyeg, Kab. Indramayu, Jawa Barat 45281, Indonesia"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>

          {/* Teks Banner Hero / Pengumuman Beranda */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Megaphone className="w-5 h-5 text-brand-700" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Teks Banner Toko / Pengumuman (Halaman Beranda)
                </h2>
                <p className="text-xs text-slate-500">
                  Ubah teks pada kotak hijau di halaman utama toko untuk pengumuman promo, libur kirim, atau info penting.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Label Kecil Atas (Badge)
              </label>
              <input
                type="text"
                value={heroBadge}
                onChange={(e) => setHeroBadge(e.target.value)}
                placeholder="TOKO UMKM • Sliyeg, Indramayu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Judul Utama / Pengumuman *
              </label>
              <input
                type="text"
                required
                value={heroTitle}
                onChange={(e) => setHeroTitle(e.target.value)}
                placeholder="Belanja Kebutuhan Harian & Produk UMKM Terlengkap"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Isi Pengumuman / Keterangan Tambahan (Opsional)
              </label>
              <textarea
                rows={2}
                value={heroSubtitle}
                onChange={(e) => setHeroSubtitle(e.target.value)}
                placeholder="Contoh: Pengumuman — Pemesanan sebelum jam 15.00 dikirim di hari yang sama. Kosongkan jika ingin tampilan ringkas."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>

          {/* Ongkir & Aturan Belanja */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Truck className="w-5 h-5 text-brand-700" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Pengaturan Ongkir &amp; Minimal Belanja</h2>
                <p className="text-xs text-slate-500">
                  Atur tarif ongkir reguler, syarat gratis ongkir, min. Gercep Fresh, dan admin COD.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Ongkir Reguler Default (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={defaultShippingCost}
                  onChange={(e) => setDefaultShippingCost(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Min. Gratis Ongkir Non-Gercep Fresh (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={freeShippingMin}
                  onChange={(e) => setFreeShippingMin(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Min. Belanja Gercep Fresh (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={gercepFreshMin}
                  onChange={(e) => setGercepFreshMin(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Biaya Admin COD (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={codAdminFee}
                  onChange={(e) => setCodAdminFee(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Harga Langganan Member Buah &amp; Sayur / Bulan (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={membershipFee}
                  onChange={(e) => setMembershipFee(e.target.value)}
                  placeholder="20000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Harga langganan ini otomatis diperbarui di seluruh halaman toko &amp; pendaftaran member.
                </p>
              </div>
            </div>
          </div>

          {/* Media Sosial (Opsional) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Share2 className="w-5 h-5 text-brand-700" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Media Sosial (Opsional)</h2>
                <p className="text-xs text-slate-500">
                  Kosongkan jika tidak ingin ditampilkan di footer.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Link Instagram
              </label>
              <input
                type="url"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://instagram.com/tokoumkm"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Link TikTok
              </label>
              <input
                type="url"
                value={tiktokUrl}
                onChange={(e) => setTiktokUrl(e.target.value)}
                placeholder="https://tiktok.com/@tokoumkm"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Link Facebook
              </label>
              <input
                type="url"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                placeholder="https://facebook.com/tokoumkm"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60 transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Simpan Pengaturan
            </button>
          </div>
        </form>
      )}
    </AdminLayout>
  );
}
