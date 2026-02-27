# Cloudflare Deployment Guide

Your e-commerce system is split across two Cloudflare services:

## 1. API Worker (✅ Deployed)

**Live at:** `https://cirkle-products-api.marcusray.workers.dev`

The API worker handles:
- Stripe checkout sessions
- Email verification via Resend
- Product fulfillment
- Customer records
- Analytics tracking
- Marketing client management

All secrets are configured in Cloudflare:
- ✅ `STRIPE_SECRET_KEY`
- ✅ `STRIPE_WEBHOOK_SECRET`
- ✅ `RESEND_API_KEY`
- ✅ `STRIPE_PUBLISHABLE_KEY`

Deploy updates with:
```bash
wrangler deploy
```

## 2. Static Files (Admin, Shop Pages)

The static HTML, CSS, and JS files need to be deployed to **Cloudflare Pages** to serve:
- `/admin` → `admin-products.html`
- `/account` → `account.html`
- `/products` → `products.html`
- `/checkout` → `checkout.html`
- `/` → `index.html`
- etc.

### Deploy Static Files

**Option A: From Cloudflare Dashboard**
1. Go to https://dash.cloudflare.com → Pages
2. Create new project → Connect to Git (or Direct Upload)
3. Build settings:
   - Build command: (skip - static files only)
   - Build output directory: `.` (this directory)
4. Add environment variables if needed
5. Deploy

**Option B: From CLI (interactive)**
```bash
# Login first
wrangler login

# Deploy static files
wrangler pages deploy . --project-name=cirklewebsite
```

### File Routes (via `_redirects`)

The `_redirects` file automatically handles route mapping:
```
/admin /admin-products.html 200
/account /account.html 200
/products /products.html 200
/checkout /checkout.html 200
/* /index.html 200  # SPA fallback
```

## 3. Connecting API and Pages

Once Pages is deployed, you need to route traffic:

**Using Cloudflare Dashboard:**
1. Go to DNS settings
2. Add routing rule: `shop.cirkledevelopment.co.uk/api/*` → Worker
3. Everything else → Pages

Or use **Workers Routes** in your domain settings:
- Path: `api/*` or `/api/*` → Worker
- Path: `*` → Pages

## 4. Verification Checklist

After deployment:

```bash
# API is running
curl https://cirkle-products-api.marcusray.workers.dev/config

# Admin page is accessible
curl https://your-pages-domain.com/admin

# Webhook signature validation enabled
curl -X POST https://cirkle-products-api.marcusray.workers.dev/stripe/webhook \
  -H 'Content-Type: application/json' \
  -d '{}' | grep -E 'signature|webhook'
```

## 5. Environment Variables

**Worker Secrets** (via `wrangler secret put`):
- `STRIPE_SECRET_KEY` - From Stripe Dashboard
- `STRIPE_WEBHOOK_SECRET` - From Stripe Webhooks endpoint
- `RESEND_API_KEY` - From Resend Dashboard

**Variables** (in `wrangler.toml` or env vars):
- `STRIPE_PUBLISHABLE_KEY` - From Stripe Dashboard (safe to expose)

## 6. Testing Email Delivery

Test the complete email flow:

```bash
# Send verification code
curl -X POST https://cirkle-products-api.marcusray.workers.dev/send-verification \
  -H 'Content-Type: application/json' \
  -d '{"email": "test@example.com"}'

# Test product email delivery
curl -X POST https://cirkle-products-api.marcusray.workers.dev/admin/test-product-email \
  -H 'Content-Type: application/json' \
  -d '{"email": "test@example.com"}'
```

## 7. Monitoring & Logs

View worker logs:
```bash
wrangler tail
```

View in Cloudflare Dashboard:
- Workers → cirkle-products-api → Real-time logs
- Pages → cirklewebsite → Analytics

## 8. Next Steps

1. **Deploy Pages:** Set up Cloudflare Pages with this repository
2. **Configure Routes:** Point your domain to the correct service
3. **Test Checkout:** Make a test payment with Stripe test card `4242 4242 4242 4242`
4. **Monitor Emails:** Check that product delivery emails are sent
5. **Review Logs:** Ensure no errors in worker logs

---

**Support:** For issues, check worker logs with `wrangler tail`
