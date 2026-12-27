import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Gift,
  Heart,
  LogOut,
  Menu,
  Moon,
  Phone,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-xl text-sm font-bold transition ${
      isActive
        ? 'bg-orange-50 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400'
        : 'text-slate-700 hover:bg-orange-50 hover:text-orange-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-orange-400'
    }`;

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      {/* Top Utility Bar (solid vibrant orange, matching reference layout) */}
      <div className="bg-orange-500 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs font-bold">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-orange-500">
                <Phone className="h-3.5 w-3.5" />
              </span>
              <a href="tel:+919876543210" className="hover:underline">
                +91 98765 43210
              </a>
            </span>
            <span className="hidden items-center gap-1.5 sm:flex">
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              Free Delivery above ₹999
            </span>
            <span className="hidden items-center gap-1.5 md:flex">
              <Gift className="h-3.5 w-3.5 text-amber-200" />
              Gift Wrap Available (₹49)
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/account" className="hidden hover:underline sm:inline">
              Track Order
            </Link>
            {user ? (
              <Link
                to="/account"
                className="rounded-lg bg-white px-3 py-1 text-xs font-extrabold text-orange-600 shadow-sm hover:bg-amber-50"
              >
                Hi, {user.name.split(' ')[0]}
              </Link>
            ) : (
              <Link
                to="/auth"
                className="rounded-lg bg-white px-3 py-1 text-xs font-extrabold text-orange-600 shadow-sm hover:bg-amber-50"
              >
                Sign In / Join
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Navigation Menu */}
      <div className="border-b border-orange-100 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 font-display text-xl font-bold text-white shadow-md shadow-orange-200 dark:shadow-none">
              W
            </div>
            <div>
              <span className="font-display block text-xl font-bold leading-none text-slate-900 dark:text-white">
                Wonder<span className="text-orange-500">Toy</span>
              </span>
              <span className="block text-[10px] font-extrabold tracking-widest text-cyan-600 dark:text-cyan-400">
                PLAY • LEARN • GROW
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              All Toys
            </NavLink>
            <NavLink
              to="/products?category=building-blocks"
              className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-orange-50 hover:text-orange-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Blocks
            </NavLink>
            <NavLink
              to="/products?category=stem-learning"
              className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-orange-50 hover:text-orange-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              STEM Kits
            </NavLink>
            <NavLink
              to="/products?category=plush-soft-toys"
              className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-orange-50 hover:text-orange-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Plush Toys
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                <span className="inline-flex items-center gap-1 text-indigo-600">
                  <ShieldCheck className="h-4 w-4" />
                  Admin Panel
                </span>
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle Light/Dark Mode"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 transition hover:bg-orange-50 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user && (
              <Link
                to="/account?tab=wishlist"
                title="Wishlist"
                className="hidden rounded-xl p-2 text-slate-600 hover:bg-pink-50 hover:text-pink-600 sm:inline-flex"
              >
                <Heart className="h-5 w-5" />
              </Link>
            )}

            <Link
              to="/cart"
              className="relative inline-flex items-center gap-2 rounded-2xl bg-orange-50 px-3.5 py-2 text-sm font-extrabold text-orange-700 transition hover:bg-orange-100"
            >
              <ShoppingCart className="h-4 w-4 text-orange-500" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <span
                  key={itemCount}
                  className="animate-cart-pop flex h-5 min-w-[20px] items-center justify-center rounded-full bg-orange-500 px-1.5 text-xs font-bold text-white"
                >
                  {itemCount}
                </span>
              )}
            </Link>

            {user && (
              <div className="hidden items-center gap-1.5 md:flex">
                <Link
                  to="/account"
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 hover:border-orange-300 hover:bg-orange-50"
                >
                  <User className="h-4 w-4 text-orange-500" />
                  <span>Account</span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Log out"
                  className="rounded-xl p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-xl bg-orange-500 p-2 text-white md:hidden"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-900 md:hidden">
            <div className="flex flex-col gap-2">
              <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 font-bold text-slate-700 hover:bg-orange-50 dark:text-slate-200 dark:hover:bg-slate-800">
                Home
              </Link>
              <Link to="/products" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 font-bold text-slate-700 hover:bg-orange-50 dark:text-slate-200 dark:hover:bg-slate-800">
                All Toys
              </Link>
              <Link to="/cart" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 font-bold text-slate-700 hover:bg-orange-50 dark:text-slate-200 dark:hover:bg-slate-800">
                Cart ({itemCount})
              </Link>
              {user ? (
                <>
                  <Link to="/account" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 font-bold text-slate-700 hover:bg-orange-50">
                    My Account &amp; Orders
                  </Link>
                  {user.role === 'admin' && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 font-bold text-indigo-600 hover:bg-indigo-50">
                      Admin Panel
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="rounded-xl px-3 py-2 text-left font-bold text-rose-600 hover:bg-rose-50"
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 rounded-xl bg-orange-500 px-4 py-2.5 text-center font-bold text-white"
                >
                  Login / Sign Up
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
