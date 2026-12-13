# XUMI production deployment

The repository deploys as one Vercel project from the monorepo root. Vite builds
`apps/web` and `api/index.ts` exposes the Express API as a Vercel Function. The
root `vercel.json` keeps `/api/*` on the function and sends other routes to the SPA.

## 1. Database migration

Run `apps/backend/migrations/001_create_preorders.sql`, followed by
`apps/backend/migrations/002_preorder_customization.sql`, against
`DATABASE_URL_UNPOOLED` (the direct Neon connection), then use the pooled
`DATABASE_URL` for application traffic.

## 2. Vercel environment variables

Set these for Production and the Preview environments you intend to test:

- `DATABASE_URL` — pooled Neon connection string
- `NEON_AUTH_BASE_URL`
- `NEON_AUTH_JWKS_URL`
- `VITE_NEON_AUTH_URL` — same public Auth base URL, available at build time
- `WEB_ORIGIN` — production site origin; comma-separate additional allowed origins
- `ADMIN_API_KEY` — long random secret used only by the admin commands
- `RAZORPAY_KEY_ID` — Razorpay API key ID (Test Mode in Preview, Live Mode in Production)
- `RAZORPAY_KEY_SECRET` — matching API key secret; server-side only
- `RAZORPAY_WEBHOOK_SECRET` — secret configured for the Razorpay webhook

Keep `VITE_BACKEND_URL` unset on Vercel because the API is same-origin. Never
commit live keys or paste them into chat.

## 3. Neon Auth production configuration

In the production Neon branch:

1. Add the exact Vercel/custom production origin as a trusted domain (no trailing slash).
2. Configure your own Google OAuth client. Its redirect URI is
   `{NEON_AUTH_BASE_URL}/callback/google`.
3. Configure custom SMTP, enable email verification, set the application name,
   and disable localhost access when local production testing is finished.

Neon Auth owns sign-up verification and password-reset emails. These account
security emails are separate from the payment notifications managed by Razorpay.

## 4. Razorpay configuration

Deploy a Preview first with Razorpay Test Mode keys and a Preview webhook. In
Razorpay, configure a webhook at
`https://your-domain.example/api/razorpay/webhook`, use the same secret as
`RAZORPAY_WEBHOOK_SECRET`, and subscribe to `payment_link.paid`.

Activate the merchant account before creating Live Mode keys. Set those keys
only in Vercel Production, and configure the Production webhook URL and secret
there. The webhook verifies Razorpay's signature against the original request
body before it marks the matching preorder as paid.

Admin payment requests create a full amount Razorpay Payment Link with
description “Book your cutie noww”, and Razorpay emails the link to the customer.
The application no longer sends preorder, admin, or payment confirmation emails.
The order becomes paid automatically after a verified webhook. The manual admin
payment-confirmation endpoint has been removed. Paid entries returned from the
admin preorder endpoint include `adminRecord: "CONFIRMED RECORD"`.

## 5. Deploy and request payment

Import the repository in Vercel and keep **Root Directory** at the repository
root. Vercel uses the committed `vercel.json`; no separate backend project is
required. Verify `/api/health`, sign-up, sign-in, preorder creation, and the
Razorpay Test Mode payment flow before enabling Live Mode.

Use the production origin and never put `ADMIN_API_KEY` in frontend code:

```bash
curl -H "Authorization: Bearer $ADMIN_API_KEY" \
  https://your-domain.example/api/admin/preorders

curl -X POST -H "Authorization: Bearer $ADMIN_API_KEY" \
  https://your-domain.example/api/admin/preorders/XM-ORDER/request-payment
```
