# Cirkle Website (Static HTML/CSS/JS)

Complete custom website build with:
- Animated dark theme similar to your reference style
- Full multi-page navigation (Home, Resources, Products, Corporate pages)
- Footer structure matching your screenshot
- Admin portal at `admin/index.html`
- Worker-backed product syncing + Stripe checkout redirection

## Pages
- `index.html`
- `products.html`
- `admin/index.html`
- `resources/*.html`
- `careers.html`, `contact.html`, `about-us.html`, `szimon-ai.html`
- `legal/privacy-policy.html`, `legal/terms-of-service.html`

## Local Run

```bash
python3 -m http.server 8080
```

Then open:
- `http://localhost:8080/index.html`
- `http://localhost:8080/admin/index.html`

## Admin Portal
Default password: `cirkle-admin`

In admin you can:
- Change hero branding/text/buttons
- Set storefront link settings
- Configure product source settings
- Configure sync interval
- Trigger sync now
- Save manual fallback products
- Open your backup portal link

## Product Sync Notes
This static site syncs products from the Worker API.

Expected product fields (any equivalent names work):
- `id`
- `title` or `name`
- `description`
- `price`
- `image` / `image_url`
- `checkoutUrl` / `checkout_url` / `url`

When users click Purchase, products are added to basket and checkout is initiated through the Worker Stripe flow.

## Important Limitation
If the product API is unavailable, direct auto-sync may fail.

Fallback included:
- Use Manual Product Fallback in admin to paste product JSON.

For guaranteed sync reliability, keep product management in the Worker-backed admin flow.

## Production Checklist (Stripe + Email Fulfillment)

1. Configure Worker secrets (never commit secret values):

```bash
wrangler secret put STRIPE_SECRET_KEY
wrangler secret put RESEND_API_KEY
wrangler secret put STRIPE_WEBHOOK_SECRET
```

2. Stripe Dashboard webhook:
- Endpoint URL: `https://cirkle-products-api.marcusray.workers.dev/stripe/webhook`
- Events: `checkout.session.completed`
- Copy signing secret to `STRIPE_WEBHOOK_SECRET`.

3. Fulfillment smoke checks:
- Complete a real test payment and confirm one email only is sent.
- Reload success page with same `session_id` and confirm no duplicate send (idempotent fulfillment).
- Confirm purchased files are attached and account purchases are visible in `account.html`.

4. Deliverability baseline:
- Ensure SPF, DKIM, and DMARC are configured for `departments.cirkledevelopment.co.uk`.
- Keep sender addresses consistent:
	- Invoices: `invoices.finance@departments.cirkledevelopment.co.uk`
	- Account verification: `onlineaccount@departments.cirkledevelopment.co.uk`

5. Security note:
- If any secret was ever exposed in git history, rotate it immediately in provider dashboards and update Worker secrets.
