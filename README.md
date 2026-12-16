# ExpoLink

| Folder | What it is |
|---|---|
| `web/` | Next.js and React: landing page `/`, app `/app`, vendor dashboard `/vendor`, admin panel `/admin` |
| `server/` | Node, Express and MongoDB API |
| `deploy/` | nginx and pm2 files for the VPS |

## Run it on your computer

Needs Node 20.12 or newer (22+ recommended) and a MongoDB address (local, or a free Atlas cluster).

1. In `server/`: copy `.env.example` to `.env`, set `MONGODB_URI` and `JWT_SECRET`, then `npm install`, `npm run seed`, `npm run dev`
2. In `web/`: `npm install`, then `npm run dev`
3. Open http://localhost:3000

Sample accounts (development only) all use `SEED_PASSWORD` from `server/.env`:
`admin@expolink.test`, `exhibitor@expolink.test`, `visitor@expolink.test`, `floorline@expolink.test` (vendor), `printwala@expolink.test` (vendor awaiting approval).

Run the API tests with `npm test` in `server/`. They use a separate `expolink_test` database and delete it afterwards.

## Put it on the VPS (Ubuntu)

1. Install Node 22, nginx, certbot, pm2 and MongoDB. Keep MongoDB on 127.0.0.1 with a password, or use Atlas. Open only ports 22, 80 and 443.
2. Copy this folder to the server without `node_modules`, `.next` or `.env`.
3. `server/.env`: set `NODE_ENV=production`, `MONGODB_URI`, a new `JWT_SECRET`, and the Cloudinary and Razorpay keys. Remove `SEED_PASSWORD`.
4. `web/.env.production`: set `API_URL=http://127.0.0.1:4000` and `NEXT_PUBLIC_SITE_URL=https://yourdomain`.
5. `cd server && npm ci --omit=dev && npm run seed -- --categories-only`
6. Create your admin: `ADMIN_PASSWORD='a long password' npm run create-admin -- you@yourdomain "Your name"`
7. `cd ../web && npm ci && npm run build`
8. From this folder: `pm2 start deploy/ecosystem.config.cjs && pm2 save && pm2 startup`
9. Install `deploy/nginx.conf` with your domain, reload nginx, then `certbot --nginx -d yourdomain`. HTTPS is required: sign-in and the camera do not work without it.
10. Schedule a daily `mongodump` copied off the server.

## Razorpay

Add the keys to `server/.env`. In the Razorpay dashboard turn on automatic capture, and add a webhook to `https://yourdomain/api/payments/webhook` for `payment.captured` and `order.paid`, using `RAZORPAY_WEBHOOK_SECRET`. Without keys, production offers pay on delivery only and paid tickets cannot be booked.

Refunds are not automatic. They are listed under Admin > Money: refund in Razorpay, then mark it done.

## Median.co

- App address: `https://yourdomain/app`. The marketing page redirects there inside the app.
- Keep "Median" in the user agent, which is the default.
- Turn on camera permission, needed for gate scanning and photo uploads.
- Open `checkout.razorpay.com` inside the app, and test UPI on real phones: UPI apps open through special links that may need allowing in Median.
- **Splash screen.** In Median, set the launch screen to `deploy/median/splash-1290x2796.png`, or upload the logo on the background colour `#2162ee`. The web app then shows the same design for about a second while it loads (phones only, once per visit), so opening the app feels like one screen. Re-make the PNG once the original logo arrives.
- `web/public/icon-512.png` and `web/public/logo-mark.png` are enlarged from the proposal. Replace them with the original logo before store submission: the splash, app icon and header all use them.
- Stores also need a privacy policy page, which is not written yet. Account deletion is under Account.

## Screens, pop-ups and motion

- **Confirmation pop-up** before anything risky: cancel order (customer, vendor, admin), cancel a booking, delete a product or cost, suspend a vendor, block a user, mark a refund done. On phones it rises from the bottom and can be swiped down; "Go back" changes nothing.
- **Success screen** after placing a pay-on-delivery order, paying online, or booking free tickets: a tick that draws itself, a burst of colour, and the next step.
- **Toasts** confirm admin and vendor actions at the top of the screen.
- **Admin panel:** grouped menu with live badges (vendors waiting, new orders, refunds, unread messages), an overview with what needs attention, quick actions, sales chart, upcoming expos and latest orders. Links from the overview open the filtered list. On phones, tables become cards.
- **Motion:** page transitions, list entrances, count-up figures, loading skeletons, press feedback, and a short vibration on Android for key moments. All of it switches off when the phone is set to reduce motion. The styles are in `web/app/globals.css` under "Motion"; helpers are in `web/lib/motion.js`.
