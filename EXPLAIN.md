# EXPLAIN.md — How WonderToy Works (Simple English Guide)

## 1. Folder & File Structure

### Root
- `.gitignore`: Prevents secrets (`.env`), dependencies (`node_modules/`), and local dev databases (`server/data/`) from being committed to Git.
- `render.yaml`: Deployment blueprint for hosting the Express backend on Render.
- `README.md`: Setup, test logins, and deployment instructions.

### Backend (`/server`)
- `server/db/schema.sql`: PostgreSQL table definitions (`users`, `categories`, `products`, `addresses`, `wishlist`, `cart_items`, `orders`, `order_items`) with constraints such as `stock >= 0`.
- `server/db/seed.sql`: SQL seed script for the 6 toy categories.
- `server/src/index.js`: Express entry point. Configures CORS, JSON parsing, static `/uploads`, routes, error handling, and runs schema + seed setup on startup.
- `server/src/db.js`: Database connector. Uses `pg` when `DATABASE_URL` (Supabase) is provided, or embedded `PGlite` in `server/data/pglite` for local development. Exposes `query()` and `withTransaction()`.
- `server/src/seed.js`: Automatically seeds 6 categories, 24 toys, and 2 test accounts (`parent@wondertoy.in` and `admin@wondertoy.in`) if the database is empty.
- `server/src/middleware/auth.js`: JWT helpers (`signToken`, `authenticateOptional`, `requireAuth`, `requireAdmin`). Every admin route checks `req.user.role === 'admin'`.
- `server/src/utils/storage.js`: Uploads product images to Supabase Storage when configured, or saves them to `server/uploads/` locally.
- `server/src/routes/auth.js`: Signup, login, logout, current user (`/me`), and password reset (`/forgot-password`, `/reset-password`) with `bcryptjs` hashing and `zod` validation.
- `server/src/routes/products.js`: Public endpoints for categories, product search/filters/sorting, and single product details with related toys.
- `server/src/routes/cart.js`: Syncs a logged-in user's cart with the `cart_items` table.
- `server/src/routes/orders.js`: Server-side price calculation (`/orders/quote`), Cash on Delivery checkout (`/orders/cod`), Razorpay order creation (`/create-order`), and HMAC-SHA256 signature verification (`/verify-payment`).
- `server/src/routes/account.js`: Customer endpoints for saved addresses, wishlist, and order history.
- `server/src/routes/admin.js`: Admin-only endpoints for dashboard stats, low-stock alerts, image upload, products CRUD, categories CRUD, and order status updates.

### Frontend (`/client`)
- `client/index.html`: Loads Google Fonts (`Fredoka` & `Nunito`) and the Razorpay Checkout script (`checkout.js`).
- `client/src/lib/api.js`: Fetch wrapper that attaches the JWT token, formats `₹` currency, and resolves image URLs.
- `client/src/context/AuthContext.jsx`: Stores the logged-in user and JWT token in `localStorage` and refreshes `/auth/me` on load.
- `client/src/context/CartContext.jsx`: Keeps the cart in `localStorage` (so it survives page refreshes for guests) and syncs with `/api/cart` when logged in.
- `client/src/components/Navbar.jsx`: Orange top utility bar, sticky navigation menu, mobile drawer, and live cart badge.
- `client/src/components/Footer.jsx`: Dark footer with category/quick links, payment badges, floating WhatsApp button, and back-to-top button.
- `client/src/components/ToyCard.jsx`: Product card showing image, age badge, category, `₹` price, stock status, wishlist heart, and Add to Cart button.
- `client/src/components/States.jsx`: Reusable loading spinner, error banner with retry, and empty state components.
- `client/src/pages/HomePage.jsx`: Hero banner, overlapping search bar, category tiles, 4 trust feature tiles, Featured Toys, and New Arrivals.
- `client/src/pages/ProductsPage.jsx`: Full catalog with search, category, age group, max price, and sorting filters.
- `client/src/pages/ProductDetailPage.jsx`: Toy gallery, `₹` price, recommended age, safety note, stock status, quantity picker, and related toys.
- `client/src/pages/CartPage.jsx`: Cart item list with quantity controls and order summary.
- `client/src/pages/CheckoutPage.jsx`: Delivery address form + saved address picker, Gift Wrap (+₹49) + gift message, server-verified total, Razorpay modal, and COD checkout.
- `client/src/pages/OrderConfirmationPage.jsx`: Displays the generated Order ID (`WT-...`), status, payment status, and items.
- `client/src/pages/AuthPage.jsx`: Login, Sign Up, and Password Reset tabs with quick-fill buttons for testing.
- `client/src/pages/AccountPage.jsx`: Customer dashboard with Order History, Saved Addresses, and Wishlist.
- `client/src/pages/AdminPage.jsx`: Admin dashboard with revenue/order stats, low-stock alerts, Products/Categories CRUD with image upload, and Order status management.

## 2. Main Flows
1. **Browse & Cart**: Guests browse toys, filter by age/category/price, and add items to the cart. Cart items persist in `localStorage` across refreshes and sync to PostgreSQL when logged in.
2. **Server-Calculated Checkout & Stock Safety**: When placing a COD or Razorpay order, the client sends only `productId` and `quantity`. The server locks the product rows (`FOR UPDATE`), looks up real prices, adds ₹49 if gift wrap is chosen and ₹79 shipping if subtotal < ₹999, and decrements `stock` inside a database transaction (`stock >= quantity`) so stock can never go below zero.
3. **Razorpay Payment Verification**: `POST /api/create-order` creates a Razorpay order in paise. After the user completes payment in the Razorpay modal, `POST /api/verify-payment` computes `HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)` and marks the order `paid` + decrements stock only if the signature matches.
4. **Admin Management**: Admins log in to `/admin` (protected by `requireAuth` + `requireAdmin` on every API) to view revenue/low-stock alerts, upload toy images, manage products/categories, and update order statuses (cancelling an order restores stock transactionally).
