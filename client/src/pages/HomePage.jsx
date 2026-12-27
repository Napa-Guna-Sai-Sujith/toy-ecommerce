import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Gift, Search, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ToyCard from '../components/ToyCard';
import { ErrorBanner, LoadingSpinner } from '../components/States';

const AGE_GROUPS = ['0-2 yrs', '3-5 yrs', '6-8 yrs', '9-12 yrs', '12+ yrs'];

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search box state
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedAge, setSelectedAge] = useState('all');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, featRes, newRes] = await Promise.all([
        apiRequest('/categories'),
        apiRequest('/products?featured=true'),
        apiRequest('/products?newArrival=true'),
      ]);
      setCategories(catRes.categories || []);
      setFeatured((featRes.products || []).slice(0, 6));
      setNewArrivals((newRes.products || []).slice(0, 6));
    } catch (err) {
      setError(err.message || 'Failed to load toys');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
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

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchText.trim()) params.set('search', searchText.trim());
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (selectedAge !== 'all') params.set('ageGroup', selectedAge);
    navigate(`/products?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero Banner (Warm peach split 2-column layout) */}
      <section className="relative bg-[#FFF2E8] pb-20 pt-10 dark:bg-slate-900 md:pb-24 md:pt-14">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 md:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-orange-600 dark:bg-orange-500/20 dark:text-orange-300">
              <Sparkles className="h-3.5 w-3.5" /> Curated Playtime Magic
            </span>
            <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-slate-900 dark:text-white sm:text-5xl">
              Joyful Toys for Every{' '}
              <span className="text-orange-500">Little Explorer!</span>
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Discover safe, screen-free wooden blocks, STEM science kits, cuddly plush friends,
              and family board games — delivered across India with optional gift wrapping.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 transition hover:bg-orange-600"
              >
                Explore All Toys <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/products?category=stem-learning"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-orange-200 bg-white px-5 py-3.5 text-sm font-extrabold text-slate-800 transition hover:border-orange-400"
              >
                STEM &amp; Learning
              </Link>
            </div>
          </div>

          {/* Overlapping circular photo frames */}
          <div className="relative mx-auto flex h-72 w-full max-w-md items-center justify-center sm:h-80">
            <div className="h-60 w-60 overflow-hidden rounded-full border-8 border-white shadow-2xl sm:h-72 sm:w-72">
              <img
                src="https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=800&q=80"
                alt="Colorful wooden building blocks"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-2 right-2 h-36 w-36 overflow-hidden rounded-full border-[6px] border-white shadow-xl sm:right-4 sm:h-44 sm:w-44">
              <img
                src="https://images.unsplash.com/photo-1559454403-b8fb88521f11?auto=format&fit=crop&w=600&q=80"
                alt="Cuddly teddy bear plush"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="absolute left-2 top-2 rounded-2xl bg-cyan-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-lg">
              24+ Handpicked Toys
            </div>
          </div>
        </div>

        {/* Overlapping Floating Search Box */}
        <div className="mx-auto mt-10 max-w-5xl px-4 md:mt-0 md:translate-y-12">
          <form
            onSubmit={handleSearchSubmit}
            className="grid gap-3 rounded-2xl border border-orange-100 bg-white p-3 shadow-xl shadow-orange-950/10 dark:border-slate-700 dark:bg-slate-800 sm:grid-cols-2 md:grid-cols-4 md:items-center"
          >
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-900">
              <Search className="h-4 w-4 shrink-0 text-orange-500" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search toys (e.g. blocks, drone)"
                className="w-full bg-transparent text-sm font-semibold text-slate-800 outline-none placeholder:text-slate-400 dark:text-white"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={selectedAge}
              onChange={(e) => setSelectedAge(e.target.value)}
              className="rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">Any Age Group</option>
              {AGE_GROUPS.map((age) => (
                <option key={age} value={age}>
                  {age}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="rounded-xl bg-orange-500 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-orange-200 transition hover:bg-orange-600"
            >
              Find Toys
            </button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-12 md:pt-16">
        <ErrorBanner message={error} onRetry={loadData} />

        {loading ? (
          <LoadingSpinner />
        ) : (
          <>
            {/* Category Tiles */}
            <section className="py-8">
              <div className="text-center">
                <span className="text-xs font-extrabold uppercase tracking-widest text-orange-500">
                  Shop by Interest
                </span>
                <h2 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                  Explore Toy Categories
                </h2>
              </div>

              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/products?category=${cat.slug}`}
                    className="group relative h-60 overflow-hidden rounded-2xl shadow-md transition hover:-translate-y-1 hover:shadow-xl"
                  >
                    <img
                      src={resolveImageUrl(cat.image_url)}
                      alt={cat.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/20 to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full bg-cyan-500 px-3 py-1 text-xs font-extrabold text-white shadow">
                      {cat.product_count} Toys
                    </span>
                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      <h3 className="font-display text-xl font-bold">{cat.name}</h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-200">
                        {cat.description}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* 4-Column Vibrant Orange Feature Tiles (matching reference layout) */}
            <section className="my-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: ShieldCheck,
                  title: '100% Child Safe',
                  desc: 'Non-toxic paints, smooth edges, and EN71-certified materials.',
                },
                {
                  icon: Gift,
                  title: 'Gift Wrap Ready',
                  desc: 'Add festive gift wrapping & a personal note for just ₹49.',
                },
                {
                  icon: Truck,
                  title: 'Free Shipping ₹999+',
                  desc: 'Fast, tracked doorstep delivery across all Indian pincodes.',
                },
                {
                  icon: Star,
                  title: 'Easy COD & UPI',
                  desc: 'Pay securely via Razorpay UPI/Cards or Cash on Delivery.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex flex-col items-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 p-6 text-center text-white shadow-md shadow-orange-200"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-orange-500 shadow">
                    <item.icon className="h-7 w-7" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-orange-50">{item.desc}</p>
                </div>
              ))}
            </section>

            {/* Featured Toys */}
            <section className="py-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-widest text-orange-500">
                    Parent Favorites
                  </span>
                  <h2 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                    Featured Toys
                  </h2>
                </div>
                <Link
                  to="/products?sort=featured"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-orange-600"
                >
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((product) => (
                  <ToyCard
                    key={product.id}
                    product={product}
                    isWishlisted={wishlistIds.has(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                  />
                ))}
              </div>
            </section>

            {/* New Arrivals */}
            <section className="py-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-widest text-cyan-600">
                    Just Landed
                  </span>
                  <h2 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                    New Arrivals
                  </h2>
                </div>
                <Link
                  to="/products?sort=newest"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:border-orange-300 hover:text-orange-600"
                >
                  See What&apos;s New <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {newArrivals.map((product) => (
                  <ToyCard
                    key={product.id}
                    product={product}
                    isWishlisted={wishlistIds.has(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                  />
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
