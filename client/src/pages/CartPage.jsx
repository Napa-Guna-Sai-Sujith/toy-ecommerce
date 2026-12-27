import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatINR, resolveImageUrl } from '../lib/api';
import { EmptyState } from '../components/States';

export default function CartPage() {
  const { user } = useAuth();
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const shippingPreview = subtotal >= 999 || subtotal === 0 ? 0 : 79;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Your toy cart is empty!"
          description="Looks like you haven't added any toys yet. Explore our playful collection."
          action={
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-extrabold text-white hover:bg-orange-600"
            >
              <ShoppingBag className="h-4 w-4" /> Start Shopping
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Shopping Cart</h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => (
            <div
              key={item.productId}
              className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <Link to={`/products/${item.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-amber-50">
                <img
                  src={resolveImageUrl(item.image)}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="min-w-[180px] flex-1">
                <Link
                  to={`/products/${item.slug}`}
                  className="font-display text-lg font-bold text-slate-900 hover:text-orange-600 dark:text-white dark:hover:text-orange-400"
                >
                  {item.name}
                </Link>
                {item.ageGroup && (
                  <p className="text-xs font-bold text-sky-600 dark:text-sky-400">Age: {item.ageGroup}</p>
                )}
                <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                  {formatINR(item.price)}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                  <button
                    onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    className="p-2 text-slate-600 hover:text-orange-600 dark:text-slate-300"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[28px] text-center text-sm font-extrabold">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    className="p-2 text-slate-600 hover:text-orange-600 dark:text-slate-300"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  onClick={() => removeItem(item.productId)}
                  className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Order Summary</h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Subtotal</span>
              <span className="font-bold text-slate-900 dark:text-white">{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Estimated Shipping</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {shippingPreview === 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400">FREE</span>
                ) : (
                  formatINR(shippingPreview)
                )}
              </span>
            </div>
            {subtotal < 999 && (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                Add {formatINR(999 - subtotal)} more for FREE shipping!
              </p>
            )}
            <div className="border-t border-slate-100 pt-3 flex justify-between text-base font-extrabold text-slate-900 dark:border-slate-800 dark:text-white">
              <span>Total</span>
              <span>{formatINR(subtotal + shippingPreview)}</span>
            </div>
          </div>

          <Link
            to={user ? '/checkout' : '/auth?redirect=/checkout'}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 dark:shadow-none"
          >
            {user ? 'Proceed to Checkout' : 'Sign In / Sign Up to Checkout'} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
