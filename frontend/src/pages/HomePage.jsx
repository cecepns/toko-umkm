import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  ShieldCheck,
  Wheat,
  Wrench,
  Droplets,
  Layers,
  ArrowRight,
  Star,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet } from '@/utils/request';
import { resolveAssetUrl } from '@/utils/api';
import BuyerLayout from '@/components/BuyerLayout';
import ProductCard from '@/components/ProductCard';
import { ProductGridSkeleton } from '@/components/LoadingState';

const ICON_MAP = {
  Sprout,
  ShieldCheck,
  Wheat,
  Wrench,
  Droplets,
  Layers,
};

export default function HomePage() {
  const [banners, setBanners] = useState([]);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [latestProducts, setLatestProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      try {
        const [bannerRes, catRes, featRes, latestRes] = await Promise.all([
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
        ]);
        if (!active) return;
        setBanners(bannerRes.data || []);
        setCategories(catRes.data || []);
        setFeaturedProducts(featRes.data || []);
        setLatestProducts(latestRes.data || []);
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-8">
        {/* Dynamic Banner (hanya tampil jika ada banner aktif) */}
        {activeBanner && (
          <section className="relative rounded-2xl overflow-hidden bg-slate-100 shadow-sm group">
            {activeBanner.link_url ? (
              <Link to={activeBanner.link_url} className="block relative h-44 sm:h-64 lg:h-80">
                <img
                  src={resolveAssetUrl(activeBanner.image_url)}
                  alt={activeBanner.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-900/15 to-transparent flex flex-col justify-end p-5 sm:p-8 text-white">
                  <h2 className="text-lg sm:text-2xl font-extrabold leading-tight">
                    {activeBanner.title}
                  </h2>
                  {activeBanner.subtitle && (
                    <p className="text-xs sm:text-sm text-white/90 mt-1 line-clamp-2 max-w-xl">
                      {activeBanner.subtitle}
                    </p>
                  )}
                </div>
              </Link>
            ) : (
              <div className="relative h-44 sm:h-64 lg:h-80">
                <img
                  src={resolveAssetUrl(activeBanner.image_url)}
                  alt={activeBanner.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-900/15 to-transparent flex flex-col justify-end p-5 sm:p-8 text-white">
                  <h2 className="text-lg sm:text-2xl font-extrabold leading-tight">
                    {activeBanner.title}
                  </h2>
                  {activeBanner.subtitle && (
                    <p className="text-xs sm:text-sm text-white/90 mt-1 line-clamp-2 max-w-xl">
                      {activeBanner.subtitle}
                    </p>
                  )}
                </div>
              </div>
            )}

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

        {/* Store Hero Section */}
        <section className="rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 text-white p-5 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl text-center md:text-left">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-gold-400">
                Toko Obat &amp; Pupuk Pertanian • Sejak 2019
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                Kebutuhan Pertanian Lengkap &amp; Terpercaya
              </h2>
              <p className="text-xs sm:text-sm text-brand-100 leading-relaxed">
                Pupuk, fungisida, insektisida, benih unggul, hingga alat semprot siap kirim dari Siwatu, Wonotunggal, Batang.
              </p>
              <div className="pt-1 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                <Link
                  to="/katalog"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-brand-950 font-bold text-xs sm:text-sm transition-colors"
                >
                  Belanja Sekarang
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/katalog?sort=bestseller"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-colors"
                >
                  Produk Terlaris
                </Link>
              </div>
            </div>

            <div className="hidden sm:flex items-center justify-center shrink-0">
              <div className="w-28 h-28 lg:w-36 lg:h-36 rounded-full bg-white p-1.5 shadow-md">
                <img
                  src="/logo.png"
                  alt="Logo UD. Maha Tani"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-bold text-slate-900">Kategori</h3>
            <Link
              to="/katalog"
              className="text-xs sm:text-sm font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              Lihat Semua
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex md:grid md:grid-cols-6 gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => {
              const IconComp = ICON_MAP[cat.icon_name] || Sprout;
              return (
                <Link
                  key={cat.id}
                  to={`/katalog?category_id=${cat.id}`}
                  className="min-w-[100px] md:min-w-0 flex flex-col items-center text-center p-3 rounded-xl bg-white border border-slate-200/80 hover:border-brand-500/60 hover:shadow-sm transition-all group"
                >
                  <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-700 group-hover:bg-brand-700 group-hover:text-white flex items-center justify-center transition-colors overflow-hidden">
                    {cat.image_url ? (
                      <img
                        src={resolveAssetUrl(cat.image_url)}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <IconComp className="w-5 h-5" />
                    )}
                  </div>
                  <span className="mt-2 text-xs font-semibold text-slate-700 line-clamp-2 leading-tight">
                    {cat.name}
                  </span>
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
