# AR CLEAN: one application

`frontend/` now runs the storefront, admin panel and backend together in Next.js.
No Express process, port 4100, API subdomain or `BACKEND_URL` proxy is needed.
The old `backend/` directory remains as a reference; `ngofoundation/` is unchanged.

## Configuration

Merge the entries in `.env.example` into your existing `frontend/.env`. Do not
overwrite your environment file blindly. Replace the old Jeevan public URL,
name and support details with your actual AR CLEAN information.

Required for the database/admin:

- `MONGODB_URI`: MongoDB Atlas or another **replica set**. Transactions protect
  order creation, stock reservation, cancellation and payment confirmation.
  A standalone MongoDB server is insufficient for checkout.
- `MONGODB_DB`: a dedicated AR Luxury database, default `arluxury`.
- `ADMIN_SESSION_SECRET` and `OTP_SECRET`: two independent random secrets,
  each at least 32 characters. Generate each with
  `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
- `ADMIN_SETUP_EMAIL`, `ADMIN_SETUP_PASSWORD`, `ADMIN_SETUP_NAME`: initial
  administrator. Password: 12+ characters, upper/lower case, number and symbol.
- `APP_ORIGIN` and `NEXT_PUBLIC_SITE_URL`: actual application origin, including
  the scheme. Locally, use `http://localhost:3000`.

Required for customer email login: `BREVO_API_KEY` and a verified `BREVO_SENDER`.
Order email uses the same sender. Optional Google login requires matching
`GOOGLE_CLIENT_ID` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, with the site registered
as an authorized origin in Google Cloud.

Online payments require server-only `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
and `RAZORPAY_WEBHOOK_SECRET`. Configure the webhook URL as
`https://your-domain/api/payments/webhook` with `payment.captured` and
`order.paid` events. Enable automatic capture in Razorpay. The server verifies
the signature, captured payment, saved order, amount and currency. Test with
Razorpay test credentials before enabling live payments.

Cloudinary credentials enable admin media uploads. Existing local images in
`public/` work without Cloudinary. Optional Instagram/Google Sheets settings
remain available in Store Settings for compatibility and are disabled by
default. Their private integration fields are excluded from public settings.

Never prefix database/password/session/payment secrets with `NEXT_PUBLIC_`.
Only `.env.example` is intended for version control.

## Start and initialize

Run inside `frontend/`:

```sh
npm install
npm run admin:setup
npm run admin:seed
npm run dev
```

Open `/admin/login`. `admin:setup` creates the initial SUPER_ADMIN if missing;
it never resets an existing account. It also creates the required indexes
without dropping existing indexes or collections. For an existing database,
resolve any duplicate-data/index errors before accepting checkout traffic.

`admin:seed` also adds the AR CLEAN combo, **as a draft with zero stock**,
only if its SKU does not exist. Review its details, enter real stock and publish
it in Products. The storefront matches the cleaning combo priced at ₹299 and
never substitutes another product or invents an ID. Remove setup credentials
from the deployment environment after initializing the administrator.

Production: `npm run build` then `npm start`, or deploy the Next.js application
on a platform with the Node.js runtime and access to MongoDB. Static export
cannot run these APIs. HTTPS is needed for the production secure admin cookie.

## Route map

| Route | Purpose |
| --- | --- |
| `/api/auth/user/send-otp`, `/verify-otp`, `/google` | Customer authentication |
| `/api/user/show-product`, `/get-product-byid/:id` | Published catalog |
| `/api/user/*cart*` | Guest cart compatibility; checkout recalculates prices |
| `/api/user/get-user-profile`, `/update-user-profile` | Authenticated profile |
| `/api/user/get-user-addresess`, `/create-newAddress`, `/update-user-address` | Customer-owned addresses; legacy spellings retained |
| `/api/user/create-order`, `/payment-success`, `/get-orders`, `/cancel-order` | Authenticated orders and checkout |
| `/api/user/orders/:orderId/invoice/download` | Customer-owned delivered-order PDF |
| `/api/payments/webhook` | Signed Razorpay server callback |
| `/api/site-settings` | Public configuration without integration secrets |
| `/api/admin/auth/*` | Admin login, identity, logout and password change |
| `/api/admin/dashboard`, `/analytics/summary` | Store reports |
| `/api/admin/products/*`, `/categories/*`, `/media/sign` | Product, draft, stock and media management |
| `/api/admin/orders/*`, `/invoices/*`, `/shipping`, `/payments` | Commerce operations and PDF/ZIP invoices |
| `/api/admin/customers/*`, `/reviews/*`, `/coupons/*` | Customer care and promotions |
| `/api/admin/settings/*`, `/users/*`, `/audit-logs` | Configuration, FAQs, roles and audit trail |

Admin URLs for existing banner, navigation strip, notifications, size guide and
video-content screens are retained. The new sidebar focuses on the combo store.
The route registry lives in `server/router/`; Node domain code, models and
services live in `server/`. `app/api/` exposes native Next.js route handlers.
Import server modules only from server code.

## Behavior and verification

Admin authentication uses signed HttpOnly cookies and database role checks.
Customer private routes require `x-user-token` or a Bearer session token and
bind identity from the session, never a submitted email. Write requests enforce
same-origin browser access. OTP/login limits are stored in MongoDB, with TTL
indexes; request bodies and direct uploads are bounded. Direct uploads allow
up to 8 MiB total; use signed Cloudinary uploads for larger supported media.

Orders use database product prices, integer quantities, customer-owned addresses,
transactions and checkout idempotency keys. Stock is decremented on COD order
creation or captured online payment, and restored once on eligible cancellation.
Repeated payment callbacks preserve shipping status. Paid cancellations are
flagged `refund_status=PENDING`; **no automatic refund is issued**. Shipping and
COD collection remain manual operations. No delivery estimate is invented.

Online checkout does not reserve stock before capture. If payment is captured
after stock becomes unavailable, confirmation returns an error and the webhook
can retry; reconcile the payment/order or refund through Razorpay before asking
the customer to pay again. Monitor provider webhook failures. Invoices require
real company address/contact details in Store Settings and are generated for
delivered orders. Enter tax configuration only from verified business data.

Admin FAQ changes are persisted and invalidate the storefront FAQ cache. If no
database is configured, the marketing pages still render with their local FAQ
fallback; private API operations return a configuration error.

```sh
npm test
npm run test:backend
npx tsc --noEmit
npm run build
npm audit
```

Backend tests use a disposable MongoDB replica set and stub all external
email/payment calls. They do not load `.env` or contact your production database.
The first test run may download a MongoDB binary. Tests cover authorization,
customer ownership, admin endpoints/FAQs, draft visibility, request limits,
price tampering, stock races, cancellation, captured-payment retries, webhook
signatures, OTP single use/rate limits, and PDF/ZIP invoices. Live credentials,
actual payment capture and provider delivery must be checked in your environment.


## Hiring applications

The public `/hiring` page submits to `POST /api/hiring`. Submissions are validated, rate limited, deduplicated using a per-form random submission ID, and saved to the HiringApplication collection before a Brevo notification is attempted. Consent is required; optional resume/profile links must use HTTPS. No resume files or identity documents are uploaded.

Set server-only `ENQUIRY_EMAIL` in `frontend/.env` to the recruitment/enquiry inbox. If empty, the recipient is Admin Settings supportEmail, then NEXT_PUBLIC_SUPPORT_EMAIL. Existing BREVO_API_KEY and verified BREVO_SENDER are used. Authorize the deployment server's outbound IP in Brevo. Saved applications are never discarded if email fails; the applicant still receives their application reference. Admins see the failed notification and can retry it after correcting configuration.

`/admin/hiring` is available to SUPER_ADMIN and MANAGER. It supports search, status filters, pagination, application details, internal notes and notification retry. Its API routes are GET /api/admin/hiring, PATCH /api/admin/hiring/:id and POST /api/admin/hiring/:id/retry-email. Applicant data is not exposed by a public read endpoint. Retrying a successfully notified record does not resend it. Status/notes and notification-retry actions are audited.

The application collection creates its unique submission/reference indexes on first submission. `npm run admin:setup` also includes the model in normal index checks. Deployment needs the updated source, a production build and an app restart. UI/backend tests use fake applications and mocked Brevo responses; no real application or notification is sent during verification.
