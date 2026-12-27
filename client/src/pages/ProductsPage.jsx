import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Filter, Search, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ToyCard from '../components/ToyCard';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/States';

const AGE_GROUPS = ['all', '0-2 yrs', '3-5 yrs', '6-8 yrs', '9-12 yrs', '12+ yrs'];

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [ageGroup, setAgeGroup] = useState(searchParams.get('ageGroup') || 'all');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setCategory(searchParams.get('category') || 'all');
    setAgeGroup(searchParams.get('ageGroup') || 'all');
    setMaxPrice(searchParams.get('maxPrice') || '');
    setSort(searchParams.get('sort') || 'newest');
  }, [searchParams]);

  useEffect(() => {
    apiRequest('/categories')
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setWishlistIds(new Set());
      return;
    }
    apiRequest('/account/wishlist')
      .then((res) => setWishlistIds(new Set((res.items || []).map((i) => i.id))))
      .catch(() => {});
  }, [user]);

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (category !== 'all') qs.set('category', category);
      if (ageGroup !== 'all') qs.set('ageGroup', ageGroup);
      if (maxPrice) qs.set('maxPrice', maxPrice);
      if (sort) qs.set('sort', sort);

      const data = await apiRequest(`/products?${qs.toString()}`);
      setProducts(data.products || []);
    } catch (err) {
      setError(err.message || 'Could not load toys');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [category, ageGroup, maxPrice, sort, searchParams]);

  const applyFilters = (e) => {
    e?.preventDefault();
    const next = new URLSearchParams();
    if (search.trim()) next.set('search', search.trim());
    if (category !== 'all') next.set('category', category);
    if (ageGroup !== 'all') next.set('ageGroup', ageGroup);
    if (maxPrice) next.set('maxPrice', maxPrice);
    if (sort !== 'newest') next.set('sort', sort);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('all');
    setAgeGroup('all');
    setMaxPrice('');
    setSort('newest');
    setSearchParams(new URLSearchParams());
  };

  const handleToggleWishlist = async (productId) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    const isSaved = wishlistIds.has(productId);
    try {
      if (isSaved) {
        await apiRequest(`/account/wishlist/${productId}`, { method: 'DELETE' });
        setWishlistIds((prev) => {
          const next = new Set(prev);
          next.delete(productId);
          return next;
        });
      } else {
        await apiRequest(`/account/wishlist/${productId}`, { method: 'POST' });
        setWishlistIds((prev) => new Set(prev).add(productId));
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="rounded-3xl bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-8 text-white shadow-md">
        <h1 className="font-display text-3xl font-bold">Toy Catalog</h1>
        <p className="mt-1 text-sm text-orange-50">
          Filter by age group, category, or budget to find the perfect gift.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <form
        onSubmit={applyFilters}
        className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800 lg:col-span-2">
          <Search className="h-4 w-4 text-orange-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search toy name or keyword..."
            className="w-full bg-transparent text-sm font-semibold outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={ageGroup}
          onChange={(e) => setAgeGroup(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {AGE_GROUPS.map((age) => (
            <option key={age} value={age}>
              {age === 'all' ? 'All Ages' : age}
            </option>
          ))}
        </select>

        <select
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="">Any Price</option>
          <option value="599">Under ₹599</option>
          <option value="999">Under ₹999</option>
          <option value="1499">Under ₹1,499</option>
          <option value="2000">Under ₹2,000</option>
        </select>

        <div className="flex gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="featured">Featured</option>
          </select>
          <button
            type="submit"
            title="Apply Search"
            className="shrink-0 rounded-xl bg-orange-500 px-3.5 py-2 text-white hover:bg-orange-600"
          >
            <Filter className="h-4 w-4" />
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-bold text-slate-600 dark:text-slate-300">
          Showing <span className="text-slate-900 dark:text-white">{products.length}</span> toys
        </p>
        {(search || category !== 'all' || ageGroup !== 'all' || maxPrice) && (
          <button
            onClick={clearFilters}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
          >
            <X className="h-3.5 w-3.5" /> Clear Filters
          </button>
        )}
      </div>

      <div className="mt-6">
        <ErrorBanner message={error} onRetry={fetchProducts} />
        {loading ? (
          <LoadingSpinner />
        ) : products.length === 0 ? (
          <EmptyState
            title="No toys match your filters"
            description="Try clearing a filter or searching for something else like blocks, plush, or solar."
            action={
              <button
                onClick={clearFilters}
                className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
              >
                Reset All Filters
              </button>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ToyCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.has(product.id)}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
