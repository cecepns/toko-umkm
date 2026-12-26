import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Package, Zap, Star } from 'lucide-react';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah, isGercepFreshItem } from '@/utils/format';
import { useCart } from '@/context/CartContext';
import { useMembership } from '@/context/MembershipContext';

const getInitials = (name) => {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'TU';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { openMembershipModal } = useMembership();
  const [imgError, setImgError] = useState(false);

  const hasDiscount =
    product.discount_price !== null &&
    Number(product.discount_price) > 0 &&
    Number(product.discount_price) < Number(product.price);

  const displayPrice = hasDiscount ? product.discount_price : product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.price - product.discount_price) / product.price) * 100)
    : 0;

  const rawImage = product.primary_image || product.images?.[0]?.image_url;
  const imageUrl = !imgError && rawImage ? resolveAssetUrl(rawImage) : '';
  const imageCount = product.images?.length || 0;
  const isGercepFresh = isGercepFreshItem(product);

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/80 hover:border-brand-500/60 hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden">
      <Link
        to={`/produk/${product.slug || product.id}`}
        className="relative aspect-square bg-slate-100 overflow-hidden block"
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center gap-1.5 select-none">
            <Package className="w-8 h-8 text-slate-300" strokeWidth={1.6} />
            <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
              {getInitials(product.name)}
            </span>
          </div>
        )}

        {hasDiscount && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-bold">
            -{discountPercent}%
          </span>
        )}

        {imageCount > 1 && imageUrl && (
          <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-900/60 text-white text-[10px] font-medium">
            {imageCount} foto
          </span>
        )}

        {product.stock > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              addToCart(product, 1);
            }}
            aria-label={`Tambah ${product.name} ke keranjang`}
            title="Tambah ke keranjang"
            className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-brand-700 hover:bg-brand-800 active:scale-95 text-white shadow-md ring-2 ring-white/90 flex items-center justify-center transition-all"
          >
            <Plus className="w-5 h-5 stroke-[2.6]" />
          </button>
        )}

        {product.stock <= 0 && (
          <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center">
            <span className="px-3 py-1 rounded-full bg-white text-slate-800 text-xs font-bold">
              Stok Habis
            </span>
          </div>
        )}
      </Link>

      <div className="p-3.5 sm:p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 font-medium">
          <span className="truncate text-brand-700 font-semibold">
            {product.category_name || 'Umum'}
          </span>
          <span className="shrink-0">{product.unit}</span>
        </div>

        <Link
          to={`/produk/${product.slug || product.id}`}
          className="mt-1 text-xs sm:text-sm font-semibold text-slate-800 hover:text-brand-700 line-clamp-2 leading-snug transition-colors"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-2.5 space-y-2">
          <div>
            {hasDiscount ? (
              <div className="space-y-0.5">
                <span className="block text-[11px] sm:text-xs font-semibold text-slate-800 line-through">
                  {formatRupiah(product.price)}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-extrabold leading-none">
                    -{discountPercent}%
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-rose-600">
                    {formatRupiah(displayPrice)}
                  </span>
                </div>
              </div>
            ) : (
              <span className="block text-sm sm:text-base font-extrabold text-slate-900">
                {formatRupiah(product.price)}
              </span>
            )}

            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mt-1">
              <span>Stok {product.stock} • Terjual {product.sold_count || 0}</span>
              {Number(product.review_count) > 0 && (
                <span className="inline-flex items-center gap-0.5 text-slate-600 font-semibold">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  {product.avg_rating} ({product.review_count})
                </span>
              )}
            </div>
          </div>

          {isGercepFresh && (
            <button
              type="button"
              onClick={() =>
                openMembershipModal({
                  id: product.category_id,
                  name: product.category_name || 'Buah & Sayur',
                  slug: product.category_slug || 'buah-sayur',
                  has_membership: 1,
                })
              }
              className="w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-emerald-50/90 hover:bg-emerald-100 border border-emerald-200/80 transition-colors"
              title="Produk Gercep Fresh — Klik untuk info Member Buah & Sayur"
            >
              <Zap className="w-3.5 h-3.5 fill-emerald-500 text-emerald-600 shrink-0" />
              <span className="text-xs font-extrabold italic text-emerald-600 whitespace-nowrap">
                Gercep Fresh
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
