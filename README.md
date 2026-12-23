# IRON PULSE — Product Catalog & Order-Request Platform

Full-stack website for **IRON PULSE** performance gear. Customers browse products, build a cart and generate a **PDF order request** (emailed to them), then send it to the company on **WhatsApp**. There is **no online payment** and **no automatic stock deduction** — the team confirms every order manually.

UI follows the Stitch design system in [`docs/stitch-design-system.md`](docs/stitch-design-system.md) (Alatsi / Instrument Sans / Spline Sans Mono, obsidian surfaces, crimson `#DC2626` accent, 2–6 px radii, 120/220 ms motion).

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite 6, TypeScript, Tailwind CSS 3, Framer Motion, React Router 6, Lucide |
| Backend | Node.js 20+, Express 5, TypeScript, Zod validation |
| Database | PostgreSQL 14+ with Prisma 6 (migrations included) |
| Auth | JWT in a secure **HTTP-only** cookie, bcrypt hashing, rate limiting |
| Documents | PDFKit (receipts), Nodemailer (SMTP), wa.me links (WhatsApp) |

---

## Features

**Customers:** register / login (with "remember me") / forgot + reset password · browse, search, filter and sort products · product details with related products · cart saved to the account (visitors are asked to log in first, and the item they picked is added right after) · 3-step order flow: **Cart → Your details** (name, phone, delivery address; receipt email = account email) **→ Receipt & WhatsApp** · phone-sized PDF receipt with the customer's details, downloadable, emailed, and on phones shareable straight to WhatsApp through the share sheet · account page with profile (incl. delivery address), password change and order history.

**Admin:** dashboard (totals, pending requests, status breakdown, recent orders/products) · product CRUD with image upload, availability and featured toggles · categories CRUD · order requests with status tabs, search, detail panel, status updates, PDF download, email resend · customers list + detail with order history · settings (WhatsApp number, company name/email/phone/address, currency, tagline, about text, logo).

### Business rules (enforced on the server)
- Orders are **order requests**: status `PENDING → CONTACTED → CONFIRMED / CANCELLED`. Generating a receipt never means paid or confirmed.
- **Inventory is never touched.** No stock field exists; `isAvailable` is a manual admin flag. Creating orders, sending emails or changing statuses never updates products.
- **Prices and totals are computed on the server** from the database. The order endpoint accepts only customer details (unknown fields such as `total` or `price` are rejected).
- Order items store **name and unit-price snapshots**, so old receipts never change when a product is edited or deleted.
- If the email fails, the order and PDF are kept, `emailStatus=FAILED` is recorded and the customer/admin can retry. Success is only shown after the SMTP server accepted the message.
- WhatsApp opens `https://wa.me/<number>?text=…` with the order reference prefilled. **The customer attaches the PDF manually** (this is stated in the UI).

---

## Project structure

```
iron-pulse/
├── backend/
│   ├── prisma/            schema.prisma, migrations/, seed.ts
│   ├── src/
│   │   ├── config/        env validation (zod), prisma client
│   │   ├── controllers/   auth, catalog, cart, order, admin
│   │   ├── middleware/    auth (cookie/JWT + role checks), csrf origin check, rate limits, upload, validation, errors
│   │   ├── routes/        all API routes (admin router guarded by requireAdmin)
│   │   ├── services/      order, cart, pdf, email, file, settings
│   │   ├── utils/         money, order reference, whatsapp, serializers, image magic-byte check
│   │   └── validators/    zod schemas
│   ├── scripts/smoke-test.ts   end-to-end API test (46 checks)
│   ├── assets/logo.png         default logo used in PDFs
│   ├── static/products/        generated demo artwork (seed)
│   ├── uploads/                admin uploads (public: product images, logo)
│   └── storage/receipts/       generated PDFs (PRIVATE — only served via authorized endpoint)
├── frontend/
│   ├── public/brand/      logo, campaign imagery
│   └── src/  components/ pages/ layouts/ hooks/ services/ context/ types/ utils/
├── docs/stitch-design-system.md
└── package.json           convenience scripts
```

---

## Local setup

**Requirements:** Node.js 20+ (22 recommended), PostgreSQL 14+, an SMTP account (Gmail app password, Mailgun, SendGrid, Brevo, Postmark, your host's SMTP…).

```bash
git clone <your-repo> iron-pulse && cd iron-pulse
```

```bash
npm run install:all
```

### 1. Database
Create a database and user (example with `psql`):

```sql
CREATE USER ironpulse WITH PASSWORD 'choose-a-password' CREATEDB;
CREATE DATABASE iron_pulse OWNER ironpulse;
```

### 2. Environment
```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | ≥ 32 random chars — `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `FRONTEND_URL` | Exact origin of the website (CORS + CSRF origin check + reset-password links) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` / `ADMIN_PHONE` | First admin account (seed only) |
| `COMPANY_WHATSAPP` | Main WhatsApp number, digits with country code (e.g. `15551234567`) — editable later in Admin → Settings |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email delivery |
| `TIMEZONE` | Time zone for dates printed on receipts, e.g. `Africa/Cairo` (default `UTC`) |
| `SEED_DEMO_DATA` | `true` to create 5 demo categories + 12 demo products |
| `TRUST_PROXY` | `true` behind Nginx/Render/Railway etc. |
| `FRONTEND_DIST` | Optional: `../frontend/dist` to serve the built SPA from Express |

### 3. Migrate & seed
```bash
npm run setup
```
This generates the Prisma client, applies the migrations and runs `prisma/seed.ts` (`npm start` also applies migrations and runs the seed before starting, so a new server sets up its own database), which creates the **first admin** from the `ADMIN_*` variables. That is the only way to create an admin: public registration always creates `CUSTOMER` accounts, and the API rejects any `role` field. The seed is idempotent and never overwrites an existing admin's password.

### 4. Run
```bash
npm run dev:api
```
```bash
npm run dev:web
```
Open http://localhost:5173. The Vite dev server proxies `/api`, `/uploads` and `/static` to the API on port 4000, so cookies are first-party.

Admin console: http://localhost:5173/admin (sign in with the `ADMIN_*` credentials).

### 5. Smoke test (optional)
With the API running and seeded:
```bash
npm run test:smoke
```
It checks registration, role protection, CSRF origin rejection, cart pricing, server-side totals, order creation, PDF access control, price snapshots, the "no inventory change" rule, uploads (including spoofed-image rejection), and admin CRUD.

> Testing email locally: point `SMTP_HOST`/`SMTP_PORT` at a local catcher such as Mailpit (`localhost:1025`) or MailHog.

---

## Production deployment

### Render (free plan)

`render.yaml` describes one web service that serves both the website and the API.

1. Create a free PostgreSQL database (Neon, Supabase or Render Postgres) and copy its connection string.
2. In Render choose **New → Blueprint**, pick this repository, and fill in the values it asks for: `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (8+ characters with upper and lower case letters and a number), company email and WhatsApp number, and SMTP settings.
   - Using an existing **Web Service** instead? Set **Build Command** to `npm install && npm run build`, **Start Command** to `npm run start:render`, and add the same environment variables plus `NODE_ENV=production`, `TRUST_PROXY=true`, `FRONTEND_DIST=../frontend/dist` and a random `JWT_SECRET` (32+ characters).
3. Each start applies migrations and runs the seed (it never overwrites the admin password). `FRONTEND_URL` and `API_PUBLIC_URL` default to the service's own `onrender.com` address; set them only if you add a custom domain.
4. Free-plan limits: the service sleeps after about 15 idle minutes (the next visit takes 30–60 s), and its disk is **not permanent**. Product photos uploaded in the admin are lost on restart or redeploy, while receipt PDFs are recreated from the database automatically. Keep product photos small in number or move to a paid disk or image storage before going live.

### Any other server

1. Provision PostgreSQL and set `NODE_ENV=production`, a strong `JWT_SECRET`, the real `FRONTEND_URL` (https), SMTP credentials and `TRUST_PROXY=true` if behind a proxy.
2. Build:
   ```bash
   npm run build
   ```
3. Apply migrations and seed the admin once:
   ```bash
   npm run setup
   ```
4. Serve over **HTTPS**. Two options:
   - **Single origin (simplest):** set `FRONTEND_DIST=../frontend/dist` and run `npm start`. Express serves the SPA, `/api`, `/uploads` and `/static`. Put Nginx/Caddy with TLS in front.
   - **Separate hosting:** deploy `frontend/dist` to a static host, route `/api`, `/uploads`, `/static` to the API with a reverse proxy on the same domain (recommended, keeps cookies first-party). If the API must be on another domain, set `VITE_API_URL` at build time and use a subdomain of the same site so `SameSite=Lax` cookies still work.
5. Persist `backend/uploads/` and `backend/storage/receipts/` on a durable volume and back them up with the database.

In production the session cookie is `HttpOnly; Secure; SameSite=Lax`.

---

## Security baseline

- bcrypt password hashing (cost 12 by default); passwords never stored or logged.
- JWT in an HTTP-only cookie; the user and **role are reloaded from the database on every request** (never trusted from the token or client).
- Server-side RBAC: every `/api/admin/*` route passes through `requireAdmin`; customers can only read their own orders and PDFs (others get 404).
- Zod validation with `.strict()` schemas on every write endpoint; text inputs are trimmed and stripped of control characters and angle brackets; React escapes all output; emails escape HTML.
- CSRF: `SameSite=Lax` cookies, CORS limited to `FRONTEND_URL`, and an Origin/Referer check on all state-changing requests.
- Rate limits: login (10 failed attempts / 15 min), registration / password reset / email resend (10 / hour), orders (30 / hour), global API limit.
- Helmet security headers with a restrictive CSP; `x-powered-by` disabled; stack traces never sent to clients.
- Uploads: JPEG/PNG/WEBP only, ≤ 5 MB, verified by **magic bytes** (not the filename or MIME), stored with random names, served with `nosniff`. SVG uploads are rejected.
- PDFs live outside the public folders and are only streamed by the authorized `/api/orders/:id/pdf` endpoint.
- Password reset tokens: 32 random bytes, stored as SHA-256 hashes, single-use, 1-hour expiry; the forgot-password endpoint does not reveal whether an email exists.
- Secrets exist only in `backend/.env`; nothing secret is bundled into the frontend.

---

## API overview

| Method & path | Access | Description |
|---|---|---|
| `POST /api/auth/register` · `login` · `logout` · `forgot-password` · `reset-password` | public | Auth |
| `GET /api/auth/me`, `PATCH /api/auth/profile`, `POST /api/auth/change-password` | user | Session & profile |
| `GET /api/products`, `/api/products/:id`, `/api/categories`, `/api/settings/public` | public | Catalog (`search`, `category`, `sort`, `page`, `featured`) |
| `GET/DELETE /api/cart`, `POST /api/cart/items`, `PATCH/DELETE /api/cart/items/:productId` | user | Server cart |
| `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`, `GET /api/orders/:id/pdf`, `POST /api/orders/:id/resend-email` | owner / admin | Order requests |
| `/api/admin/stats`, `/products`, `/categories`, `/orders`, `/customers`, `/settings` | admin | Admin console |

---

## Engineering decisions

- **Order reference format** is `IP-YYYYMMDD-XXXXXX` (random, unambiguous characters) rather than a sequential `IP-2026-0842`, so references cannot be guessed or enumerated.
- **Total = subtotal.** No taxes or shipping are calculated online; the team confirms the final amount on WhatsApp (stated on the receipt).
- **Receipt format:** a single narrow page (≈120 mm wide, height grows with the order) designed to be read on a phone inside WhatsApp. It shows the receipt number, date, the customer's name, account email, phone and delivery address, the items, the total and the WhatsApp number. Fonts (DejaVu, in `backend/assets/fonts`) cover Arabic, and Arabic names and addresses are laid out right-to-left.
- **Sending on WhatsApp:** on phones the "Share PDF to WhatsApp" button hands the PDF file itself to WhatsApp through the system share sheet (the customer picks the chat). Everywhere, "Open chat" opens `wa.me` with the message prefilled and the customer attaches the downloaded PDF. WhatsApp never receives the file automatically.
- **Currency** comes from Settings (default `USD`) and is stored on each order so receipts stay consistent.
- **Unavailable products** remain visible but cannot be added to carts. An order containing an unavailable item is blocked until it is removed. This comes from the admin's manual availability flag, not from stock calculations.
- **Deleting a product** removes it from carts; past orders keep their snapshot (their `productId` becomes `null`).
- **Brand assets:** the GP logo, the hero/about photography and the six apparel product photos (`backend/static/products/*.jpg`) come from the supplied IRON PULSE photo shoot. Some garments carry spider and bat chest emblems that resemble Marvel/DC trademarks — get a licence or replace those designs/photos before selling them commercially. Non-apparel demo items (hoodies, shorts, accessories) use generated SVG artwork; replace them via Admin → Products. Poster images containing "IRON PLUSE" text, Nike/Gymshark marks, and the unrelated stadium photo/video were not used.
- The supplied posters spell the name "IRON PLUSE"; the site uses **IRON PULSE** as specified.
