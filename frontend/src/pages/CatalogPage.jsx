import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet } from '@/utils/request';
import { useDebounce } from '@/hooks/useDebounce';
import BuyerLayout from '@/components/BuyerLayout';
import ProductCard from '@/components/ProductCard';
import AppSelect from '@/components/AppSelect';
import Pagination from '@/components/Pagination';
import { ProductGridSkeleton, EmptyState } from '@/components/LoadingState';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'bestseller', label: 'Terlaris' },
  { value: 'price_asc', label: 'Harga Terendah' },
  { value: 'price_desc', label: 'Harga Tertinggi' },
  { value: 'name_asc', label: 'Nama A-Z' },
];

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(search, 350);

  const [categoryId, setCategoryId] = useState(
    searchParams.get('category_id') ? Number(searchParams.get('category_id')) : null
  );
  const [subCategoryId, setSubCategoryId] = useState(
    searchParams.get('sub_category_id') ? Number(searchParams.get('sub_category_id')) : null
  );
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    const cId = searchParams.get('category_id') ? Number(searchParams.get('category_id')) : null;
    const sId = searchParams.get('sub_category_id') ? Number(searchParams.get('sub_category_id')) : null;
    const sSort = searchParams.get('sort') || 'newest';
    setSearch(q);
    setCategoryId(cId);
    setSubCategoryId(sId);
    setSort(sSort);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const [catRes, subRes] = await Promise.all([
          requestGet(API_ENDPOINTS.CATEGORIES.LIST, { active_only: true, limit: 100 }),
          requestGet(API_ENDPOINTS.SUB_CATEGORIES.LIST, { active_only: true, limit: 100 }),
        ]);
        setCategories(catRes.data || []);
        setSubCategories(subRes.data || []);
      } catch {
        // Ignore
      }
    };
    loadFilters();
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestGet(API_ENDPOINTS.PRODUCTS.LIST, {
        active_only: true,
        page,
        limit,
        search: debouncedSearch || undefined,
        category_id: categoryId || undefined,
        sub_category_id: subCategoryId || undefined,
        sort,
      });
      setProducts(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, categoryId, subCategoryId, sort]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));
  const filteredSubCategories = categoryId
    ? subCategories.filter((sc) => sc.category_id === categoryId)
    : subCategories;
  const subCategoryOptions = filteredSubCategories.map((sc) => ({ value: sc.id, label: sc.name }));

  const handleReset = () => {
    setSearch('');
    setCategoryId(null);
    setSubCategoryId(null);
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <BuyerLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Katalog Produk</h2>
          <button
            type="button"
            onClick={handleReset}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-800 px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filter
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama produk..."
                className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <AppSelect
              options={categoryOptions}
              value={categoryOptions.find((o) => o.value === categoryId) || null}
              onChange={(opt) => {
                setCategoryId(opt ? opt.value : null);
                setSubCategoryId(null);
                setPage(1);
              }}
              placeholder="Semua Kategori"
              isClearable
            />

            <AppSelect
              options={subCategoryOptions}
              value={subCategoryOptions.find((o) => o.value === subCategoryId) || null}
              onChange={(opt) => {
                setSubCategoryId(opt ? opt.value : null);
                setPage(1);
              }}
              placeholder="Semua Sub Kategori"
              isClearable
            />

            <AppSelect
              options={SORT_OPTIONS}
              value={SORT_OPTIONS.find((o) => o.value === sort) || SORT_OPTIONS[0]}
              onChange={(opt) => {
                setSort(opt ? opt.value : 'newest');
                setPage(1);
              }}
              placeholder="Urutkan"
              isSearchable={false}
            />
          </div>
        </div>

        {/* Product List */}
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : products.length === 0 ? (
          <EmptyState
            icon={SlidersHorizontal}
            title="Produk tidak ditemukan"
            description="Coba ubah kata kunci pencarian atau pilih kategori lain."
            action={
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800"
              >
                Tampilkan Semua Produk
              </button>
            }
          />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 px-4 pb-4">
              <Pagination
                page={pagination.page}
                limit={pagination.limit}
                total={pagination.total}
                totalPages={pagination.totalPages}
                onPageChange={(p) => setPage(p)}
                onLimitChange={(l) => {
                  setLimit(l);
                  setPage(1);
                }}
              />
            </div>
          </div>
        )}
      </div>
    </BuyerLayout>
  );
}
