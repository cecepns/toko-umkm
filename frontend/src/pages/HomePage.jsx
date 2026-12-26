import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Apple,
  ShoppingBasket,
  Utensils,
  Shirt,
  Home,
  Smartphone,
  ShoppingBag,
  Gift,
  ArrowRight,
  Star,
  ChevronLeft,
  ChevronRight,
  BadgeCheck,
  RotateCcw,
  Truck,
  Zap,
  QrCode,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import BuyerLayout from '@/components/BuyerLayout';
import ProductCard from '@/components/ProductCard';
import { useMembership } from '@/context/MembershipContext';
import { ProductGridSkeleton } from '@/components/LoadingState';

const ICON_MAP = {
  Apple,
  ShoppingBasket,
  Utensils,
  Shirt,
  Home,
  Smartphone,
  ShoppingBag,
  Gift,
};

const LOCAL_CATEGORY_ICON_MAP = {
  'buah-sayur': '/icons/cat-buah-sayur.png',
  'sembako-harian': '/icons/cat-sembako.png',
  'makanan-minuman': '/icons/cat-kuliner.png',
  'fashion-aksesoris': '/icons/cat-fashion.png',
  'rumah-tangga': '/icons/cat-rumah-tangga.png',
  'elektronik-gadget': '/icons/cat-elektronik.png',
};

const isMembershipCategory = (cat) =>
  Boolean(cat?.has_membership) ||
  cat?.slug === 'buah-sayur' ||
  /buah.*sayur/i.test(cat?.name || '');

function CategoryIconTile({ cat }) {
  const [imgSrc, setImgSrc] = useState(() =>
    cat.image_url ? resolveAssetUrl(cat.image_url) : LOCAL_CATEGORY_ICON_MAP[cat.slug] || ''
  );
  const [useLucideFallback, setUseLucideFallback] = useState(false);

  useEffect(() => {
    setImgSrc(
      cat.image_url ? resolveAssetUrl(cat.image_url) : LOCAL_CATEGORY_ICON_MAP[cat.slug] || ''
    );
    setUseLucideFallback(false);
  }, [cat.image_url, cat.slug]);

  const IconComp = ICON_MAP[cat.icon_name] || ShoppingBag;

  const handleImageError = () => {
    const localFallback = LOCAL_CATEGORY_ICON_MAP[cat.slug];
    if (localFallback && imgSrc !== localFallback) {
      setImgSrc(localFallback);
    } else {
      setUseLucideFallback(true);
    }
  };

  return !useLucideFallback && imgSrc ? (
    <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center overflow-hidden">
      <img
        src={imgSrc}
        alt={cat.name}
        onError={handleImageError}
        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
      />
    </div>
  ) : (
    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center">
      <IconComp className="w-6 h-6" />
    </div>
  );
}

export default function HomePage() {
  const [banners, setBanners] = useState([]);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [latestProducts, setLatestProducts] = useState([]);
  const [storeSettings, setStoreSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const { openMembershipModal, membershipFee } = useMembership();

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      try {
        const [bannerRes, catRes, featRes, latestRes, settingsRes] = await Promise.all([
          requestGet(API_ENDPOINTS.BANNERS.LIST, { active_only: true, limit: 10 }),
          requestGet(API_ENDPOINTS.CATEGORIES.LIST, { active_only: true, limit: 12 }),
          requestGet(API_ENDPOINTS.PRODUCTS.LIST, {
            active_only: true,
            featured: true,
            sort: 'bestseller',
            limit: 8,
          }),
          requestGet(API_ENDPOINTS.PRODUCTS.LIST, {
            active_only: true,
            sort: 'newest',
            limit: 8,
          }),
          requestGet(API_ENDPOINTS.SETTINGS.GET).catch(() => null),
        ]);
        if (!active) return;
        setBanners(bannerRes.data || []);
        setCategories(catRes.data || []);
        setFeaturedProducts(featRes.data || []);
        setLatestProducts(latestRes.data || []);
        if (settingsRes?.data) setStoreSettings(settingsRes.data);
      } catch {
        // Handled cleanly by empty states
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const activeBanner = banners[bannerIndex] || null;

  return (
    <BuyerLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 sm:py-5 space-y-5 sm:space-y-7">
        {/* Dynamic Banner (hanya tampil jika ada banner aktif) */}
        {activeBanner && (
          <section className="relative rounded-2xl overflow-hidden bg-slate-100 shadow-sm group">
            {(() => {
              const hasOverlayText = Boolean(
                activeBanner.title?.trim() || activeBanner.subtitle?.trim()
              );
              const bannerInner = (
                <>
                  <img
                    src={resolveAssetUrl(activeBanner.image_url)}
                    alt={activeBanner.title || 'Banner TOKO UMKM'}
                    className="w-full h-auto max-h-[720px] object-contain mx-auto block"
                  />
                  {hasOverlayText && (
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-900/15 to-transparent flex flex-col justify-end p-5 sm:p-8 text-white">
                      {activeBanner.title?.trim() && (
                        <h2 className="text-lg sm:text-2xl font-extrabold leading-tight">
                          {activeBanner.title}
                        </h2>
                      )}
                      {activeBanner.subtitle?.trim() && (
                        <p className="text-xs sm:text-sm text-white/90 mt-1 line-clamp-2 max-w-xl">
                          {activeBanner.subtitle}
                        </p>
                      )}
                    </div>
                  )}
                </>
              );

              return activeBanner.link_url ? (
                <Link to={activeBanner.link_url} className="block relative">
                  {bannerInner}
                </Link>
              ) : (
                <div className="relative">{bannerInner}</div>
              );
            })()}

            {banners.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setBannerIndex((prev) => (prev - 1 + banners.length) % banners.length)
                  }
                  aria-label="Banner sebelumnya"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-slate-800 flex items-center justify-center shadow opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setBannerIndex((prev) => (prev + 1) % banners.length)}
                  aria-label="Banner berikutnya"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-slate-800 flex items-center justify-center shadow opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <div className="absolute bottom-3 right-4 flex items-center gap-1.5">
                  {banners.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBannerIndex(idx)}
                      aria-label={`Banner ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === bannerIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* Store Hero / Pengumuman Section (Vibrant Multi-Green Wave & Leaf Style) */}
        <section
          className="relative overflow-hidden rounded-2xl text-white px-4 py-4 sm:px-6 sm:py-5 shadow-md border border-lime-300/30"
          style={{
            background:
              'linear-gradient(125deg, #65c914 0%, #159936 36%, #008238 68%, #045929 100%)',
          }}
        >
          {/* Decorative Luminous Waves & Fresh Leaves SVG (tanpa gambar buah) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 800 260"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <defs>
              <radialGradient id="heroGlowL" cx="12%" cy="15%" r="48%">
                <stop offset="0%" stopColor="#d9f99d" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#84cc16" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="heroGlowR" cx="88%" cy="85%" r="45%">
                <stop offset="0%" stopColor="#bef264" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#16a34a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="waveGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#bef264" stopOpacity="0.55" />
                <stop offset="50%" stopColor="#4ade80" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#a3e635" stopOpacity="0.6" />
              </linearGradient>
              <linearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#bef264" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#15803d" stopOpacity="0.65" />
              </linearGradient>
            </defs>

            <rect width="800" height="260" fill="url(#heroGlowL)" />
            <rect width="800" height="260" fill="url(#heroGlowR)" />

            {/* Flowing Ribbon Curves */}
            <path
              d="M -20 210 C 160 150, 320 245, 520 185 C 660 142, 740 165, 830 120 L 830 270 L -20 270 Z"
              fill="#054e25"
              fillOpacity="0.42"
            />
            <path
              d="M -20 198 C 175 132, 330 232, 535 170 C 665 130, 745 152, 830 105"
              fill="none"
              stroke="url(#waveGrad1)"
              strokeWidth="4"
            />
            <path
              d="M -20 42 C 190 108, 410 -12, 650 58 C 725 80, 775 62, 830 34"
              fill="none"
              stroke="#d9f99d"
              strokeOpacity="0.38"
              strokeWidth="2.5"
            />

            {/* Fresh Leaves Top-Left & Bottom-Left */}
            <path
              d="M -8 54 C 14 22, 48 10, 78 14 C 66 44, 36 66, -8 54 Z"
              fill="url(#leafGrad)"
            />
            <path d="M -4 52 C 26 38, 52 24, 72 16" stroke="#ecfccb" strokeOpacity="0.65" strokeWidth="1.5" fill="none" />
            <path
              d="M -12 248 C 4 202, 34 182, 62 178 C 58 214, 34 242, -12 248 Z"
              fill="url(#leafGrad)"
              fillOpacity="0.7"
            />

            {/* Fresh Leaves Top-Right & Bottom-Right */}
            <path
              d="M 810 188 C 770 196, 738 220, 718 258 C 756 254, 792 230, 810 188 Z"
              fill="url(#leafGrad)"
            />
            <path d="M 806 192 C 774 214, 748 232, 724 252" stroke="#ecfccb" strokeOpacity="0.6" strokeWidth="1.5" fill="none" />
            <path
              d="M 808 26 C 778 24, 750 42, 738 72 C 768 70, 796 52, 808 26 Z"
              fill="url(#leafGrad)"
              fillOpacity="0.65"
            />
          </svg>

          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-5">
            <div className="space-y-1.5 max-w-xl text-center sm:text-left">
              {(storeSettings?.hero_badge ?? 'TOKO UMKM • Sliyeg, Indramayu') && (
                <span className="inline-block px-3 py-0.5 rounded-full bg-brand-950/75 border border-lime-300/40 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gold-400 shadow-2xs">
                  {storeSettings?.hero_badge ?? 'TOKO UMKM • Sliyeg, Indramayu'}
                </span>
              )}
              <h2 className="text-base sm:text-xl font-extrabold tracking-tight leading-snug drop-shadow-xs">
                {storeSettings?.hero_title || 'Belanja Kebutuhan Harian & Produk UMKM Terlengkap'}
              </h2>
              {storeSettings?.hero_subtitle && (
                <p className="text-[11px] sm:text-xs text-lime-50/95 leading-snug line-clamp-2 drop-shadow-2xs">
                  {storeSettings.hero_subtitle}
                </p>
              )}
              <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <Link
                  to="/katalog"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 sm:px-5 sm:py-2 rounded-full bg-gold-400 hover:bg-gold-300 text-slate-950 font-extrabold text-xs shadow-sm transition-colors"
                >
                  Belanja Sekarang
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/katalog?sort=bestseller"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 sm:px-5 sm:py-2 rounded-full bg-brand-950/55 hover:bg-brand-950/75 border border-white/80 text-white font-bold text-xs transition-colors"
                >
                  Produk Terlaris
                </Link>
              </div>
            </div>

            <div className="hidden sm:flex items-center justify-center shrink-0">
              <div className="w-20 h-20 lg:w-24 lg:h-24 rounded-full bg-white p-1.5 shadow-md ring-2 ring-lime-200/60">
                <img
                  src="/logo.png"
                  alt="Logo TOKO UMKM"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Store Service & Return Shortcuts */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          <Link
            to="/retur"
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-rose-200/80 hover:border-rose-400 hover:shadow-sm transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                Retur &amp; Dana
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                Pengembalian dana mudah
              </p>
            </div>
          </Link>

          <Link
            to="/katalog?category_id=1"
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-emerald-200/80 hover:border-emerald-400 hover:shadow-sm transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 fill-emerald-500" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold italic text-emerald-700 leading-tight">
                Gercep Fresh
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                Min. belanja Rp 30rb
              </p>
            </div>
          </Link>

          <Link
            to="/katalog"
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/80 hover:border-brand-400 hover:shadow-sm transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                Gratis Ongkir
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                Min. Rp 100rb (non-Fresh)
              </p>
            </div>
          </Link>

          <Link
            to="/pesanan"
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/80 hover:border-brand-400 hover:shadow-sm transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                COD &amp; Lacak Resi
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                Pantau step pengiriman
              </p>
            </div>
          </Link>
        </section>

        {/* Categories */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-bold text-slate-900">Kategori Pilihan</h3>
            <Link
              to="/katalog"
              className="text-xs sm:text-sm font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              Lihat Semua
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-3.5 pt-1.5">
            {categories.map((cat) => {
              const linkedMember = isMembershipCategory(cat);
              const cardContent = (
                <>
                  {linkedMember && (
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-extrabold tracking-wide shadow-xs">
                      <BadgeCheck className="w-2.5 h-2.5" />
                      Member {membershipFee >= 1000 ? `${Math.round(membershipFee / 1000)}rb` : `Rp${membershipFee}`}
                    </span>
                  )}
                  <CategoryIconTile cat={cat} />
                  <span className="mt-2 text-[11px] sm:text-xs font-semibold text-slate-700 line-clamp-2 leading-tight">
                    {cat.name}
                  </span>
                </>
              );

              if (linkedMember) {
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => openMembershipModal(cat)}
                    className="relative flex flex-col items-center justify-start text-center p-3 pt-3.5 rounded-2xl bg-white border border-rose-200 hover:border-rose-400 hover:shadow-sm transition-all group cursor-pointer"
                  >
                    {cardContent}
                  </button>
                );
              }

              return (
                <Link
                  key={cat.id}
                  to={`/katalog?category_id=${cat.id}`}
                  className="flex flex-col items-center justify-start text-center p-3 pt-3.5 rounded-2xl bg-white border border-slate-200/80 hover:border-brand-500/60 hover:shadow-sm transition-all group"
                >
                  {cardContent}
                </Link>
              );
            })}
          </div>
        </section>

        {/* Produk Terlaris */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-1.5">
              Produk Terlaris
              <Star className="w-4 h-4 text-gold-500 fill-gold-500" />
            </h3>
            <Link
              to="/katalog?sort=bestseller"
              className="text-xs sm:text-sm font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              Lihat Semua
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Produk Terbaru */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-bold text-slate-900">Produk Terbaru</h3>
            <Link
              to="/katalog?sort=newest"
              className="text-xs sm:text-sm font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              Lihat Semua
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {latestProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </BuyerLayout>
  );
}
