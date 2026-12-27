import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Heart, Minus, Plus, ShoppingCart } from 'lucide-react';
import { formatINR, resolveImageUrl } from '../lib/api';
import { useCart } from '../context/CartContext';

export default function ToyCard({ product, isWishlisted = false, onToggleWishlist }) {
  const { items, addItem, updateQuantity } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const cartItem = items.find((i) => i.productId === product.id);
  const inCartQty = cartItem ? cartItem.quantity : 0;

  const image = Array.isArray(product.images) ? product.images[0] : product.image;
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  const handleAdd = () => {
    addItem(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-100/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:shadow-none">
      <div className="relative aspect-[4/3] overflow-hidden bg-amber-50">
        <Link to={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={resolveImageUrl(image)}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-sky-700 shadow-sm">
            {product.age_group}
          </span>
          {product.is_new_arrival && (
            <span className="rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm">
              NEW
            </span>
          )}
          {inCartQty > 0 && (
            <span className="animate-cart-pop rounded-full bg-orange-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm">
              {inCartQty} in cart
            </span>
          )}
        </div>

        {onToggleWishlist && (
          <button
            onClick={() => onToggleWishlist(product.id)}
            aria-label="Toggle wishlist"
            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition ${
              isWishlisted
                ? 'bg-pink-500 text-white'
                : 'bg-white/90 text-slate-500 hover:bg-pink-50 hover:text-pink-500'
            }`}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
        )}

        {outOfStock && (
          <div className="absolute inset-x-0 bottom-0 bg-slate-900/75 py-1.5 text-center text-xs font-bold text-white">
            Out of Stock
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-orange-500">
          {product.category_name}
        </span>
        <Link
          to={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 font-display text-base font-bold text-slate-900 hover:text-orange-600 dark:text-white dark:hover:text-orange-400"
        >
          {product.name}
        </Link>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-extrabold text-slate-900 dark:text-white">
            {formatINR(product.price)}
          </span>
          {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
            <span className="text-xs font-semibold text-slate-400 line-through">
              {formatINR(product.compare_at_price)}
            </span>
          )}
        </div>

        {lowStock && (
          <p className="mt-1 text-xs font-bold text-amber-600">
            Only {product.stock} left in stock!
          </p>
        )}

        <div className="mt-auto pt-3">
          {outOfStock ? (
            <button
              disabled
              className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-extrabold text-slate-400 dark:bg-slate-800"
            >
              Out of Stock
            </button>
          ) : inCartQty > 0 ? (
            <div className="flex items-center gap-2">
              <div className="flex flex-1 items-center justify-between rounded-2xl border-2 border-orange-500 bg-orange-50 px-2 py-1.5 dark:bg-orange-500/15">
                <button
                  onClick={() => updateQuantity(product.id, inCartQty - 1)}
                  aria-label="Decrease cart quantity"
                  className="flex h-7 w-7 items-center justify-center rounded-xl bg-white text-orange-600 shadow-sm hover:bg-orange-100 dark:bg-slate-800 dark:text-orange-400"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-extrabold text-orange-700 dark:text-orange-300">
                  {justAdded ? 'Added! ' : ''}In Cart: {inCartQty}
                </span>
                <button
                  onClick={() => {
                    if (inCartQty < product.stock) handleAdd();
                  }}
                  disabled={inCartQty >= product.stock}
                  aria-label="Increase cart quantity"
                  className="flex h-7 w-7 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm hover:bg-orange-600 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={handleAdd}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold transition ${
                justAdded
                  ? 'animate-cart-pop bg-emerald-500 text-white shadow-md shadow-emerald-200'
                  : 'bg-orange-500 text-white shadow-sm shadow-orange-200 hover:bg-orange-600 active:scale-[0.97]'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-4 w-4" /> Added to Cart!
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" /> Add to Cart
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
