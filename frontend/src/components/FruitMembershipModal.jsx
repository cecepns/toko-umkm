import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BadgeCheck,
  CreditCard,
  Wallet,
  Upload,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Search,
  ArrowRight,
  Copy,
  Sparkles,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah, formatDate, MEMBERSHIP_STATUS_META } from '@/utils/format';
import { useAuth } from '@/context/AuthContext';
import Modal from '@/components/Modal';

export default function FruitMembershipModal({ isOpen, onClose, category }) {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('register');

  // Form state
  const [ktpName, setKtpName] = useState('');
  const [nik, setNik] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('potongan_atm');
  const [atmBankName, setAtmBankName] = useState('');
  const [atmAccountNumber, setAtmAccountNumber] = useState('');
  const [paymentAccounts, setPaymentAccounts] = useState([]);
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  // My existing membership (when logged in)
  const [myMembership, setMyMembership] = useState(null);

  // Check NIK status state
  const [checkNik, setCheckNik] = useState('');
  const [checkingNik, setCheckingNik] = useState(false);
  const [checkResult, setCheckResult] = useState(undefined);

  const monthlyFee = Number(category?.membership_fee) > 0 ? Number(category.membership_fee) : 20000;
  const categoryName = category?.name || 'Buah & Sayur';

  useEffect(() => {
    if (!isOpen) return;

    setSubmittedResult(null);
    setCheckResult(undefined);

    if (user) {
      setKtpName((prev) => prev || user.name || '');
      setPhone((prev) => prev || user.phone || '');
    }

    const loadInitial = async () => {
      try {
        const payRes = await requestGet(API_ENDPOINTS.PAYMENT_ACCOUNTS.LIST, {
          active_only: true,
          limit: 20,
        });
        const list = payRes.data || [];
        setPaymentAccounts(list);
        if (list.length > 0) {
          setSelectedPaymentId((prev) => prev || list[0].id);
        }
      } catch {
        // Ignore
      }

      if (isAuthenticated) {
        try {
          const myRes = await requestGet(API_ENDPOINTS.MEMBERSHIPS.MY);
          const list = myRes.data || [];
          setMyMembership(list[0] || null);
        } catch {
          setMyMembership(null);
        }
      } else {
        setMyMembership(null);
      }
    };

    loadInitial();
  }, [isOpen, isAuthenticated, user]);

  const handleNikChange = (value, setter) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 16);
    setter(digitsOnly);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (ktpName.trim().length < 3) {
      toast.error('Nama lengkap sesuai KTP wajib diisi');
      return;
    }
    if (!/^\d{16}$/.test(nik)) {
      toast.error('Nomor Induk KTP (NIK) wajib tepat 16 digit angka');
      return;
    }
    if (phone.replace(/\D/g, '').length < 8) {
      toast.error('Nomor WhatsApp / HP aktif wajib diisi');
      return;
    }
    if (paymentMethod === 'potongan_atm') {
      if (!atmBankName.trim() || !atmAccountNumber.trim()) {
        toast.error('Nama bank dan nomor rekening/ATM wajib diisi');
        return;
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      if (category?.id) formData.append('category_id', String(category.id));
      formData.append('ktp_name', ktpName.trim());
      formData.append('nik', nik);
      formData.append('phone', phone.trim());
      formData.append('payment_method', paymentMethod);

      if (paymentMethod === 'potongan_atm') {
        formData.append('atm_bank_name', atmBankName.trim());
        formData.append('atm_account_number', atmAccountNumber.trim());
      } else {
        if (selectedPaymentId) {
          formData.append('payment_account_id', String(selectedPaymentId));
        }
        if (proofFile) {
          formData.append('payment_proof', proofFile);
        }
      }

      if (notes.trim()) formData.append('notes', notes.trim());

      const res = await requestPost(API_ENDPOINTS.MEMBERSHIPS.CREATE, formData);
      if (res.success) {
        setSubmittedResult(res.data);
        toast.success('Pendaftaran member berhasil dikirim!');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckNik = async (e) => {
    e.preventDefault();
    if (!/^\d{16}$/.test(checkNik)) {
      toast.error('Masukkan 16 digit NIK KTP untuk mengecek status');
      return;
    }
    setCheckingNik(true);
    try {
      const res = await requestGet(API_ENDPOINTS.MEMBERSHIPS.CHECK, { nik: checkNik });
      setCheckResult(res.data || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCheckingNik(false);
    }
  };

  const selectedStoreAccount = paymentAccounts.find((p) => p.id === selectedPaymentId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Member ${categoryName} • ${formatRupiah(monthlyFee)}/bulan`}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {/* Highlight Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-brand-900 via-brand-700 to-brand-600 text-white p-4 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-gold-400">
                <Sparkles className="w-3.5 h-3.5" />
                Program Langganan Hemat
              </span>
              <h4 className="text-base sm:text-lg font-extrabold leading-snug mt-0.5">
                Gabung Member {categoryName}
              </h4>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/15 text-right shrink-0">
              <span className="block text-[10px] text-white/80">Iuran Bulanan</span>
              <span className="text-sm font-extrabold text-gold-400">
                {formatRupiah(monthlyFee)}/bln
              </span>
            </div>
          </div>
          <p className="text-xs text-white/90 leading-relaxed">
            Nikmati harga spesial member untuk belanja buah &amp; sayur segar setiap hari, prioritas stok,
            serta pengiriman cepat dari TOKO UMKM Indramayu.
          </p>
        </div>

        {/* Logged-in user existing status */}
        {myMembership && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <p className="font-bold text-slate-900">
                Status Keanggotaan Akun Anda: {myMembership.member_code}
              </p>
              <p className="text-slate-600">
                Atas nama {myMembership.ktp_name} (NIK: {myMembership.nik})
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg font-bold border shrink-0 ${
                (MEMBERSHIP_STATUS_META[myMembership.status] || MEMBERSHIP_STATUS_META.pending).color
              }`}
            >
              {(MEMBERSHIP_STATUS_META[myMembership.status] || MEMBERSHIP_STATUS_META.pending).label}
            </span>
          </div>
        )}

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => setActiveTab('register')}
            className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
              activeTab === 'register' ? 'bg-white text-brand-800 shadow-xs' : 'text-slate-500'
            }`}
          >
            Daftar Member
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('check')}
            className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
              activeTab === 'check' ? 'bg-white text-brand-800 shadow-xs' : 'text-slate-500'
            }`}
          >
            Cek Status NIK
          </button>
        </div>

        {activeTab === 'register' ? (
          submittedResult ? (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h5 className="text-base font-extrabold text-slate-900">
                  Pendaftaran Member Berhasil!
                </h5>
                <p className="text-xs text-slate-600">
                  Kode Member: <strong className="text-slate-900">{submittedResult.member_code}</strong>
                </p>
                <p className="text-xs text-slate-600">
                  Atas nama <strong>{submittedResult.ktp_name}</strong> • NIK:{' '}
                  <span className="font-mono">{submittedResult.nik}</span>
                </p>
                <p className="text-xs text-emerald-800 pt-1">
                  Admin akan memverifikasi data KTP &amp; metode potongan Anda dalam 1x24 jam.
                </p>
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                {category?.id && (
                  <Link
                    to={`/katalog?category_id=${category.id}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
                  >
                    Belanja {categoryName}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  Tutup
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Identitas KTP */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <ShieldCheck className="w-4 h-4 text-brand-700" />
                  <span>Verifikasi Identitas Sesuai KTP</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nama Lengkap Sesuai KTP *
                  </label>
                  <input
                    type="text"
                    required
                    value={ktpName}
                    onChange={(e) => setKtpName(e.target.value)}
                    placeholder="Contoh: SITI AMINAH"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-brand-600"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-600">
                      Nomor Induk KTP (NIK 16 Digit) *
                    </label>
                    <span
                      className={`text-[11px] font-bold ${
                        nik.length === 16 ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      {nik.length}/16 digit
                    </span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={16}
                    value={nik}
                    onChange={(e) => handleNikChange(e.target.value, setNik)}
                    placeholder="3212xxxxxxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tracking-wider focus:outline-none focus:border-brand-600"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    NIK bersifat unik: 1 NIK hanya dapat digunakan untuk 1 keanggotaan aktif.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    No. WhatsApp / HP Aktif *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-brand-600"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-800">
                  Pilih Metode Potongan ({formatRupiah(monthlyFee)} / bulan) *
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('potongan_atm')}
                    className={`text-left p-3.5 rounded-xl border-2 transition-all ${
                      paymentMethod === 'potongan_atm'
                        ? 'border-brand-600 bg-brand-50/60'
                        : 'border-slate-200 hover:border-brand-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-brand-700" />
                        <span className="text-xs font-bold text-slate-900">
                          Potongan Langsung ATM
                        </span>
                      </div>
                      {paymentMethod === 'potongan_atm' && (
                        <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Potongan otomatis bulanan dari rekening / kartu ATM Anda.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('potongan_manual')}
                    className={`text-left p-3.5 rounded-xl border-2 transition-all ${
                      paymentMethod === 'potongan_manual'
                        ? 'border-brand-600 bg-brand-50/60'
                        : 'border-slate-200 hover:border-brand-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-brand-700" />
                        <span className="text-xs font-bold text-slate-900">
                          Potongan Manual / Transfer
                        </span>
                      </div>
                      {paymentMethod === 'potongan_manual' && (
                        <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Transfer manual setiap bulan ke rekening atau QRIS toko.
                    </p>
                  </button>
                </div>

                {paymentMethod === 'potongan_atm' ? (
                  <div className="p-3.5 rounded-xl bg-brand-50/50 border border-brand-200 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Nama Bank ATM *
                        </label>
                        <input
                          type="text"
                          required
                          value={atmBankName}
                          onChange={(e) => setAtmBankName(e.target.value)}
                          placeholder="Contoh: BRI / BCA / Mandiri"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-brand-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          No. Rekening / Kartu ATM *
                        </label>
                        <input
                          type="text"
                          required
                          value={atmAccountNumber}
                          onChange={(e) => setAtmAccountNumber(e.target.value)}
                          placeholder="Masukkan nomor rekening"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-mono focus:outline-none focus:border-brand-600"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-brand-900">
                      Dengan memilih opsi ini, Anda menyetujui iuran member sebesar{' '}
                      <strong>{formatRupiah(monthlyFee)}/bulan</strong> diproses melalui rekening/ATM
                      tersebut.
                    </p>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    {paymentAccounts.length > 0 && (
                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-700">
                          Rekening Tujuan Transfer ({formatRupiah(monthlyFee)}):
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {paymentAccounts.map((acc) => {
                            const selected = acc.id === selectedPaymentId;
                            return (
                              <button
                                key={acc.id}
                                type="button"
                                onClick={() => setSelectedPaymentId(acc.id)}
                                className={`text-left p-2.5 rounded-xl border text-xs transition-colors ${
                                  selected
                                    ? 'border-brand-600 bg-white ring-1 ring-brand-600/20'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                              >
                                <p className="font-bold text-slate-900">{acc.bank_name}</p>
                                {acc.type === 'bank_transfer' ? (
                                  <p className="font-mono text-slate-600 mt-0.5">
                                    {acc.account_number}
                                  </p>
                                ) : (
                                  <p className="text-slate-500 mt-0.5">QRIS Toko</p>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {selectedStoreAccount?.type === 'bank_transfer' && (
                          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200 text-xs">
                            <div>
                              <span className="font-mono font-bold text-slate-900">
                                {selectedStoreAccount.account_number}
                              </span>
                              <span className="block text-slate-500">
                                a.n. {selectedStoreAccount.account_holder}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(
                                  selectedStoreAccount.account_number || ''
                                );
                                toast.success('Nomor rekening disalin');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-50 text-brand-700 font-semibold"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Salin
                            </button>
                          </div>
                        )}

                        {selectedStoreAccount?.type === 'qris' &&
                          selectedStoreAccount.qris_image_url && (
                            <div className="flex justify-center p-2 bg-white rounded-xl border border-slate-200">
                              <img
                                src={resolveAssetUrl(selectedStoreAccount.qris_image_url)}
                                alt="QRIS Member"
                                className="w-36 h-36 object-contain"
                              />
                            </div>
                          )}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Unggah Bukti Transfer (Opsional, bisa menyusul)
                      </label>
                      <div className="flex items-center gap-3">
                        {proofPreview && (
                          <img
                            src={proofPreview}
                            alt="Preview Bukti"
                            className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                          />
                        )}
                        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                          <Upload className="w-4 h-4 text-brand-700" />
                          {proofPreview ? 'Ganti Bukti Transfer' : 'Pilih Bukti Transfer'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setProofFile(file);
                                setProofPreview(URL.createObjectURL(file));
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Mohon aktifkan mulai minggu ini"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
                {category?.id ? (
                  <Link
                    to={`/katalog?category_id=${category.id}`}
                    onClick={onClose}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                  >
                    Lihat Produk {categoryName}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white text-sm font-bold transition-colors"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <BadgeCheck className="w-4 h-4" />
                  )}
                  Gabung Member ({formatRupiah(monthlyFee)}/bln)
                </button>
              </div>
            </form>
          )
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleCheckNik} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Masukkan 16 Digit NIK KTP
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={16}
                    value={checkNik}
                    onChange={(e) => handleNikChange(e.target.value, setCheckNik)}
                    placeholder="3212xxxxxxxxxxxx"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-brand-600"
                  />
                  <button
                    type="submit"
                    disabled={checkingNik}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs sm:text-sm font-bold disabled:opacity-60"
                  >
                    {checkingNik ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                    Cek
                  </button>
                </div>
              </div>
            </form>

            {checkResult === null && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-600">
                NIK tersebut belum terdaftar sebagai member {categoryName}. Silakan daftar di tab{' '}
                <strong>Daftar Member</strong>.
              </div>
            )}

            {checkResult && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{checkResult.member_code}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-md font-bold border ${
                      (MEMBERSHIP_STATUS_META[checkResult.status] || MEMBERSHIP_STATUS_META.pending)
                        .color
                    }`}
                  >
                    {
                      (MEMBERSHIP_STATUS_META[checkResult.status] || MEMBERSHIP_STATUS_META.pending)
                        .label
                    }
                  </span>
                </div>
                <p className="text-slate-600">
                  Nama KTP: <strong className="text-slate-800">{checkResult.masked_name}</strong>
                </p>
                <p className="text-slate-600">
                  Iuran:{' '}
                  <strong className="text-slate-800">
                    {formatRupiah(checkResult.monthly_fee)}/bulan
                  </strong>
                </p>
                {checkResult.expires_at && (
                  <p className="text-slate-600">
                    Berlaku s.d.:{' '}
                    <strong className="text-slate-800">{formatDate(checkResult.expires_at)}</strong>
                  </p>
                )}
              </div>
            )}

            {category?.id && (
              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <Link
                  to={`/katalog?category_id=${category.id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                >
                  Lihat Produk {categoryName}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
