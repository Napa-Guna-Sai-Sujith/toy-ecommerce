import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  FolderTree,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest, formatINR, resolveImageUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner, LoadingSpinner } from '../components/States';

const ORDER_STATUSES = ['Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const AGE_GROUPS = ['0-2 yrs', '3-5 yrs', '6-8 yrs', '9-12 yrs', '12+ yrs'];

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Product form
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    category_id: '',
    description: '',
    price: '',
    compare_at_price: '',
    age_group: '3-5 yrs',
    safety_note: 'Non-toxic child-safe materials.',
    stock: '10',
    imageUrl: '',
    is_featured: false,
    is_new_arrival: true,
  });
  const [uploading, setUploading] = useState(false);

  // Category form
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    image_url: '',
    badge_color: '#FF6B35',
  });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, prodRes, catRes, ordRes] = await Promise.all([
        apiRequest('/admin/dashboard'),
        apiRequest('/admin/products'),
        apiRequest('/admin/categories'),
        apiRequest('/admin/orders'),
      ]);
      setDashboard(dashRes);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
      setOrders(ordRes.orders || []);
      if (catRes.categories?.[0] && !productForm.category_id) {
        setProductForm((prev) => ({ ...prev, category_id: String(catRes.categories[0].id) }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user?.role, authLoading]);

  if (authLoading) return <LoadingSpinner />;
  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-slate-900">Admin Access Only</h1>
        <p className="mt-2 text-sm text-slate-600">
          Please log in with an administrator account to manage toys, categories, and orders.
        </p>
        <Link
          to="/auth"
          className="mt-5 inline-block rounded-xl bg-orange-500 px-6 py-3 text-sm font-extrabold text-white"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest('/admin/upload', { method: 'POST', body: fd });
      setProductForm((prev) => ({ ...prev, imageUrl: res.url }));
    } catch (err) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        category_id: Number(productForm.category_id),
        name: productForm.name,
        description: productForm.description,
        price: Number(productForm.price),
        compare_at_price: productForm.compare_at_price ? Number(productForm.compare_at_price) : null,
        age_group: productForm.age_group,
        safety_note: productForm.safety_note,
        stock: Number(productForm.stock),
        images: [productForm.imageUrl || 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=800&q=80'],
        is_featured: productForm.is_featured,
        is_new_arrival: productForm.is_new_arrival,
      };
      if (editingProductId) {
        await apiRequest(`/admin/products/${editingProductId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setEditingProductId(null);
      setProductForm({
        name: '',
        category_id: categories[0] ? String(categories[0].id) : '',
        description: '',
        price: '',
        compare_at_price: '',
        age_group: '3-5 yrs',
        safety_note: 'Non-toxic child-safe materials.',
        stock: '10',
        imageUrl: '',
        is_featured: false,
        is_new_arrival: true,
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditProduct = (p) => {
    setEditingProductId(p.id);
    setProductForm({
      name: p.name,
      category_id: String(p.category_id),
      description: p.description,
      price: String(p.price),
      compare_at_price: p.compare_at_price ? String(p.compare_at_price) : '',
      age_group: p.age_group,
      safety_note: p.safety_note,
      stock: String(p.stock),
      imageUrl: Array.isArray(p.images) ? p.images[0] || '' : '',
      is_featured: p.is_featured,
      is_new_arrival: p.is_new_arrival,
    });
    setTab('products');
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm('Delete this toy?')) return;
    try {
      await apiRequest(`/admin/products/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/categories', {
        method: 'POST',
        body: JSON.stringify(catForm),
      });
      setCatForm({ name: '', description: '', image_url: '', badge_color: '#FF6B35' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await apiRequest(`/admin/categories/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    try {
      await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-slate-900 p-6 text-white">
        <div>
          <h1 className="font-display text-3xl font-bold">Admin Control Panel</h1>
          <p className="text-sm text-slate-300">Manage toys, categories, stock, and customer orders</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
            { id: 'products', label: 'Products', icon: Package },
            { id: 'categories', label: 'Categories', icon: FolderTree },
            { id: 'orders', label: 'Orders', icon: ShoppingBag },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                tab === t.id ? 'bg-orange-500 text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <ErrorBanner message={error} onRetry={loadAll} />
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'dashboard' && dashboard ? (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-extrabold uppercase text-slate-500">Total Orders</p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {dashboard.totalOrders}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-extrabold uppercase text-slate-500">Total Revenue</p>
              <p className="mt-2 font-display text-3xl font-bold text-emerald-600">
                {formatINR(dashboard.totalRevenue)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-extrabold uppercase text-slate-500">Total Toys</p>
              <p className="mt-2 font-display text-3xl font-bold text-orange-600">
                {dashboard.totalProducts}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-amber-900">
              <AlertTriangle className="h-5 w-5 text-amber-600" /> Low-Stock Items (≤ 5 left)
            </h2>
            {dashboard.lowStockItems.length === 0 ? (
              <p className="mt-2 text-sm text-amber-800">All toys have healthy stock levels.</p>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {dashboard.lowStockItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-white px-4 py-2.5 text-sm shadow-sm"
                  >
                    <span className="font-bold text-slate-800">{item.name}</span>
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-extrabold text-rose-700">
                      {item.stock} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab === 'products' ? (
        <div className="mt-6 grid gap-8 lg:grid-cols-3">
          <form
            onSubmit={handleSaveProduct}
            className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="font-display text-xl font-bold text-slate-900">
              {editingProductId ? 'Edit Toy' : 'Add New Toy'}
            </h2>
            <input
              required
              placeholder="Toy Name"
              value={productForm.name}
              onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              required
              value={productForm.category_id}
              onChange={(e) => setProductForm({ ...productForm, category_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="number"
                placeholder="Price (₹)"
                value={productForm.price}
                onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                min="0"
                placeholder="Stock"
                value={productForm.stock}
                onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <select
              value={productForm.age_group}
              onChange={(e) => setProductForm({ ...productForm, age_group: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {AGE_GROUPS.map((a) => (
                <option key={a} value={a}>
                  Age: {a}
                </option>
              ))}
            </select>
            <textarea
              required
              rows={3}
              placeholder="Description"
              value={productForm.description}
              onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Safety Note"
              value={productForm.safety_note}
              onChange={(e) => setProductForm({ ...productForm, safety_note: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <div className="space-y-2">
              <input
                placeholder="Image URL (or upload below)"
                value={productForm.imageUrl}
                onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-orange-300 bg-orange-50 py-2 text-xs font-extrabold text-orange-600">
                <Upload className="h-4 w-4" />
                {uploading ? 'Uploading...' : 'Upload Toy Image'}
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
            <div className="flex gap-4 text-xs font-bold">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={productForm.is_featured}
                  onChange={(e) => setProductForm({ ...productForm, is_featured: e.target.checked })}
                />
                Featured
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={productForm.is_new_arrival}
                  onChange={(e) => setProductForm({ ...productForm, is_new_arrival: e.target.checked })}
                />
                New Arrival
              </label>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-extrabold text-white hover:bg-orange-600"
            >
              {editingProductId ? 'Update Toy' : 'Add Toy'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {products.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={resolveImageUrl(Array.isArray(p.images) ? p.images[0] : '')}
                    alt={p.name}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                  <div>
                    <p className="font-bold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">
                      {p.category_name} • {formatINR(p.price)} • Stock: {p.stock}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditProduct(p)}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-orange-100"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteProduct(p.id)}
                    className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'categories' ? (
        <div className="mt-6 grid gap-8 lg:grid-cols-3">
          <form
            onSubmit={handleCreateCategory}
            className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="flex items-center gap-1.5 font-display text-xl font-bold">
              <Plus className="h-5 w-5 text-orange-500" /> Add Category
            </h2>
            <input
              required
              placeholder="Category Name"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Description"
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              placeholder="Image URL"
              value={catForm.image_url}
              onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-extrabold text-white"
            >
              Create Category
            </button>
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <p className="font-bold text-slate-900">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.product_count} toys</p>
                </div>
                <button
                  onClick={() => handleDeleteCategory(c.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="font-display text-lg font-bold text-slate-900">
                  {o.order_number} — {formatINR(o.total_amount)}
                </p>
                <p className="text-xs text-slate-500">
                  {o.customer_name} ({o.customer_email}) • {o.payment_method.toUpperCase()} ({o.payment_status})
                </p>
              </div>
              <select
                value={o.status}
                onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
