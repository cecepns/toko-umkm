import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShoppingCart,
  Minus,
  Plus,
  CheckCircle2,
  Package,
  Zap,
  Star,
  Video,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import { formatRupiah, formatDate, isGercepFreshItem } from '@/utils/format';
import { useCart } from '@/context/CartContext';
import { useMembership } from '@/context/MembershipContext';
import BuyerLayout from '@/components/BuyerLayout';
import { LoadingSpinner, EmptyState } from '@/components/LoadingState';

const getInitials = (name) => {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'TU';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { openMembershipModal } = useMembership();

  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [showVideo, setShowVideo] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [brokenThumbs, setBrokenThumbs] = useState({});
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [reviewSummary, setReviewSummary] = useState({ average_rating: 0, total: 0 });

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setImgError(false);
      setShowVideo(false);
      setBrokenThumbs({});
      try {
        const res = await requestGet(API_ENDPOINTS.PRODUCTS.DETAIL(id));
        if (!active) return;
        const data = res.data;
        setProduct(data);
        const firstImg = data?.primary_image || data?.images?.[0]?.image_url || '';
        setActiveImage(firstImg);

        if (data?.id) {
          requestGet(API_ENDPOINTS.PRODUCTS.REVIEWS(data.id), { limit: 20 })
            .then((revRes) => {
              if (!active) return;
              setReviews(revRes.data || []);
              setReviewSummary(revRes.summary || { average_rating: 0, total: 0 });
            })
            .catch(() => {});
        }
      } catch {
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <BuyerLayout>
        <div className="max-w-6xl mx-auto px-4 py-12">
          <LoadingSpinner text="Memuat detail produk..." />
        </div>
      </BuyerLayout>
    );
  }

  if (!product) {
    return (
      <BuyerLayout>
        <div className="max-w-4xl mx-auto px-4 py-12">
          <EmptyState
            title="Produk tidak ditemukan"
            description="Produk mungkin sudah dihapus atau tautan tidak valid."
            action={
              <Link
                to="/katalog"
                className="px-4 py-2 rounded-xl bg-brand-700 text-white text-sm font-semibold"
              >
                Kembali ke Katalog
              </Link>
            }
          />
        </div>
      </BuyerLayout>
    );
  }

  const hasDiscount =
    product.discount_price !== null &&
    Number(product.discount_price) > 0 &&
    Number(product.discount_price) < Number(product.price);
  const effectivePrice = hasDiscount ? product.discount_price : product.price;
  const images = product.images || [];
  const showImage = activeImage && !imgError;
  const isGercepFresh =
    Boolean(product?.category_has_membership) ||
    product?.category_slug === 'buah-sayur' ||
    /buah.*sayur/i.test(product?.category_name || '');

  const handleBuyNow = () => {
    addToCart(product, qty);
    navigate('/keranjang');
  };

  return (
    <BuyerLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-8 shadow-xs grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10">
          {/* Multi-Image + Video Gallery */}
          <div className="space-y-3">
            <div className="aspect-square rounded-2xl bg-slate-100 overflow-hidden flex items-center justify-center">
              {showVideo && product.video_url ? (
                <video
                  src={resolveAssetUrl(product.video_url)}
                  controls
                  autoPlay
                  className="w-full h-full object-contain bg-black"
                />
              ) : showImage ? (
                <img
                  src={resolveAssetUrl(activeImage)}
                  alt={product.name}
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 select-none">
                  <Package className="w-14 h-14 text-slate-300" strokeWidth={1.5} />
                  <span className="text-sm font-bold tracking-widest text-slate-400 uppercase">
                    {getInitials(product.name)}
                  </span>
                </div>
              )}
            </div>

            {(images.length > 1 || product.video_url) && (
              <div className="grid grid-cols-5 gap-2.5">
                {images.map((img) => {
                  const selected = !showVideo && activeImage === img.image_url;
                  const isBroken = brokenThumbs[img.id];
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => {
                        setShowVideo(false);
                        setActiveImage(img.image_url);
                        setImgError(Boolean(isBroken));
                      }}
                      className={`aspect-square rounded-xl overflow-hidden border-2 bg-slate-100 flex items-center justify-center transition-all ${
                        selected
                          ? 'border-brand-700 ring-2 ring-brand-500/20'
                          : 'border-slate-200 hover:border-brand-300'
                      }`}
                    >
                      {isBroken ? (
                        <Package className="w-5 h-5 text-slate-300" strokeWidth={1.6} />
                      ) : (
                        <img
                          src={resolveAssetUrl(img.image_url)}
                          alt={product.name}
                          onError={() =>
                            setBrokenThumbs((prev) => ({ ...prev, [img.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      )}
                    </button>
                  );
                })}
                {product.video_url && (
                  <button
                    type="button"
                    onClick={() => setShowVideo(true)}
                    className={`aspect-square rounded-xl overflow-hidden border-2 bg-slate-900 text-white flex flex-col items-center justify-center gap-1 transition-all ${
                      showVideo
                        ? 'border-brand-600 ring-2 ring-brand-500/30'
                        : 'border-slate-200 hover:border-brand-300'
                    }`}
                  >
                    <Video className="w-5 h-5 text-gold-400" />
                    <span className="text-[10px] font-bold">Video</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="flex flex-col space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700">
                {product.category_name}
              </span>
              {product.sub_category_name && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                  {product.sub_category_name}
                </span>
              )}
              {product.sku && <span className="text-slate-400">SKU: {product.sku}</span>}
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
              {product.name}
            </h1>

            {hasDiscount ? (
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm sm:text-base">
                  <span className="text-xs font-semibold text-slate-500">Harga Normal:</span>
                  <span className="font-bold text-slate-900 line-through">
                    {formatRupiah(product.price)}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-xs font-extrabold">
                    -{Math.round(((product.price - product.discount_price) / product.price) * 100)}%
                  </span>
                  <span className="text-2xl sm:text-3xl font-extrabold text-rose-600">
                    {formatRupiah(effectivePrice)}
                  </span>
                </div>
              </div>
            ) : (
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {formatRupiah(product.price)}
              </span>
            )}

            {isGercepFresh && (
              <button
                type="button"
                onClick={() =>
                  openMembershipModal({
                    id: product.category_id,
                    name: product.category_name || 'Buah & Sayur',
                    slug: product.category_slug || 'buah-sayur',
                    has_membership: 1,
                    membership_fee: Number(product.category_membership_fee) > 0
                      ? Number(product.category_membership_fee)
                      : 20000,
                  })
                }
                className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors text-left"
              >
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold italic text-emerald-600">
                  <Zap className="w-4 h-4 fill-emerald-500 text-emerald-600 shrink-0" />
                  <span>Gercep Fresh</span>
                </span>
                <span className="text-xs font-bold text-emerald-800">
                  Gabung Member Rp 20.000/bln →
                </span>
              </button>
            )}

            <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 text-xs sm:text-sm">
              <div>
                <span className="text-slate-400 block text-xs">Kemasan</span>
                <span className="font-bold text-slate-800">{product.unit}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-xs">Stok</span>
                <span className="font-bold text-slate-800">{product.stock}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-xs">Terjual</span>
                <span className="font-bold text-slate-800">{product.sold_count || 0}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900">Deskripsi Produk</h3>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {product.description || 'Produk berkualitas dari TOKO UMKM.'}
              </p>
            </div>

            <div className="pt-2 space-y-3 mt-auto">
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold text-slate-700">Jumlah:</span>
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-slate-600 hover:text-brand-700"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-slate-900">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                    className="p-2.5 text-slate-600 hover:text-brand-700"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => addToCart(product, qty)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border-2 border-brand-700 text-brand-700 hover:bg-brand-50 font-bold text-sm disabled:opacity-40 transition-colors"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Tambah ke Keranjang
                </button>
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={handleBuyNow}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm disabled:bg-slate-300 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Beli Langsung
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Buyer Reviews Section */}
        <div className="mt-6 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Ulasan Pembeli ({reviewSummary.total})
            </h2>
            {reviewSummary.total > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                <span>{reviewSummary.average_rating} / 5.0</span>
              </div>
            )}
          </div>

          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">
              Belum ada ulasan untuk produk ini.
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="pb-4 border-b border-slate-100 last:border-b-0 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{rev.user_name || 'Pembeli'}</p>
                      <div className="flex items-center gap-0.5 mt-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400">{formatDate(rev.created_at)}</span>
                  </div>
                  {rev.comment && (
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                  )}
                  {rev.photo_url && (
                    <img
                      src={resolveAssetUrl(rev.photo_url)}
                      alt="Foto Ulasan"
                      className="w-24 h-24 object-cover rounded-xl border border-slate-200"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </BuyerLayout>
  );
}
