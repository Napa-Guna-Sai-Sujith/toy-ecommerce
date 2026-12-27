import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Heart, LocateFixed, MapPin, Package, Plus, Star, Trash2 } from 'lucide-react';
import { apiRequest, formatINR } from '../lib/api';
import { fetchLiveLocationAddress } from '../lib/location';
import { useAuth } from '../context/AuthContext';
import ToyCard from '../components/ToyCard';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/States';

const STATUS_COLORS = {
  Placed: 'bg-sky-100 text-sky-700',
  Packed: 'bg-indigo-100 text-indigo-700',
  Shipped: 'bg-amber-100 text-amber-800',
  Delivered: 'bg-emerald-100 text-emerald-700',
  Cancelled: 'bg-rose-100 text-rose-700',
};

export default function AccountPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'orders';

  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [labelType, setLabelType] = useState('Home');
  const [customLabel, setCustomLabel] = useState('');
  const [locating, setLocating] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    full_name: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    latitude: null,
    longitude: null,
    is_default: true,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [authLoading, user, navigate]);

  const loadAccountData = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [ordRes, addrRes, wishRes] = await Promise.all([
        apiRequest('/account/orders'),
        apiRequest('/account/addresses'),
        apiRequest('/account/wishlist'),
      ]);
      setOrders(ordRes.orders || []);
      setAddresses(addrRes.addresses || []);
      setWishlist(wishRes.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load account data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccountData();
  }, [user?.id]);

  const handleUseLiveLocation = async () => {
    setError('');
    setLocating(true);
    try {
      const loc = await fetchLiveLocationAddress();
      setAddrForm((prev) => ({
        ...prev,
        line1: loc.line1 || prev.line1,
        line2: loc.line2 || prev.line2,
        city: loc.city || prev.city,
        state: loc.state || prev.state,
        pincode: loc.pincode || prev.pincode,
        latitude: loc.latitude,
        longitude: loc.longitude,
      }));
    } catch (err) {
      setError(err.message || 'Could not detect live location');
    } finally {
      setLocating(false);
    }
  };

  const handleSetDefaultAddress = async (id) => {
    try {
      await apiRequest(`/account/addresses/${id}/default`, { method: 'PATCH' });
      loadAccountData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const finalLabel = labelType === 'Other' ? customLabel.trim() || 'Other' : labelType;
      await apiRequest('/account/addresses', {
        method: 'POST',
        body: JSON.stringify({ ...addrForm, label: finalLabel }),
      });
      setShowAddrForm(false);
      setLabelType('Home');
      setCustomLabel('');
      setAddrForm({
        label: 'Home',
        full_name: '',
        phone: '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        pincode: '',
        is_default: false,
      });
      loadAccountData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await apiRequest(`/account/addresses/${id}`, { method: 'DELETE' });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveWishlist = async (productId) => {
    try {
      await apiRequest(`/account/wishlist/${productId}`, { method: 'DELETE' });
      setWishlist((prev) => prev.filter((p) => p.id !== productId));
    } catch {
      // ignore
    }
  };

  if (authLoading || !user) return <LoadingSpinner />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-3xl bg-gradient-to-r from-orange-500 to-amber-500 p-6 text-white shadow-md">
        <h1 className="font-display text-3xl font-bold">Hello, {user.name}!</h1>
        <p className="mt-1 text-sm text-orange-50">{user.email}</p>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
          { id: 'addresses', label: `Saved Addresses (${addresses.length})`, icon: MapPin },
          { id: 'wishlist', label: `Wishlist (${wishlist.length})`, icon: Heart },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSearchParams({ tab: t.id })}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold transition ${
              activeTab === t.id
                ? 'bg-orange-500 text-white shadow'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-orange-50'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        <ErrorBanner message={error} onRetry={loadAccountData} />
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : activeTab === 'orders' ? (
        orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="When you place an order, you can track its status right here."
            action={
              <Link
                to="/products"
                className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white"
              >
                Shop Toys
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <Link
                      to={`/order-confirmation/${order.order_number}`}
                      className="font-display text-lg font-bold text-orange-600 hover:underline"
                    >
                      {order.order_number}
                    </Link>
                    <p className="text-xs text-slate-500">
                      Placed on {new Date(order.created_at).toLocaleDateString('en-IN')} •{' '}
                      {order.payment_method.toUpperCase()} ({order.payment_status})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                        STATUS_COLORS[order.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {order.status}
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {formatINR(order.total_amount)}
                    </span>
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-sm text-slate-600">
                  {(order.items || []).map((it) => (
                    <div key={it.id} className="flex justify-between">
                      <span>
                        {it.product_name} × {it.quantity}
                      </span>
                      <span className="font-bold text-slate-800">{formatINR(it.line_total)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'addresses' ? (
        <div>
          <button
            onClick={() => setShowAddrForm(!showAddrForm)}
            className="mb-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" /> Add New Address
          </button>

          {showAddrForm && (
            <form
              onSubmit={handleAddAddress}
              className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                <span className="text-sm font-extrabold text-slate-800 dark:text-white">
                  New Delivery Address
                </span>
                <button
                  type="button"
                  onClick={handleUseLiveLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-50 px-3 py-1.5 text-xs font-extrabold text-cyan-700 hover:bg-cyan-100 disabled:opacity-60"
                >
                  <LocateFixed className={`h-3.5 w-3.5 ${locating ? 'animate-spin' : ''}`} />
                  {locating ? 'Detecting...' : 'Use Live Location'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300">Label:</span>
                {['Home', 'Work', 'Other'].map((lbl) => (
                  <button
                    type="button"
                    key={lbl}
                    onClick={() => {
                      setLabelType(lbl);
                      setAddrForm({ ...addrForm, label: lbl === 'Other' ? customLabel || 'Other' : lbl });
                    }}
                    className={`rounded-lg px-3 py-1 text-xs font-extrabold ${
                      labelType === lbl
                        ? 'bg-orange-500 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
                {labelType === 'Other' && (
                  <input
                    required
                    placeholder="Enter name (e.g. Grandma's)"
                    value={customLabel}
                    onChange={(e) => {
                      setCustomLabel(e.target.value);
                      setAddrForm({ ...addrForm, label: e.target.value });
                    }}
                    className="rounded-lg border border-orange-300 px-2.5 py-1 text-xs font-semibold outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                )}
              </div>
              <input
                required
                placeholder="Full Name"
                value={addrForm.full_name}
                onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Phone"
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Pincode"
                value={addrForm.pincode}
                onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Address Line 1"
                value={addrForm.line1}
                onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-extrabold text-white sm:col-span-2"
              >
                Save Address
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <EmptyState title="No saved addresses" description="Save an address for faster checkout." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`flex items-start justify-between rounded-2xl border bg-white p-5 shadow-sm dark:bg-slate-900 ${
                    addr.is_default
                      ? 'border-orange-400 dark:border-orange-500'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="text-sm">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-extrabold text-orange-600">
                        {addr.label}
                      </span>
                      {addr.is_default && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700">
                          <Star className="h-3 w-3 fill-current" /> Default
                        </span>
                      )}
                    </div>
                    <p className="mt-2 font-bold text-slate-900 dark:text-white">{addr.full_name}</p>
                    <p className="text-slate-600 dark:text-slate-300">
                      {addr.line1}, {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Phone: {addr.phone}</p>
                    {!addr.is_default && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        className="mt-2 text-xs font-extrabold text-orange-600 hover:underline"
                      >
                        Set as Default
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete address"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : wishlist.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Tap the heart icon on any toy to save it for later."
          action={
            <Link
              to="/products"
              className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white"
            >
              Browse Toys
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {wishlist.map((product) => (
            <ToyCard
              key={product.id}
              product={product}
              isWishlisted={true}
              onToggleWishlist={handleRemoveWishlist}
            />
          ))}
        </div>
      )}
    </div>
  );
}
