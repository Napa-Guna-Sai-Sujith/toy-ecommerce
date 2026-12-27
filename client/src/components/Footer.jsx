import { Link } from 'react-router-dom';
import { ArrowUp, Gift, Headphones, MessageCircle, ShieldCheck, Truck } from 'lucide-react';

export default function Footer() {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <>
      <footer className="mt-16 bg-[#1D1D1D] text-slate-300">
        {/* Top Support Strip */}
        <div className="border-b border-orange-500/30">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-500/15 text-orange-400">
                <Headphones className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Need Toy Gift Advice?</p>
                <p className="text-base font-extrabold text-white">+91 98765 43210</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-amber-300">
                <ShieldCheck className="h-4 w-4" /> EN71 Child-Safe Toys
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-cyan-300">
                <Truck className="h-4 w-4" /> Free Shipping ₹999+
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-pink-300">
                <Gift className="h-4 w-4" /> Gift Wrap ₹49
              </span>
            </div>
          </div>
        </div>

        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 font-display text-lg font-bold text-white">
                W
              </div>
              <span className="font-display text-xl font-bold text-white">
                Wonder<span className="text-orange-400">Toy</span>
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Bright, safe, and educational toys curated for curious kids across India.
              Every toy is tested for quality and packed with care.
            </p>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-white">Shop by Category</h4>
            <div className="mt-1.5 mb-3 h-0.5 w-10 bg-orange-500" />
            <ul className="space-y-2 text-sm">
              <li><Link to="/products?category=building-blocks" className="hover:text-orange-400">› Building &amp; Blocks</Link></li>
              <li><Link to="/products?category=stem-learning" className="hover:text-orange-400">› STEM &amp; Learning</Link></li>
              <li><Link to="/products?category=plush-soft-toys" className="hover:text-orange-400">› Plush &amp; Soft Toys</Link></li>
              <li><Link to="/products?category=rc-vehicles" className="hover:text-orange-400">› RC &amp; Vehicles</Link></li>
              <li><Link to="/products?category=arts-crafts" className="hover:text-orange-400">› Arts &amp; Crafts</Link></li>
              <li><Link to="/products?category=board-games-puzzles" className="hover:text-orange-400">› Board Games &amp; Puzzles</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-white">Quick Links</h4>
            <div className="mt-1.5 mb-3 h-0.5 w-10 bg-orange-500" />
            <ul className="space-y-2 text-sm">
              <li><Link to="/products" className="hover:text-orange-400">› Browse All Toys</Link></li>
              <li><Link to="/account" className="hover:text-orange-400">› Track My Order</Link></li>
              <li><Link to="/account?tab=wishlist" className="hover:text-orange-400">› My Wishlist</Link></li>
              <li><Link to="/cart" className="hover:text-orange-400">› Shopping Cart</Link></li>
              <li><Link to="/admin" className="hover:text-orange-400">› Admin Panel</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-white">Store &amp; Payments</h4>
            <div className="mt-1.5 mb-3 h-0.5 w-10 bg-orange-500" />
            <p className="text-sm text-slate-400">
              42 PlayStreet, MG Road<br />
              Bengaluru, Karnataka 560001<br />
              hello@wondertoy.in
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
              <span className="rounded-lg bg-white/10 px-2.5 py-1 text-emerald-400">Razorpay UPI / Cards</span>
              <span className="rounded-lg bg-white/10 px-2.5 py-1 text-amber-300">Cash on Delivery</span>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 py-4 pb-20 text-center text-xs text-slate-500 sm:pb-6">
          © {new Date().getFullYear()} WonderToy Store. All prices in ₹ (INR).
        </div>
      </footer>

      {/* Floating WhatsApp Pill Tab (matching reference layout) */}
      <a
        href="https://wa.me/919876543210?text=Hi%20WonderToy!%20I%20need%20help%20choosing%20a%20toy."
        target="_blank"
        rel="noreferrer"
        aria-label="WhatsApp Support"
        className="fixed bottom-20 right-0 z-50 flex items-center gap-2 rounded-l-full bg-[#25D366] py-2.5 pl-4 pr-3.5 text-sm font-extrabold text-white shadow-lg transition hover:pr-5"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>

      {/* Back to top cyan button */}
      <button
        onClick={scrollToTop}
        aria-label="Back to top"
        className="fixed bottom-5 right-4 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-cyan-500 text-white shadow-lg transition hover:bg-cyan-600"
      >
        <ArrowUp className="h-5 w-5" />
      </button>
    </>
  );
}
