# Product Management Dashboard - Complete Setup Guide

## Overview
This is a complete product management system for your Cirkle website:
- **Dashboard UI**: Add, edit, delete products with rich markdown descriptions
- **Cloudflare Workers API**: Serverless backend with KV storage
- **Integration**: Button in your staff portal that opens the product manager with a cool loading screen

---

## Files Created

### 1. `product-dashboard.html`
The main product manager interface. Includes:
- Add new products (title, price, 2 images, markdown description)
- Rich markdown editor with toolbar
- Live preview of markdown
- View all products
- Edit and delete products
- Image upload with base64 encoding

**Location:** Deploy to `https://cirkledevelopment.co.uk/product-dashboard.html`

### 2. `worker-products-api.js`
Cloudflare Workers script. Handles:
- `GET /products` - List all products
- `POST /products` - Create product
- `PUT /products/:id` - Update product
- `DELETE /products/:id` - Delete product

**Location:** Deploy to Cloudflare Workers

### 3. `wrangler.toml`
Configuration file for Cloudflare Workers deployment.

### 4. `PRODUCT-DASHBOARD-INTEGRATION.md`
HTML/CSS/JS code to integrate into your existing staff portal.

---

## Step-by-Step Deployment

### Step 1: Deploy Cloudflare Worker

```bash
# Install wrangler if you don't have it
npm install -g @cloudflare/wrangler

# Login to Cloudflare
wrangler login

# Create a KV namespace for products
wrangler kv namespace create PRODUCTS_KV
# Note the namespace ID returned (looks like: a35ef17e97ff4b1da8fadb22e2be51c4)

# Update wrangler.toml with your namespace ID
# Copy the ID from the output above into the kv_namespaces binding

# Deploy the worker
wrangler deploy
```

Your worker has been deployed to: `https://cirkle-products-api.marcusray.workers.dev`

### Step 2: Update Product Dashboard API URL (ALREADY DONE ✅)

The API URL in `product-dashboard.html` has been automatically updated to:

```javascript
const API_URL = 'https://cirkle-products-api.marcusray.workers.dev';
```

**Optional: Use a Custom Domain**

If you want to use a custom domain like `products-api.cirkledevelopment.co.uk`:
1. Make sure Cloudflare manages your DNS for `cirkledevelopment.co.uk`
2. Update `wrangler.toml` with your custom route:
   ```toml
   [[routes]]
   pattern = "products-api.cirkledevelopment.co.uk/*"
   zone_name = "cirkledevelopment.co.uk"
   ```
3. Run `wrangler deploy` again
4. Update `API_URL` in `product-dashboard.html` to use the custom domain

### Step 3: Deploy Product Dashboard HTML

Upload `product-dashboard.html` to your main website:
```
https://cirkledevelopment.co.uk/product-dashboard.html
```

**Option A: Upload to GitHub (portal repo)**
Since your portal website is on GitHub, you can:
1. Push `product-dashboard.html` to your `timeclock-website` repo
2. Enable GitHub Pages if not already enabled
3. It will be available at `https://portal.cirkledevelopment.co.uk/product-dashboard.html`

**Option B: Upload to your main website**
Upload directly to `cirkledevelopment.co.uk` hosting

### Step 4: Integrate into Staff Portal

In your staff portal (`portal.cirkledevelopment.co.uk`), add the integration code from `PRODUCT-DASHBOARD-INTEGRATION.md`:

1. **Add the button** to your dashboard nav
2. **Add the CSS** to your stylesheet
3. **Add the HTML** (loading overlay + iframe container)
4. **Add the JavaScript** (open/close handlers)
5. **Update the iframe src** to point to your product-dashboard.html location

---

## Usage Flow

### For Admin (Staff Portal):
1. Login to staff portal
2. Click "📦 Product Manager" button
3. Cool loading screen appears (1.5 seconds)
4. Product dashboard opens in modal

### Creating a Product:
1. Click "➕ Add Product" tab
2. Fill in:
   - Title (e.g., "SZimon AI License")
   - Price in EUR (e.g., 49.99)
   - Cover Image (main product image)
   - Banner Image (hero/promotional image)
   - Description using markdown toolbar or plain markdown
3. Click "✨ Publish Product"
4. Automatically switches to "📋 All Products" tab
5. New product appears in the grid

### Markdown Features:
- `# Heading 1`, `## Heading 2`, `### Heading 3`
- `**bold**` and `*italic*`
- `- bullet points`
- `1. numbered lists`
- `` `inline code` ``
- ` ```code block``` `
- `[link text](url)`

Live preview updates as you type.

---

## User Credentials

**Admin Password:** `cirkle-admin` (change this in your staff portal)

The product dashboard inherits authentication from your staff portal - users must already be logged in to staff portal to access products.

---

## Data Storage

### Cloudflare KV Structure:
```json
{
  "products_list": [
    {
      "id": "prod_1708943451234",
      "title": "SZimon AI License",
      "price": 49.99,
      "currency": "EUR",
      "description": "# Full AI Suite\nPowerful...",
      "coverImage": "data:image/png;base64,iVBORw0KGgo...",
      "bannerImage": "data:image/png;base64,iVBORw0KGgo...",
      "createdAt": "2024-02-26T10:30:12.345Z",
      "updatedAt": "2024-02-26T10:45:00.000Z"
    }
  ]
}
```

**Note:** Images are stored as base64 strings in KV. This is simple but can increase KV storage usage. Total KV storage: ~500MB free tier.

---

## Next Steps (Optional Enhancements)

1. **Categories/Tags** - Add product categorization
2. **Search/Filter** - Add search in products list
3. **Bulk Upload** - CSV import for multiple products
4. **Image Optimization** - Compress images before upload
5. **Analytics** - Track product views on public site
6. **Webhook Integration** - Trigger actions on product publish
7. **Backup/Export** - Download all products as JSON

---

## Troubleshooting

### "Failed to load products" in dashboard
- Check worker is deployed: `wrangler deployments list`
- Check KV namespace binding is correct in wrangler.toml
- Check CORS: Worker API should return `Access-Control-Allow-Origin: *`

### Images not showing in preview
- File size too large? (Max 100KB recommended)
- Format supported? (PNG, JPG, WebP only)
- Browser console for errors (F12)

### Loading screen takes too long
- Adjust timeout in integration JavaScript (default 1.5s)
- Check iframe src is correct and accessible

### API 404 errors
- Update `API_URL` in product-dashboard.html to match deployed worker
- Worker route must match your domain
- Check worker status in Cloudflare dashboard

---

## Environment Variables (for team)

When deploying:
- `PRODUCTS_KV` - KV Namespace ID (required)
- Worker must be public (no authentication)
- CORS headers automatically set

---

## Support Resources

- **Cloudflare Workers Docs:** https://developers.cloudflare.com/workers/
- **KV Namespace Guide:** https://developers.cloudflare.com/kv/
- **Marked.js (Markdown):** https://marked.js.org/
- **Wrangler CLI:** https://github.com/cloudflare/workers-sdk

---

**Created:** February 26, 2024
**Version:** 1.0
**Status:** Ready for deployment
