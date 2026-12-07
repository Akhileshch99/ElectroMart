# ElectroMart

ElectroMart is a responsive MERN electronics storefront with a React/Vite client and an Express/Mongoose API. Prices are displayed in Indian rupees (INR); Stripe receives payment amounts in paise. It includes cookie-based JWT authentication, product discovery, a database-backed cart and wishlist, reviews, checkout (cash on delivery or Stripe), order history, and administrator APIs/dashboard.

## Project layout

```text
client/
  src/components/    Shared layout and product cards
  src/hooks/         Toast notifications
  src/pages/         Store, account, checkout, orders and admin pages
  src/redux/         Redux Toolkit store and slices
  src/services/      Axios API client
server/
  src/config/        MongoDB and Cloudinary configuration
  src/controllers/   Request handlers
  src/middleware/    Authentication, RBAC and error handling
  src/models/        Mongoose schemas
  src/routes/        REST API routes
  src/services/      Email service
  src/utils/         JWT cookie helpers
```

## Requirements

- Node.js 20 or newer and npm
- MongoDB (Atlas or local)
- Optional credentials for Stripe, Cloudinary and SMTP email

## Run locally

1. Configure the API:

   ```powershell
   cd server
   Copy-Item .env.example .env
   ```

   Replace the `MONGODB_URI` placeholder with a reachable MongoDB Atlas or local MongoDB connection string. In development, the API generates a temporary JWT secret if `JWT_SECRET` is blank. Add Stripe, Cloudinary, and SMTP settings to enable those integrations.

2. Start the API:

   ```powershell
   cd server
   npm ci
   npm run dev
   ```

   The API starts at `http://localhost:5000`; `GET /api/health` is its health check. MongoDB must be reachable before startup. Use a persistent secret of at least 32 characters for production.

3. Configure and start the client in a second terminal:

   ```powershell
   cd client
   Copy-Item .env.example .env
   npm ci
   npm start
   ```

   Vite serves the store at `http://localhost:5173`. Prices are in INR; Stripe converts the rupee order total to paise. To use card payments locally, set `VITE_STRIPE_PUBLISHABLE_KEY` in `client/.env` and `STRIPE_SECRET_KEY` in `server/.env`.

## API overview

- Auth: `POST /api/auth/register|login|logout|forgot-password|reset-password/:token`, `GET /api/auth/me`, profile and password endpoints.
- Products: `GET /api/products`, `/categories`, `/:id`; admin product create/update/delete and `POST /api/products/images` (multipart field `images`, up to 8 image files).
- Cart and wishlist: `/api/cart`, `/api/wishlist`.
- Reviews: `/api/reviews` and `/api/reviews/:productId`.
- Orders: `/api/orders` and `/api/orders/:id`; customers can track status and print/save an invoice from order details.
- Admin: `/api/admin/overview`, `/api/admin/users`, and user management routes.
- Stripe webhook: `POST /api/payments/webhook`; configure this URL in Stripe for `payment_intent.succeeded`.

All protected routes use the HTTP-only `token` cookie. Administrator endpoints require a user whose `role` is `admin`; provision the first administrator directly in MongoDB rather than exposing a public role-selection flow.

## Environment variables

The API reads `server/.env` (see [`server/.env.example`](server/.env.example)); the client reads `client/.env` (see [`client/.env.example`](client/.env.example)). Never commit real secrets. In production, set:

- `NODE_ENV=production`, `COOKIE_SECURE=true`, and a high-entropy `JWT_SECRET`.
- `MONGODB_URI` with a restricted Atlas database user and network access policy. The value in the example file is only a placeholder.
- `CLIENT_URL` to the exact deployed client origin (comma-separated origins are supported).
- Stripe secret and webhook keys; Cloudinary credentials; and SMTP credentials as required.
- Client `VITE_API_URL` to the deployed API base URL (for example `https://your-api.onrender.com/api`) and `VITE_STRIPE_PUBLISHABLE_KEY`.

For cross-origin cookie authentication, deploy the client and API over HTTPS and configure the exact frontend origin. `SameSite=None` cookies are used in production and therefore require secure cookies.

## Deployment

### Render API

For the full API deployment checklist, see the [step-by-step Render server guide](server/README.md).

1. Create a MongoDB Atlas database and restricted database user. Add the Render service's outbound IP addresses to the Atlas network access list; do not use a public allow-all rule for production.
2. Create a Render Blueprint from this repository using [`render.yaml`](render.yaml). It builds with the committed server lockfile and starts the API with `npm start`.
3. In Render, set `MONGODB_URI` and `CLIENT_URL` (the exact Vercel origin, without a trailing slash). The blueprint generates `JWT_SECRET` and enables secure production cookies. Add Stripe, Cloudinary, and SMTP values only if using those integrations.
4. Verify `https://<api-host>/api/health` after Render reports the service as live.

### Vercel client

1. Import the repository into Vercel with the repository root as the project root. [`vercel.json`](vercel.json) installs from `client/package-lock.json`, builds the Vite app, and routes browser paths to the SPA entry point.
2. Set `VITE_API_URL=https://<api-host>/api` and, if using Stripe, `VITE_STRIPE_PUBLISHABLE_KEY` in Vercel's Production environment. Deploy or redeploy so Vite embeds those values in the client bundle.
3. Set Render's `CLIENT_URL` to the exact deployed Vercel origin (for example `https://<project>.vercel.app`) and redeploy the API. Add custom domains to `CLIENT_URL` if used.
4. If accepting card payments, configure Stripe's webhook at `https://<api-host>/api/payments/webhook` for `payment_intent.succeeded`. Failed card attempts remain retryable; customers can cancel an unpaid order to release its reserved inventory.

## Validation and release notes

- `cd client && npm run build` creates the production client bundle in `client/dist`.
- `cd server && npm start` launches the production API process.
- GitHub Actions validates API syntax and builds the client on pushes to `main` and pull requests.

External integrations require valid provider credentials. Email reset links, image uploads and card payments return explicit configuration errors until configured. Product records can be created through the admin UI/API; no demo administrator or insecure seed credentials are included.

## Security notes

Passwords are hashed with bcrypt; auth cookies are HTTP-only; API requests are protected with Helmet, CORS allowlisting, request-size limits, rate limits, input checks, and role-based authorization. Use HTTPS, rotate secrets, configure MongoDB least privilege, and review provider webhook settings before production launch.
