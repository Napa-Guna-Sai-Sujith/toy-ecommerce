import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CreditCard, Gift, Lock, MapPin, Truck } from 'lucide-react';
import { apiRequest, formatINR } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { EmptyState, ErrorBanner } from '../components/States';

export default function CheckoutPage() {
  const { user, loading: authLoading } = useAuth();
  const { items, clearCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth?redirect=/checkout', { replace: true });
    }
  }, [authLoading, user, navigate]);

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [address, setAddress] = useState({
    full_name: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('razorpay');

  const [quote, setQuote] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setCustomerEmail((prev) => prev || user.email);
      apiRequest('/account/addresses')
        .then((res) => {
          const list = res.addresses || [];
          setSavedAddresses(list);
          if (list[0]) {
            setAddress({
              full_name: list[0].full_name,
              phone: list[0].phone,
              line1: list[0].line1,
              line2: list[0].line2 || '',
              city: list[0].city,
              state: list[0].state,
              pincode: list[0].pincode,
            });
          }
        })
        .catch(() => {});
    }
  }, [user]);

  // Fetch authoritative server-side totals whenever items or giftWrap change
  useEffect(() => {
    if (items.length === 0) return;
    apiRequest('/orders/quote', {
      method: 'POST',
      body: JSON.stringify({
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        giftWrap,
      }),
    })
      .then((res) => setQuote(res))
      .catch((err) => setError(err.message));
  }, [items, giftWrap]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="No items to checkout"
          description="Add some toys to your cart first."
          action={
            <Link
              to="/products"
              className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-extrabold text-white"
            >
              Browse Toys
            </Link>
          }
        />
      </div>
    );
  }

  const buildPayload = () => ({
    items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    giftWrap,
    giftMessage: giftWrap ? giftMessage : '',
    customerEmail,
    shippingAddress: address,
  });

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = buildPayload();

      if (paymentMethod === 'cod') {
        const res = await apiRequest('/orders/cod', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        clearCart();
        navigate(`/order-confirmation/${res.order.order_number}`);
        return;
      }

      // Razorpay Standard Checkout Flow
      if (!window.Razorpay) {
        throw new Error('Razorpay Checkout script failed to load. Please refresh and try again.');
      }

      const orderRes = await apiRequest('/create-order', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID;
      if (!keyId) {
        throw new Error('VITE_RAZORPAY_KEY_ID is missing in client environment.');
      }

      const options = {
        key: keyId,
        amount: orderRes.amount,
        currency: orderRes.currency,
        name: 'WonderToy Store',
        description: 'Toy Store Order Payment (Test Mode)',
        order_id: orderRes.order_id,
        prefill: {
          name: address.full_name,
          email: customerEmail,
          contact: address.phone,
        },
        theme: { color: '#F97316' },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            setError('Payment cancelled. You can retry or switch to Cash on Delivery.');
          },
        },
        handler: async (response) => {
          try {
            const verifyRes = await apiRequest('/verify-payment', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            clearCart();
            navigate(`/order-confirmation/${verifyRes.order.order_number}`);
          } catch (err) {
            setError(err.message || 'Payment verification failed');
            setSubmitting(false);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setSubmitting(false);
        setError(resp?.error?.description || 'Payment failed. Please try again.');
      });
      rzp.open();
    } catch (err) {
      setError(err.message || 'Checkout failed');
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Checkout</h1>
      <div className="mt-4">
        <ErrorBanner message={error} />
      </div>

      <form onSubmit={handleCheckout} className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Saved Addresses Quick Picker */}
          {savedAddresses.length > 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                <MapPin className="h-5 w-5 text-orange-500" /> Saved Addresses
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {savedAddresses.map((addr) => (
                  <button
                    type="button"
                    key={addr.id}
                    onClick={() =>
                      setAddress({
                        full_name: addr.full_name,
                        phone: addr.phone,
                        line1: addr.line1,
                        line2: addr.line2 || '',
                        city: addr.city,
                        state: addr.state,
                        pincode: addr.pincode,
                      })
                    }
                    className="rounded-2xl border border-slate-200 p-3 text-left text-xs hover:border-orange-400 hover:bg-orange-50/50"
                  >
                    <span className="font-extrabold text-orange-600">{addr.label}</span>
                    <p className="mt-1 font-bold text-slate-800">{addr.full_name}</p>
                    <p className="text-slate-600">
                      {addr.line1}, {addr.city} - {addr.pincode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Delivery Address Form */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Delivery Details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-extrabold text-slate-600">Full Name *</label>
                <input
                  required
                  value={address.full_name}
                  onChange={(e) => setAddress({ ...address, full_name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-600">Email *</label>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-600">Phone Number *</label>
                <input
                  required
                  value={address.phone}
                  onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-600">Pincode *</label>
                <input
                  required
                  value={address.pincode}
                  onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-extrabold text-slate-600">Address Line 1 *</label>
                <input
                  required
                  value={address.line1}
                  onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                  placeholder="House/Flat no., Building, Street"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-extrabold text-slate-600">Landmark / Line 2</label>
                <input
                  value={address.line2}
                  onChange={(e) => setAddress({ ...address, line2: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-600">City *</label>
                <input
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-600">State *</label>
                <input
                  required
                  value={address.state}
                  onChange={(e) => setAddress({ ...address, state: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>
            </div>
          </div>

          {/* Gift Wrap Option */}
          <div className="rounded-3xl border border-pink-200 bg-pink-50/50 p-6">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-500 text-white">
                  <Gift className="h-5 w-5" />
                </div>
                <div>
                  <span className="font-display text-lg font-bold text-slate-900">
                    Add Playful Gift Wrap (+₹49)
                  </span>
                  <p className="text-xs text-slate-600">
                    Includes colorful wrapping paper, ribbon, and a printed gift card.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={(e) => setGiftWrap(e.target.checked)}
                className="h-5 w-5 accent-pink-500"
              />
            </label>
            {giftWrap && (
              <textarea
                rows={2}
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                placeholder="Write a birthday or gift note (optional)..."
                className="mt-4 w-full rounded-xl border border-pink-200 bg-white p-3 text-sm outline-none focus:border-pink-400"
              />
            )}
          </div>

          {/* Payment Method */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Payment Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition ${
                  paymentMethod === 'razorpay'
                    ? 'border-orange-500 bg-orange-50/50'
                    : 'border-slate-200'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="mt-1 accent-orange-500"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                    <CreditCard className="h-4 w-4 text-orange-500" /> Razorpay (Test Mode)
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    UPI, Cards, Netbanking &amp; Wallets
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition ${
                  paymentMethod === 'cod'
                    ? 'border-orange-500 bg-orange-50/50'
                    : 'border-slate-200'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-orange-500"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                    <Truck className="h-4 w-4 text-emerald-600" /> Cash on Delivery
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Pay in cash when your toys arrive
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Server-Calculated Order Summary */}
        <div className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Order Summary</h2>
          <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4 text-sm">
            {items.map((item) => (
              <div key={item.productId} className="flex justify-between gap-2">
                <span className="text-slate-600">
                  {item.name} × {item.quantity}
                </span>
                <span className="font-bold text-slate-900">
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {quote && (
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-bold">{formatINR(quote.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-bold">
                  {quote.shippingFee === 0 ? (
                    <span className="text-emerald-600">FREE</span>
                  ) : (
                    formatINR(quote.shippingFee)
                  )}
                </span>
              </div>
              {quote.giftWrapFee > 0 && (
                <div className="flex justify-between text-pink-600">
                  <span>Gift Wrap</span>
                  <span className="font-bold">{formatINR(quote.giftWrapFee)}</span>
                </div>
              )}
              <div className="border-t border-slate-100 pt-3 flex justify-between text-lg font-extrabold text-slate-900">
                <span>Total (Server Verified)</span>
                <span>{formatINR(quote.totalAmount)}</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? 'Processing...'
              : paymentMethod === 'razorpay'
              ? `Pay ${quote ? formatINR(quote.totalAmount) : ''} with Razorpay`
              : `Place COD Order (${quote ? formatINR(quote.totalAmount) : ''})`}
          </button>
        </div>
      </form>
    </div>
  );
}
