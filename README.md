# ExpoLink

| Folder | What it is |
|---|---|
| `web/` | Next.js and React: landing page `/`, app `/app`, vendor dashboard `/vendor`, admin panel `/admin`, privacy `/privacy` |
| `server/` | Node, Express and MongoDB API |
| `deploy/` | PM2 and Nginx configs for the Hostinger API VPS, plus Median splash assets |

## Architecture

Production is split across hosts:

| Piece | Where it runs |
|---|---|
| Next.js frontend (`/`, `/app`, `/vendor`, `/admin`, `/privacy`) | **Vercel** |
| Express API (`/api/...`) | **Hostinger Ubuntu VPS** behind Nginx + PM2 |
| Native Android / iOS shells | **Median.co** wrapping `https://example.com/app` |
| Database | **MongoDB** (Atlas or local on the VPS, bound to localhost) |
| Images | **Cloudinary** |
| Online payments | **Razorpay** |

Browser and Median traffic talk only to the Vercel origin. Next.js rewrites `/api/:path*` to the Hostinger API (`API_URL`), so session cookies stay first-party on the frontend domain.

```text
Customer / Median → Vercel (Next.js) → rewrite /api/* → Nginx (api.example.com) → Express :4000
Razorpay webhooks → Nginx (api.example.com/api/payments/webhook) → Express
```

Replace `example.com` / `api.example.com` with your real hostnames everywhere below.

## Supported Node.js version

- **Backend and frontend:** Node.js **20.12 or newer** (22+ recommended).
- Next.js 16 requires Node **≥ 20.9**; this repo standardises on **≥ 20.12** to match `server/package.json`.
- Local Windows development and Linux (Vercel / Hostinger) production are both supported. Do not add platform-specific SWC packages as direct dependencies — Next.js selects the correct optional binary automatically.

## Run it on your computer

Needs Node 20.12+ and a MongoDB address (local, or a free Atlas cluster).

1. In `server/`: copy `.env.example` to `.env`, set `MONGODB_URI` and `JWT_SECRET`, then `npm install`, `npm run seed`, `npm run dev`
2. In `web/`: copy `.env.example` to `.env.local` if you need overrides, then `npm install` and `npm run dev`
3. Open **http://localhost:3002** (the web `dev` / `start` scripts use port **3002**)

Sample accounts (development only) all use `SEED_PASSWORD` from `server/.env`:
`admin@expolink.test`, `exhibitor@expolink.test`, `visitor@expolink.test`, `floorline@expolink.test` (approved vendor with verified KYC), `printwala@expolink.test` (vendor with KYC submitted — review in Admin → Vendors).

### Vendor sign-up and KYC

1. A new vendor registers → they land on **Verify your business** (`/vendor/verify`).
2. They upload four documents (owner ID, business PAN, registration proof, bank proof), then **Submit for review**. Products can be added but stay off the marketplace until approval.
3. Admins review KYC under **Admin → Vendors** (filter **Needs review**). Open a vendor, accept or reject each document, then **Approve vendor** when all four are accepted. Direct “Approve” without verified KYC is blocked.
4. **KYC files** are stored as **private** Cloudinary assets (`type: authenticated`, folder `expolink-kyc`) when `CLOUDINARY_*` keys are set in `server/.env`. Without Cloudinary (local dev/tests), files go to `server/storage/kyc/` (git-ignored). They are never public URLs; only the owning vendor and admins can open them via short-lived signed links.
5. Product listing images still use the public Cloudinary upload route — KYC never uses that path.
6. Production needs real **Cloudinary** credentials for both product images and KYC storage.

Run the API tests with `npm test` in `server/`. They use a separate `expolink_test` database and delete it afterwards. Never point tests at production MongoDB.

---

## Hostinger VPS (API only)

Open only ports **22**, **80** and **443**. Keep MongoDB and Express on **127.0.0.1**. Do not expose port **4000** publicly.

### 1. Install Node.js, Nginx, Certbot and PM2

```bash
# Example on Ubuntu — adjust if you use NodeSource / nvm
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs nginx
sudo npm install -g pm2
sudo snap install --classic certbot
sudo ln -sf /snap/bin/certbot /usr/bin/certbot
```

Install MongoDB locally (bind to `127.0.0.1` with auth) **or** use Atlas and put that URI in `.env`.

### 2. Deploy the backend code

Copy the repo to the server **without** `node_modules`, `.next` or `.env` files. From the repo root:

```bash
cd server
cp .env.example .env
nano .env   # set production values — see below
npm ci --omit=dev
```

### 3. Environment configuration (`server/.env`)

Required in production:

```env
NODE_ENV=production
PORT=4000
MONGODB_URI=mongodb://...
JWT_SECRET=use-a-long-random-secret-at-least-32-characters
```

Optional integrations:

```env
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
```

Never commit `server/.env`. Remove `SEED_PASSWORD` from production.

### 4. Production-safe category seeding and admin creation

```bash
# Categories only — safe in production (full sample seed is blocked when NODE_ENV=production)
npm run seed -- --categories-only

# First admin (password via env, not argv history if you can avoid it)
ADMIN_PASSWORD='a long password' npm run create-admin -- you@yourdomain "Your name"
```

Do **not** run the full development seed against production.

### 5. Start the API with PM2

From the **repo root** (not `server/`):

```bash
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup
```

Day-to-day:

```bash
pm2 status
pm2 logs expolink-api
pm2 restart expolink-api
```

The ecosystem file runs **only** `expolink-api` in fork mode (one process). Cluster mode is intentionally disabled because booking-expiration timers and rate limits live in memory.

Express listens on `PORT` (default **4000**) and binds to **127.0.0.1** when `NODE_ENV=production`.

### 6. Nginx API reverse proxy

1. Copy `deploy/nginx.conf` to `/etc/nginx/sites-available/expolink-api`
2. Replace `api.example.com` with your API hostname
3. Enable and reload:

```bash
sudo ln -s /etc/nginx/sites-available/expolink-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

This proxies `/api/` to `http://127.0.0.1:4000` and returns **404** for everything else. It does **not** proxy the Next.js frontend.

### 7. DNS and SSL

- Point `api.example.com` **A/AAAA** records at the VPS
- Point the marketing / app domain at **Vercel** (not this VPS)

```bash
sudo certbot --nginx -d api.example.com
```

### 8. Health check and updates

```bash
curl -sS https://api.example.com/api/health
# expect: {"ok":true}

cd /path/to/expolink
git pull
cd server && npm ci --omit=dev
pm2 restart expolink-api
```

Schedule a daily `mongodump` copied off the server.

### Trusted proxies and rate limiting

- Express sets `trust proxy` to **1** (Nginx only).
- Nginx **overwrites** `X-Forwarded-For` with `$remote_addr` so browsers cannot spoof client IPs into rate limits.
- Browser API calls usually arrive as **Vercel → Nginx**, so `$remote_addr` is often a Vercel egress address. Auth rate limits may therefore group many users behind shared Vercel IPs.
- **Remaining requirement (do not weaken this casually):** to rate-limit by true end-user IP you need a verified path (for example allowlisting Vercel egress and reading a provider-attested forward header). Do not append untrusted client `X-Forwarded-For` chains.
- Razorpay webhooks should hit `https://api.example.com/api/payments/webhook` **directly** (not via the Vercel rewrite).

---

## Vercel (frontend)

1. Import the existing GitHub repository into Vercel
2. **Root Directory:** `web`
3. **Framework Preset:** Next.js
4. **Install Command:** `npm ci`
5. **Build Command:** `npm run build`
6. **Node.js Version:** 20.12+ (22.x recommended; match `engines` in `web/package.json`)

### Environment variables (Vercel project)

```env
API_URL=https://api.example.com
NEXT_PUBLIC_SITE_URL=https://example.com
```

- `API_URL` is used at **build time** by `next.config.mjs` rewrites. Redeploy after changing it.
- `NEXT_PUBLIC_SITE_URL` drives metadata and canonical URLs (including `/privacy`).
- Do **not** put JWT, MongoDB, Cloudinary secrets or Razorpay secrets in `NEXT_PUBLIC_*` variables.

### Custom domain and deploys

- Attach `example.com` (and `www` if needed) in the Vercel domain settings
- Pushing to GitHub triggers automatic production deployments when the Vercel Git integration is enabled

Local rewrite behaviour is unchanged:

```js
const api = process.env.API_URL || 'http://127.0.0.1:4000';
// /api/:path* → `${api}/api/:path*`
```

Median user-agent redirect from `/` → `/app` is unchanged. `/privacy` is **not** redirected into `/app`.

---

## Median.co

- **Start URL:** `https://example.com/app`
- Keep **Median** in the user agent (default) so `/` redirects into the marketplace inside the app
- Enable **camera** permission for gate QR scanning and photo uploads
- Allow Razorpay Checkout (`checkout.razorpay.com`) inside the app; test UPI deep links on real devices
- Splash: `deploy/median/splash-1290x2796.png` or logo on `#2162ee`
- Icons: replace `web/public/icon-512.png` and `web/public/logo-mark.png` with final artwork before store submission
- **Privacy Policy URL:** `https://example.com/privacy` (public, no login)
- **Account deletion:** available under Account in the customer/vendor app (password confirmation; open orders must be cleared first). Confirm any extra store questionnaire answers match the anonymisation behaviour described on the privacy page

---

## Razorpay

Add the keys to `server/.env` on the VPS. In the Razorpay dashboard:

- Turn on automatic capture
- Webhook URL: `https://api.example.com/api/payments/webhook`
- Events: `payment.captured`, `order.paid`
- Use `RAZORPAY_WEBHOOK_SECRET`

Without keys, production offers pay on delivery only and paid tickets cannot be booked.

Refunds are not automatic. They are listed under Admin > Money: refund in Razorpay, then mark it done.

---

## Privacy policy

`/privacy` is implemented for the website and store listings. Before treating it as final legal copy, replace every **`[TO BE CONFIRMED]`** placeholder (legal entity, contacts, retention, rights summary, minimum age) and have counsel review it.

---

## Screens, pop-ups and motion

- **Confirmation pop-up** before anything risky: cancel order (customer, vendor, admin), cancel a booking, delete a product or cost, suspend a vendor, block a user, mark a refund done. On phones it rises from the bottom and can be swiped down; "Go back" changes nothing.
- **Success screen** after placing a pay-on-delivery order, paying online, or booking free tickets: a tick that draws itself, a burst of colour, and the next step.
- **Toasts** confirm admin and vendor actions at the top of the screen.
- **Admin panel:** grouped menu with live badges (vendors waiting, new orders, refunds, unread messages), an overview with what needs attention, quick actions, sales chart, upcoming expos and latest orders. Links from the overview open the filtered list. On phones, tables become cards.
- **Motion:** page transitions, list entrances, count-up figures, loading skeletons, press feedback, and a short vibration on Android for key moments. All of it switches off when the phone is set to reduce motion. The styles are in `web/app/globals.css` under "Motion"; helpers are in `web/lib/motion.js`.
