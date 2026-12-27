import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Gift, Package } from 'lucide-react';
import { apiRequest, formatINR } from '../lib/api';
import { ErrorBanner, LoadingSpinner } from '../components/States';

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest(`/orders/${orderNumber}`)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err.message || 'Order not found'))
      .finally(() => setLoading(false));
  }, [orderNumber]);

  if (loading) return <LoadingSpinner message="Loading your order..." />;
  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorBanner message={error || 'Order not found'} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold text-slate-900">
            Thank You for Your Order!
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Order ID: <span className="font-extrabold text-orange-600">{order.order_number}</span>
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-extrabold">
            <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-700">
              Status: {order.status}
            </span>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800">
              Payment: {order.payment_method.toUpperCase()} ({order.payment_status})
            </span>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
            <Package className="h-5 w-5 text-orange-500" /> Items Ordered
          </h2>
          <div className="mt-3 space-y-2.5 text-sm">
            {(order.items || []).map((item) => (
              <div key={item.id} className="flex justify-between">
                <span className="text-slate-700">
                  {item.product_name} × {item.quantity}
                </span>
                <span className="font-bold text-slate-900">{formatINR(item.line_total)}</span>
              </div>
            ))}
          </div>

          {order.gift_wrap && (
            <div className="mt-4 rounded-2xl bg-pink-50 p-3 text-xs text-pink-800">
              <p className="flex items-center gap-1.5 font-extrabold">
                <Gift className="h-4 w-4" /> Gift Wrap Included ({formatINR(order.gift_wrap_fee)})
              </p>
              {order.gift_message && <p className="mt-1">Note: &ldquo;{order.gift_message}&rdquo;</p>}
            </div>
          )}

          <div className="mt-4 space-y-1 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span>{Number(order.shipping_fee) === 0 ? 'FREE' : formatINR(order.shipping_fee)}</span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-slate-900">
              <span>Total Amount</span>
              <span>{formatINR(order.total_amount)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/products"
            className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-extrabold text-white hover:bg-orange-600"
          >
            Continue Shopping
          </Link>
          <Link
            to="/account"
            className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-extrabold text-slate-700 hover:bg-slate-50"
          >
            View Order History
          </Link>
        </div>
      </div>
    </div>
  );
}
