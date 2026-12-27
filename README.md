# WonderToy — Online Toy Store (Full-Stack E-Commerce)

A bright, playful, mobile-friendly online toy store built with **React + Vite + Tailwind CSS** (`/client`), **Express.js** (`/server`), **PostgreSQL / Supabase** (with local PGlite fallback for instant zero-config dev), and **Razorpay Standard Web Checkout (Test Mode)** + **Cash on Delivery**.

## Tech Stack Choice
- **Frontend (`/client`)**: React 19, Vite 6, Tailwind CSS v4, React Router v7, Lucide Icons — chosen for fast HMR, small production bundles, and responsive mobile-first UI.
- **Backend (`/server`)**: Node.js + Express, `zod` for server-side input validation, `bcryptjs` for password hashing, `jsonwebtoken` for stateless auth, `razorpay` SDK for payment orders, and `multer` for image uploads.
- **Database & Storage**: PostgreSQL (`pg` driver for Supabase Postgres, with automatic `@electric-sql/pglite` local persistence when `DATABASE_URL` is unset) + Supabase Storage (with local `/uploads` fallback).
- **Hosting**: Vercel (`/client`) and Render (`/server`).

## Test Login Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `parent@wondertoy.in` | `Parent@123` |
| **Admin** | `admin@wondertoy.in` | `Admin@123` |

## Local Setup

### 1. Server Setup
```bash
cd server
cp .env.example .env
# Fill in DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
# (Leave DATABASE_URL empty to use local embedded PostgreSQL automatically)
npm install
npm run dev
```
The server automatically initializes `server/db/schema.sql` and seeds 6 categories, 24 toys, and the test customer/admin accounts on first boot.

### 2. Client Setup
```bash
cd client
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000/api and VITE_RAZORPAY_KEY_ID=rzp_test_...
npm install
npm run dev
```
Open `http://localhost:5173`.

## Razorpay Testing
1. Add toys to cart and proceed to `/checkout`.
2. Choose **Razorpay (Test Mode)** and click **Pay with Razorpay**.
3. Use Razorpay test UPI (`success@razorpay`) or test card details in the Razorpay modal.
4. The backend creates the order via `POST /api/create-order` and verifies the HMAC-SHA256 signature in `POST /api/verify-payment` before marking the order paid and decrementing stock in a database transaction.

## Deployment
- **Supabase**: Run `server/db/schema.sql` in the Supabase SQL Editor, create a public storage bucket named `toy-images`, and copy `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`.
- **Render (Backend)**: Deploy `/server` using `render.yaml` (`npm install` / `npm start`) and set all environment variables from `server/.env.example`.
- **Vercel (Frontend)**: Deploy `/client` (includes `client/vercel.json` for SPA routing) and set `VITE_API_URL` (pointing to your Render `/api` URL) and `VITE_RAZORPAY_KEY_ID`.
