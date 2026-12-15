import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  Minus,
  Plus,
  ShoppingBag,
  ArrowRight,
  Zap,
  Truck,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah, isGercepFreshItem } from '@/utils/format';
import BuyerLayout from '@/components/BuyerLayout';
import SafeImage from '@/components/SafeImage';
import { EmptyState } from '@/components/LoadingState';

export default function CartPage() {
  const {
    items,
    subtotal,
    gercepFreshSubtotal,
    otherSubtotal,
    updateQuantity,
    removeFromCart,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [meta, setMeta] = useState({
    is_first_order: false,
    has_active_membership: false,
    default_shipping_cost: 15000,
    free_shipping_min: 100000,
    gercep_fresh_min: 30000,
  });

  useEffect(() => {
    if (!isAuthenticated) return;
    requestGet(API_ENDPOINTS.ORDERS.CHECKOUT_META)
      .then((res) => {
        if (res?.data) setMeta((prev) => ({ ...prev, ...res.data }));
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const gercepFreshMin = meta.gercep_fresh_min || 30000;
  const freeShippingMin = meta.free_shipping_min || 100000;
  const defaultShipping = meta.default_shipping_cost || 15000;

  const hasGercepFresh = gercepFreshSubtotal > 0;
  const gercepFreshBlocked = hasGercepFresh && gercepFreshSubtotal < gercepFreshMin;
  const gercepFreshProgress = Math.min(100, Math.round((gercepFreshSubtotal / gercepFreshMin) * 100));

  const otherProgress = Math.min(100, Math.round((otherSubtotal / freeShippingMin) * 100));
  const qualifiesFreeShipping =
    subtotal > 0 &&
    ((meta.has_active_membership && hasGercepFresh && otherSubtotal === 0) ||
      (otherSubtotal >= freeShippingMin && (!hasGercepFresh || meta.has_active_membership)) ||
      (meta.is_first_order && !hasGercepFresh));

  const estimatedShipping = subtotal === 0 ? 0 : qualifiesFreeShipping ? 0 : defaultShipping;
  const total = subtotal + estimatedShipping;

  return (
    <BuyerLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Keranjang Belanja</h2>

        {items.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Keranjang masih kosong"
            description="Pilih produk kebutuhan harian atau produk UMKM di katalog terlebih dahulu."
            action={
              <Link
                to="/katalog"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold"
              >
                Lihat Katalog
                <ArrowRight className="w-4 h-4" />
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              {/* Progress Bar Gercep Fresh (Min Rp 30.000) */}
              {hasGercepFresh && (
                <div
                  className={`rounded-2xl border p-4 space-y-2 ${
                    gercepFreshBlocked
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="inline-flex items-center gap-1.5 font-extrabold italic text-emerald-700">
                      <Zap className="w-4 h-4 fill-emerald-500 text-emerald-600" />
                      Gercep Fresh (Min. {formatRupiah(gercepFreshMin)})
                    </span>
                    {gercepFreshBlocked ? (
                      <Link
                        to="/katalog?category_id=1"
                        className="font-bold text-rose-600 hover:underline text-xs"
                      >
                        Tambah {formatRupiah(gercepFreshMin - gercepFreshSubtotal)} lagi →
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Memenuhi syarat beli
                      </span>
                    )}
                  </div>
                  <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-slate-200/70">
                    <div
                      className={`h-full transition-all duration-300 ${
                        gercepFreshBlocked ? 'bg-amber-500' : 'bg-emerald-600'
                      }`}
                      style={{ width: `${gercepFreshProgress}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {gercepFreshBlocked
                      ? `Minimal belanja produk Gercep Fresh (Buah & Sayur) adalah ${formatRupiah(gercepFreshMin)} agar bisa checkout.`
                      : 'Produk Buah & Sayur memerlukan Member aktif (Rp 20rb/bln) untuk menikmati gratis ongkir.'}
                  </p>
                </div>
              )}

              {/* Progress Bar Non-Gercep Fresh (Gratis Ongkir Min Rp 100.000) */}
              {otherSubtotal > 0 && (
                <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="inline-flex items-center gap-1.5 font-bold text-brand-900">
                      <Truck className="w-4 h-4 text-brand-700" />
                      Gratis Ongkir (Min. {formatRupiah(freeShippingMin)})
                    </span>
                    {otherSubtotal < freeShippingMin ? (
                      <Link
                        to="/katalog"
                        className="font-bold text-brand-700 hover:underline text-xs"
                      >
                        Tambah {formatRupiah(freeShippingMin - otherSubtotal)} lagi →
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Gratis Ongkir Terpenuhi
                      </span>
                    )}
                  </div>
                  <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-brand-100">
                    <div
                      className="h-full bg-brand-600 transition-all duration-300"
                      style={{ width: `${otherProgress}%` }}
                    />
                  </div>
                  {meta.is_first_order && !hasGercepFresh && (
                    <p className="text-[11px] font-semibold text-brand-800">
                      Promo Akun Baru: Pesanan pertama Anda langsung Gratis Ongkir (non-Buah &amp; Sayur)!
                    </p>
                  )}
                </div>
              )}

              {items.map((item) => {
                const isFresh = isGercepFreshItem(item);
                return (
                  <div
                    key={item.product_id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 flex items-center gap-3.5 sm:gap-4"
                  >
                    <Link
                      to={`/produk/${item.slug || item.product_id}`}
                      className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200/60 flex items-center justify-center"
                    >
                      <SafeImage
                        src={item.image ? resolveAssetUrl(item.image) : ''}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        fallbackClassName="w-6 h-6 text-slate-300"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/produk/${item.slug || item.product_id}`}
                        className="text-sm font-bold text-slate-800 hover:text-brand-700 line-clamp-2"
                      >
                        {item.name}
                      </Link>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-xs text-slate-500">{item.unit}</span>
                        {isFresh && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold italic text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                            <Zap className="w-3 h-3 fill-emerald-500" />
                            Gercep Fresh
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-extrabold text-rose-600 mt-1">
                        {formatRupiah(item.price)}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product_id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                          className="p-1.5 text-slate-600 hover:text-brand-700"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                          className="p-1.5 text-slate-600 hover:text-brand-700"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 h-fit space-y-4 shadow-xs">
              <h3 className="text-base font-extrabold text-slate-900">Ringkasan Belanja</h3>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900">{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Estimasi Ongkos Kirim</span>
                  <span className="font-semibold text-slate-900">
                    {estimatedShipping === 0 ? (
                      <span className="text-brand-700 font-bold">Gratis</span>
                    ) : (
                      formatRupiah(estimatedShipping)
                    )}
                  </span>
                </div>
              </div>

              {gercepFreshBlocked && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Belanja Gercep Fresh minimal {formatRupiah(gercepFreshMin)} untuk bisa checkout.
                  </span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                <span className="text-sm font-bold text-slate-900">Estimasi Total</span>
                <span className="text-lg font-extrabold text-brand-800">{formatRupiah(total)}</span>
              </div>

              <button
                type="button"
                disabled={gercepFreshBlocked}
                onClick={() => navigate('/checkout')}
                className="w-full py-3 rounded-xl bg-brand-700 hover:bg-brand-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition-colors"
              >
                Lanjut ke Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </BuyerLayout>
  );
}
