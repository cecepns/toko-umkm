import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah } from '@/utils/format';
import BuyerLayout from '@/components/BuyerLayout';
import SafeImage from '@/components/SafeImage';
import { EmptyState } from '@/components/LoadingState';

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeFromCart } = useCart();
  const navigate = useNavigate();

  const shippingCost = subtotal >= 300000 || subtotal === 0 ? 0 : 15000;
  const total = subtotal + shippingCost;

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
              {items.map((item) => (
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
                    <p className="text-xs text-slate-500 mt-0.5">{item.unit}</p>
                    <p className="text-sm font-extrabold text-brand-800 mt-1">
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
              ))}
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
                  <span>Ongkos Kirim</span>
                  <span className="font-semibold text-slate-900">
                    {shippingCost === 0 ? (
                      <span className="text-brand-700 font-bold">Gratis</span>
                    ) : (
                      formatRupiah(shippingCost)
                    )}
                  </span>
                </div>
                {subtotal < 300000 && (
                  <p className="text-xs text-brand-700 bg-brand-50 p-2.5 rounded-xl">
                    Tambah {formatRupiah(300000 - subtotal)} lagi untuk gratis ongkir.
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                <span className="text-sm font-bold text-slate-900">Total</span>
                <span className="text-lg font-extrabold text-brand-800">{formatRupiah(total)}</span>
              </div>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full py-3 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm transition-colors"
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
