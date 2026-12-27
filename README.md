# WonderToy — Online Toy Store (Full-Stack E-Commerce)

A bright, playful, mobile-friendly online toy store built with **React + Vite + Tailwind CSS** (`/client`), **Express.js** (`/server`), **PostgreSQL (Neon / Supabase)**, **Razorpay Standard Web Checkout (Test Mode)**, and **Cash on Delivery**.

## Features
- **Storefront**: Hero banner, overlapping search bar, 6 toy categories, 24+ toys in ₹, featured & new arrivals, Light/Dark mode toggle, and floating WhatsApp support button.
- **Catalog & Product Page**: Search, category/age-group/price filters, sorting, recommended age, safety note, stock status, and related toys.
- **Persistent Cart & Auth Gate**: Cart survives page refresh (`localStorage` + PostgreSQL sync), and guests are prompted to Sign In / Sign Up before proceeding to checkout.
- **Checkout & Payments**: Delivery address + saved addresses, optional Gift Wrap (+₹49) with gift note, server-calculated totals, transactional stock reduction (`stock >= 0`), Cash on Delivery, and Razorpay Test Mode (`HMAC-SHA256` signature verification).
- **Customer Account**: Order history (`Placed`, `Packed`, `Shipped`, `Delivered`, `Cancelled`), saved addresses, wishlist, and password reset.
- **Admin Panel**: Role-protected dashboard (total orders, revenue, low-stock alerts), products & categories CRUD with image upload, and order status updates.

## Tech Stack Choice
- **Frontend (`/client`)**: React 19, Vite 6, Tailwind CSS v4, React Router v7, Lucide Icons — chosen for fast HMR, small production bundles, and responsive mobile-first UI.
- **Backend (`/server`)**: Node.js + Express, `zod` for server-side input validation, `bcryptjs` for password hashing, `jsonwebtoken` for stateless auth, `razorpay` SDK for payment orders, and `multer` for image uploads.
- **Database & Storage**: PostgreSQL (`pg` driver for Neon / Supabase Postgres, with automatic `@electric-sql/pglite` local fallback when `DATABASE_URL` is unset) + optional Supabase Storage (with local `/uploads` fallback).
- **Hosting**: Render (`/server`) and Vercel (`/client`).

## Test Login Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `parent@wondertoy.in` | `Parent@123` |
| **Admin** | `admin@wondertoy.in` | `Admin@123` |

---

## Local Setup

### 1. Server Setup (`/server`)
```bash
cd server
cp .env.example .env
# Fill in DATABASE_URL (Neon/Supabase), JWT_SECRET, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
npm install
npm run dev
```
The server automatically runs `server/db/schema.sql` and seeds 6 categories, 24 toys, and the test customer/admin accounts on first boot.

### 2. Client Setup (`/client`)
```bash
cd client
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000/api and VITE_RAZORPAY_KEY_ID=rzp_test_...
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Deploying to Production (Render + Vercel)

### Step 1: Database (Neon or Supabase PostgreSQL)
1. Use your Neon PostgreSQL connection string (or Supabase `DATABASE_URL`).
2. When the Express server boots for the first time, it automatically creates all tables from `server/db/schema.sql` and seeds initial categories, toys, and test accounts.
3. *(Optional for cloud image uploads)*: Create a public Supabase Storage bucket named `toy-images` and note your `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

### Step 2: Deploy Backend on Render (`/server`)
1. Go to [Render Dashboard](https://dashboard.render.com/) → **New +** → **Web Service**.
2. Connect your GitHub repository: `Napa-Guna-Sai-Sujith/toy-ecommerce`.
3. Configure the service:
   - **Name**: `wondertoy-api`
   - **Root Directory**: `server`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add **Environment Variables** in Render:
   - `NODE_ENV` = `production`
   - `PORT` = `10000`
   - `CLIENT_URL` = `https://<your-vercel-app>.vercel.app` *(update after deploying Vercel)*
   - `JWT_SECRET` = *(a long random secret string)*
   - `DATABASE_URL` = *(your Neon/Supabase PostgreSQL connection string)*
   - `RAZORPAY_KEY_ID` = *(your Razorpay Test Key ID)*
   - `RAZORPAY_KEY_SECRET` = *(your Razorpay Test Key Secret)*
   - *(Optional)* `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET=toy-images`
5. Click **Create Web Service** and wait for it to go live. Verify `https://<your-render-service>.onrender.com/api/health` returns `{ "ok": true }`.

### Step 3: Deploy Frontend on Vercel (`/client`)
1. Go to [Vercel Dashboard](https://vercel.com/new) → **Import Git Repository** (`Napa-Guna-Sai-Sujith/toy-ecommerce`).
2. Configure the project:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add **Environment Variables** in Vercel:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
   - `VITE_RAZORPAY_KEY_ID` = *(your Razorpay Test Key ID — never put `KEY_SECRET` in Vercel)*
4. Click **Deploy**. (`client/vercel.json` is already included so React Router paths like `/products` and `/admin` work on refresh.)
5. Copy your live Vercel URL (`https://...vercel.app`) and set it as `CLIENT_URL` in Render's Environment Variables, then trigger a quick redeploy on Render if needed.

---

## Razorpay Testing
1. Add toys to cart and click **Sign In / Sign Up to Checkout** (log in as `parent@wondertoy.in` / `Parent@123`).
2. Choose **Razorpay (Test Mode)** on `/checkout` and click **Pay with Razorpay**.
3. Use Razorpay test card/UPI details in the modal.
4. `POST /api/create-order` creates the Razorpay order and `POST /api/verify-payment` verifies the `HMAC-SHA256` signature on the server before marking the order `paid` and reducing stock in a database transaction.
