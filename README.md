# Cirkle Website (Static HTML/CSS/JS)

Complete custom website build with:
- Animated dark theme similar to your reference style
- Full multi-page navigation (Home, Resources, Products, Corporate pages)
- Footer structure matching your screenshot
- Admin portal at `admin/index.html`
- Payhip product syncing + Payhip checkout redirection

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
- Set Payhip shop URL
- Set Payhip products feed URL (JSON)
- Configure sync interval
- Trigger sync now
- Save manual fallback products
- Open your backup portal link

## Payhip Sync Notes
This static site syncs products from a JSON feed URL that you provide in admin.

Expected product fields (any equivalent names work):
- `id`
- `title` or `name`
- `description`
- `price`
- `image` / `image_url`
- `checkoutUrl` / `checkout_url` / `url`

When users click Purchase, they are redirected to that product’s Payhip checkout URL.

## Important Limitation
If Payhip blocks cross-origin feed requests from browsers (CORS/Cloudflare), direct auto-sync may fail.

Fallback included:
- Use Manual Product Fallback in admin to paste product JSON.

If you want guaranteed auto-sync regardless of CORS, add a tiny backend proxy endpoint that fetches Payhip server-side and returns JSON to this site.
