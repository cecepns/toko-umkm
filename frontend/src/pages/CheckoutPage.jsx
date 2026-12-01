import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CreditCard, QrCode, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost, getErrorMessage } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah } from '@/utils/format';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import BuyerLayout from '@/components/BuyerLayout';
import SafeImage from '@/components/SafeImage';

export default function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [paymentAccounts, setPaymentAccounts] = useState([]);
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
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
    const loadPayments = async () => {
      try {
        const res = await requestGet(API_ENDPOINTS.PAYMENT_ACCOUNTS.LIST, {
          active_only: true,
          limit: 50,
        });
        const list = res.data || [];
        setPaymentAccounts(list);
        if (list.length > 0) setSelectedPaymentId(list[0].id);
      } catch {
        toast.error('Gagal memuat metode pembayaran');
      }
    };
    loadPayments();
  }, []);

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

  const shippingCost = subtotal >= 300000 ? 0 : 15000;
  const totalAmount = subtotal + shippingCost;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!recipientName.trim() || !recipientPhone.trim() || !shippingAddress.trim()) {
      toast.error('Nama penerima, nomor HP, dan alamat wajib diisi');
      return;
    }
    if (!selectedPaymentId) {
      toast.error('Pilih metode pembayaran terlebih dahulu');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        payment_account_id: selectedPaymentId,
        recipient_name: recipientName.trim(),
        recipient_phone: recipientPhone.trim(),
        shipping_address: shippingAddress.trim(),
        notes: notes.trim(),
        items: items.map((it) => ({ product_id: it.product_id, quantity: it.quantity })),
      };
      const res = await requestPost(API_ENDPOINTS.ORDERS.LIST, payload);
      if (res.success) {
        clearCart();
        toast.success('Pesanan berhasil dibuat! Silakan unggah bukti pembayaran.');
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

            {/* Dynamic Payment Accounts */}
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
                  {shippingCost === 0 ? 'Gratis' : formatRupiah(shippingCost)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="font-bold text-slate-900">Total Bayar</span>
                <span className="text-lg font-extrabold text-brand-800">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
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
