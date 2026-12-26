import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CreditCard,
  QrCode,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  Truck,
  Banknote,
  BadgeCheck,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah } from '@/utils/format';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useMembership } from '@/context/MembershipContext';
import BuyerLayout from '@/components/BuyerLayout';
import SafeImage from '@/components/SafeImage';

export default function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const { items, subtotal, gercepFreshSubtotal, otherSubtotal, clearCart } = useCart();
  const { openMembershipModal, membershipFee } = useMembership();
  const navigate = useNavigate();

  const [paymentAccounts, setPaymentAccounts] = useState([]);
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
  const [shippingMethod, setShippingMethod] = useState('custom_shipping');
  const [checkoutMeta, setCheckoutMeta] = useState({
    is_first_order: false,
    has_active_membership: false,
    default_shipping_cost: 15000,
    free_shipping_min: 100000,
    gercep_fresh_min: 30000,
    cod_admin_fee: 5000,
  });

  const [recipientName, setRecipientName] = useState(user?.name || '');
  const [recipientPhone, setRecipientPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setRecipientName((prev) => prev || user.name || '');
      setRecipientPhone((prev) => prev || user.phone || '');
      setShippingAddress((prev) => prev || user.address || '');
    }
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const loadData = async () => {
      try {
        const [payRes, metaRes] = await Promise.all([
          requestGet(API_ENDPOINTS.PAYMENT_ACCOUNTS.LIST, { active_only: true, limit: 50 }),
          requestGet(API_ENDPOINTS.ORDERS.CHECKOUT_META),
        ]);
        const list = payRes.data || [];
        setPaymentAccounts(list);
        if (list.length > 0) setSelectedPaymentId(list[0].id);

        if (metaRes?.data) {
          setCheckoutMeta((prev) => ({ ...prev, ...metaRes.data }));
          if (metaRes.data.has_active_membership) {
            setShippingMethod('member_free');
          }
        }
      } catch {
        toast.error('Gagal memuat data checkout');
      }
    };
    loadData();
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <BuyerLayout>
        <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">Masuk untuk Checkout</h2>
          <p className="text-sm text-slate-600">
            Silakan masuk atau daftar akun terlebih dahulu untuk menyelesaikan pesanan.
          </p>
          <Link
            to="/masuk?redirect=/checkout"
            className="inline-block px-6 py-2.5 rounded-xl bg-brand-700 text-white font-semibold text-sm"
          >
            Masuk Sekarang
          </Link>
        </div>
      </BuyerLayout>
    );
  }

  if (items.length === 0) {
    return (
      <BuyerLayout>
        <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">Keranjang Kosong</h2>
          <Link
            to="/katalog"
            className="inline-block px-6 py-2.5 rounded-xl bg-brand-700 text-white font-semibold text-sm"
          >
            Belanja Sekarang
          </Link>
        </div>
      </BuyerLayout>
    );
  }

  const hasGercepFresh = gercepFreshSubtotal > 0;
  const gercepFreshBlocked =
    hasGercepFresh && gercepFreshSubtotal < (checkoutMeta.gercep_fresh_min || 30000);

  const isFreeShippingByRule =
    shippingMethod === 'member_free' ||
    (checkoutMeta.has_active_membership && hasGercepFresh && otherSubtotal === 0) ||
    (otherSubtotal >= (checkoutMeta.free_shipping_min || 100000) &&
      (!hasGercepFresh || checkoutMeta.has_active_membership)) ||
    (checkoutMeta.is_first_order && !hasGercepFresh);

  const shippingCost = isFreeShippingByRule ? 0 : checkoutMeta.default_shipping_cost || 15000;
  const codFee = shippingMethod === 'cod' ? checkoutMeta.cod_admin_fee || 5000 : 0;
  const totalAmount = subtotal + shippingCost + codFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (gercepFreshBlocked) {
      toast.error(
        `Minimal belanja Gercep Fresh adalah ${formatRupiah(checkoutMeta.gercep_fresh_min || 30000)}`
      );
      return;
    }
    if (!recipientName.trim() || !recipientPhone.trim() || !shippingAddress.trim()) {
      toast.error('Nama penerima, nomor HP, dan alamat wajib diisi');
      return;
    }
    if (shippingMethod !== 'cod' && !selectedPaymentId) {
      toast.error('Pilih metode pembayaran terlebih dahulu');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        shipping_method: shippingMethod,
        payment_account_id: shippingMethod === 'cod' ? null : selectedPaymentId,
        recipient_name: recipientName.trim(),
        recipient_phone: recipientPhone.trim(),
        shipping_address: shippingAddress.trim(),
        notes: notes.trim(),
        items: items.map((it) => ({ product_id: it.product_id, quantity: it.quantity })),
      };
      const res = await requestPost(API_ENDPOINTS.ORDERS.CREATE, payload);
      if (res.success) {
        clearCart();
        toast.success(
          shippingMethod === 'cod'
            ? 'Pesanan COD berhasil dibuat! Tim kami segera memproses.'
            : 'Pesanan berhasil dibuat! Silakan unggah bukti pembayaran.'
        );
        navigate('/pesanan');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedAccount = paymentAccounts.find((p) => p.id === selectedPaymentId);

  return (
    <BuyerLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
        <Link
          to="/keranjang"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Keranjang
        </Link>

        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Checkout Pesanan</h2>

        {gercepFreshBlocked && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-xs sm:text-sm text-rose-800">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
            <div>
              <p className="font-bold">
                Minimal belanja produk Gercep Fresh (Buah &amp; Sayur) adalah{' '}
                {formatRupiah(checkoutMeta.gercep_fresh_min || 30000)}.
              </p>
              <p className="mt-0.5">
                Saat ini total Gercep Fresh Anda {formatRupiah(gercepFreshSubtotal)}. Silakan tambah{' '}
                {formatRupiah((checkoutMeta.gercep_fresh_min || 30000) - gercepFreshSubtotal)} lagi.
              </p>
            </div>
          </div>
        )}

        {checkoutMeta.is_first_order && !hasGercepFresh && (
          <div className="p-3.5 rounded-2xl bg-brand-50 border border-brand-200 flex items-center gap-2.5 text-xs sm:text-sm text-brand-900 font-semibold">
            <BadgeCheck className="w-5 h-5 text-brand-700 shrink-0" />
            <span>
              Selamat! Sebagai pendaftar akun baru, pesanan pertama Anda (non-Buah &amp; Sayur) mendapatkan Gratis Ongkir!
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Shipping Info */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
              <h3 className="text-base font-extrabold text-slate-900">Alamat Pengiriman</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nama Penerima *
                  </label>
                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    No. WhatsApp / HP *
                  </label>
                  <input
                    type="text"
                    required
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Alamat Lengkap *
                </label>
                <textarea
                  rows={3}
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Dusun, Desa, RT/RW, Kecamatan, Kabupaten"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Kirim sore hari"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>
            </div>

            {/* Shipping Options (3 Opsi Final Client) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3.5">
              <h3 className="text-base font-extrabold text-slate-900">Pilih Metode Pengiriman</h3>

              <div className="space-y-2.5">
                {/* 1. COD Team Kita Sendiri */}
                <button
                  type="button"
                  onClick={() => setShippingMethod('cod')}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-start justify-between gap-3 ${
                    shippingMethod === 'cod'
                      ? 'border-brand-600 bg-brand-50/50'
                      : 'border-slate-200 hover:border-brand-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Banknote className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-sm text-slate-900">
                        1. COD Tim Toko Sendiri
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Bayar di tempat saat paket tiba. Dikenakan biaya admin COD{' '}
                        <strong>+{formatRupiah(checkoutMeta.cod_admin_fee || 5000)}</strong>.
                      </p>
                    </div>
                  </div>
                  {shippingMethod === 'cod' && (
                    <CheckCircle2 className="w-5 h-5 text-brand-700 shrink-0" />
                  )}
                </button>

                {/* 2. Ongkir Diatur Toko */}
                <button
                  type="button"
                  onClick={() => setShippingMethod('custom_shipping')}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-start justify-between gap-3 ${
                    shippingMethod === 'custom_shipping'
                      ? 'border-brand-600 bg-brand-50/50'
                      : 'border-slate-200 hover:border-brand-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Truck className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-sm text-slate-900">
                        2. Pengiriman Reguler
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Gratis ongkir untuk belanja selain Gercep Fresh min.{' '}
                        {formatRupiah(checkoutMeta.free_shipping_min || 100000)} atau pesanan pertama (non-Buah &amp; Sayur).
                      </p>
                    </div>
                  </div>
                  {shippingMethod === 'custom_shipping' && (
                    <CheckCircle2 className="w-5 h-5 text-brand-700 shrink-0" />
                  )}
                </button>

                {/* 3. Gratis Ongkir Khusus Member */}
                <div
                  className={`w-full p-4 rounded-2xl border-2 transition-all ${
                    shippingMethod === 'member_free'
                      ? 'border-brand-600 bg-brand-50/50'
                      : 'border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    disabled={!checkoutMeta.has_active_membership}
                    onClick={() => setShippingMethod('member_free')}
                    className="w-full text-left flex items-start justify-between gap-3 disabled:opacity-60"
                  >
                    <div className="flex items-start gap-3">
                      <Zap className="w-5 h-5 fill-emerald-500 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-sm text-slate-900 flex items-center gap-2 flex-wrap">
                          <span>3. Gratis Ongkir Khusus Member</span>
                          {checkoutMeta.has_active_membership ? (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              Member Aktif
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                              Belum Member
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Gratis ongkir penuh termasuk untuk pesanan Buah &amp; Sayur (Gercep Fresh).
                        </p>
                      </div>
                    </div>
                    {shippingMethod === 'member_free' && (
                      <CheckCircle2 className="w-5 h-5 text-brand-700 shrink-0" />
                    )}
                  </button>

                  {!checkoutMeta.has_active_membership && (
                    <div className="mt-2.5 pl-8">
                      <button
                        type="button"
                        onClick={() => openMembershipModal()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                      >
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Gabung Member {formatRupiah(membershipFee)}/bulan
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Dynamic Payment Accounts (hidden for COD) */}
            {shippingMethod !== 'cod' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
                <h3 className="text-base font-extrabold text-slate-900">Pilih Metode Pembayaran</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {paymentAccounts.map((acc) => {
                    const isSelected = acc.id === selectedPaymentId;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedPaymentId(acc.id)}
                        className={`text-left p-4 rounded-2xl border-2 transition-all ${
                          isSelected
                            ? 'border-brand-600 bg-brand-50/50'
                            : 'border-slate-200 hover:border-brand-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {acc.type === 'qris' ? (
                              <QrCode className="w-5 h-5 text-brand-700" />
                            ) : (
                              <CreditCard className="w-5 h-5 text-brand-700" />
                            )}
                            <span className="font-bold text-sm text-slate-900">{acc.bank_name}</span>
                          </div>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-brand-700" />}
                        </div>
                        {acc.type === 'bank_transfer' ? (
                          <div className="mt-2 text-xs text-slate-600">
                            <p className="font-mono font-semibold text-slate-800">{acc.account_number}</p>
                            <p>a.n. {acc.account_holder}</p>
                          </div>
                        ) : (
                          <p className="mt-2 text-xs text-slate-600">Scan QRIS ({acc.account_holder})</p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedAccount?.type === 'qris' && selectedAccount.qris_image_url && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center text-center">
                    <p className="text-xs font-semibold text-slate-700 mb-2">Preview QRIS</p>
                    <div className="w-44 h-44 rounded-xl bg-white p-2 border border-slate-200 flex items-center justify-center overflow-hidden">
                      <SafeImage
                        src={resolveAssetUrl(selectedAccount.qris_image_url)}
                        alt="QRIS"
                        className="w-full h-full object-contain"
                        fallbackClassName="w-8 h-8 text-slate-300"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 h-fit space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Ringkasan Pesanan</h3>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.product_id} className="flex items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200/60 overflow-hidden shrink-0 flex items-center justify-center">
                      <SafeImage
                        src={item.image ? resolveAssetUrl(item.image) : ''}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        fallbackClassName="w-4 h-4 text-slate-300"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{item.name}</p>
                      <p className="text-slate-500">
                        {item.quantity} x {formatRupiah(item.price)}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-slate-900 shrink-0">
                    {formatRupiah(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Ongkos Kirim</span>
                <span className="font-semibold">
                  {shippingCost === 0 ? (
                    <span className="text-brand-700 font-bold">Gratis</span>
                  ) : (
                    formatRupiah(shippingCost)
                  )}
                </span>
              </div>
              {codFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Biaya Admin COD</span>
                  <span className="font-semibold">{formatRupiah(codFee)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="font-bold text-slate-900">Total Bayar</span>
                <span className="text-lg font-extrabold text-brand-800">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || gercepFreshBlocked}
              className="w-full py-3 rounded-xl bg-brand-700 hover:bg-brand-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Buat Pesanan
            </button>
          </div>
        </form>
      </div>
    </BuyerLayout>
  );
}
