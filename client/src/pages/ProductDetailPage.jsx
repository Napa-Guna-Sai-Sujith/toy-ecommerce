import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CheckCircle2, Heart, ShieldAlert, ShoppingCart } from 'lucide-react';
import { apiRequest, formatINR, resolveImageUrl } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import ToyCard from '../components/ToyCard';
import { ErrorBanner, LoadingSpinner } from '../components/States';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { items, addItem } = useCart();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addedBanner, setAddedBanner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProduct = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/products/${slug}`);
      setProduct(data.product);
      setRelated(data.related || []);
      setActiveImg(0);
      setQty(1);
    } catch (err) {
      setError(err.message || 'Toy not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
  }, [slug]);

  useEffect(() => {
    if (!user || !product) return;
    apiRequest('/account/wishlist')
      .then((res) => {
        setIsWishlisted((res.items || []).some((i) => i.id === product.id));
      })
      .catch(() => {});
  }, [user, product?.id]);

  const handleAddToCart = () => {
    addItem(product, qty);
    setAddedBanner(true);
    setTimeout(() => setAddedBanner(false), 2500);
  };

  const handleWishlist = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    try {
      if (isWishlisted) {
        await apiRequest(`/account/wishlist/${product.id}`, { method: 'DELETE' });
        setIsWishlisted(false);
      } else {
        await apiRequest(`/account/wishlist/${product.id}`, { method: 'POST' });
        setIsWishlisted(true);
      }
    } catch {
      // ignore
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error || !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ErrorBanner message={error || 'Toy not found'} onRetry={loadProduct} />
        <Link to="/products" className="mt-4 inline-flex items-center gap-2 font-bold text-orange-600">
          <ArrowLeft className="h-4 w-4" /> Back to Catalog
        </Link>
      </div>
    );
  }

  const images = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : [''];
  const outOfStock = product.stock <= 0;
  const cartItem = items.find((i) => i.productId === product.id);
  const inCartQty = cartItem ? cartItem.quantity : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-orange-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to All Toys
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        {/* Images */}
        <div>
          <div className="aspect-[4/3] overflow-hidden rounded-3xl border border-slate-100 bg-amber-50 shadow-sm">
            <img
              src={resolveImageUrl(images[activeImg])}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImg(idx)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 ${
                    activeImg === idx ? 'border-orange-500' : 'border-transparent'
                  }`}
                >
                  <img src={resolveImageUrl(img)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/products?category=${product.category_slug}`}
              className="rounded-full bg-orange-100 px-3 py-1 text-xs font-extrabold text-orange-600"
            >
              {product.category_name}
            </Link>
            <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-extrabold text-sky-700">
              Recommended Age: {product.age_group}
            </span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {formatINR(product.price)}
            </span>
            {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
              <span className="text-lg font-semibold text-slate-400 line-through">
                {formatINR(product.compare_at_price)}
              </span>
            )}
          </div>

          {/* Stock Status */}
          <div className="mt-3">
            {outOfStock ? (
              <span className="inline-block rounded-lg bg-rose-100 px-3 py-1 text-xs font-extrabold text-rose-700">
                Currently Out of Stock
              </span>
            ) : product.stock <= 5 ? (
              <span className="inline-block rounded-lg bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
                Hurry! Only {product.stock} left in stock
              </span>
            ) : (
              <span className="inline-block rounded-lg bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-700">
                In Stock ({product.stock} available)
              </span>
            )}
          </div>

          <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300">{product.description}</p>

          {/* Safety Note */}
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <h4 className="text-sm font-extrabold text-amber-900">Safety &amp; Care Note</h4>
                <p className="mt-0.5 text-sm text-amber-800">{product.safety_note}</p>
              </div>
            </div>
          </div>

          {/* Quantity + Add to Cart + Wishlist */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-2xl border border-slate-200 bg-white">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-4 py-3 text-lg font-bold text-slate-600 hover:text-orange-600"
              >
                -
              </button>
              <span className="min-w-[36px] text-center text-sm font-extrabold">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                className="px-4 py-3 text-lg font-bold text-slate-600 hover:text-orange-600"
              >
                +
              </button>
            </div>

            <button
              disabled={outOfStock}
              onClick={handleAddToCart}
              className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold transition ${
                outOfStock
                  ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                  : addedBanner
                  ? 'animate-cart-pop bg-emerald-500 text-white shadow-lg shadow-emerald-200'
                  : 'bg-orange-500 text-white shadow-lg shadow-orange-200 hover:bg-orange-600 active:scale-[0.98]'
              }`}
            >
              {addedBanner ? (
                <>
                  <Check className="h-5 w-5" /> Added to Cart!
                </>
              ) : (
                <>
                  <ShoppingCart className="h-5 w-5" />
                  {outOfStock
                    ? 'Out of Stock'
                    : inCartQty > 0
                    ? `Add More (${inCartQty} in Cart)`
                    : 'Add to Cart'}
                </>
              )}
            </button>

            <button
              onClick={handleWishlist}
              aria-label="Save to wishlist"
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition ${
                isWishlisted
                  ? 'border-pink-500 bg-pink-50 text-pink-600'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-pink-300 hover:text-pink-500'
              }`}
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {addedBanner && (
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Added to your cart!
              </span>
              <Link to="/cart" className="underline">
                View Cart
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Related Toys */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            More {product.category_name} Toys
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ToyCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
