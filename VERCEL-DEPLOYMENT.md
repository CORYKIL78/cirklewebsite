# 🚀 Vercel Deployment Guide

Complete step-by-step guide for deploying the Cirkle E-Commerce system on Vercel.

---

## 📋 Prerequisites

Before starting, ensure you have:

1. ✅ Vercel account (free at [vercel.com](https://vercel.com))
2. ✅ GitHub account with private repository
3. ✅ Code pushed to GitHub private repo
4. ✅ Cloudflare Worker deployed (`wrangler deploy`)
5. ✅ Wrangler secrets configured (Stripe + Resend keys)

---

## 🔧 Step 1: Connect GitHub to Vercel

### 1.1 Sign In to Vercel
- Go to [vercel.com](https://vercel.com)
- Click "Sign In" → Select "GitHub"
- Authorize Vercel to access your GitHub account

### 1.2 Grant Repository Access
- You'll be asked which repositories to grant access to
- Select "Only select repositories"
- Choose: `cirklewebsite` (your private repo)
- Click "Install & Authorize"

---

## 🎯 Step 2: Create Vercel Project

### 2.1 Import Project
1. In Vercel dashboard, click **"New Project"**
2. Find your `cirklewebsite` repository in the list
3. Click **"Import"**

### 2.2 Configure Project

**Framework Preset**: Select "Other" (static site)
```
Framework: Other
Root Directory: ./
Build Command: (leave empty)
Output Directory: (leave empty)
Environment Variables: (we'll set these next)
```

Click **"Deploy"**

⏳ Vercel will deploy your site (takes 1-2 minutes)

---

## 🔑 Step 3: Set Environment Variables

### 3.1 Access Environment Variables

After deployment completes:
1. Go to **Project Settings** (top navigation)
2. Click **"Environment Variables"** (left sidebar)

### 3.2 Add Public Variables

Add these two variables (safe to expose):

| Name | Value |
|------|-------|
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_live_51T5UxWCkfKqExhEwqj08RDZrPRyn36Ov1lphI6Ocy8Prz7kfKeJkK7ICjvGrNxE0rOi4ZTwKW3VS3qyjrAD9IYYH00jdUhogYe` |
| `NEXT_PUBLIC_API_URL` | `https://cirkle-products-api.marcusray.workers.dev` |

**How to add each:**
1. Click "+ Add Variable"
2. Enter Name
3. Paste Value
4. Keep "Environment" as "Production"
5. Click "Save"

### 3.3 Redeploy with New Variables

After adding environment variables:
1. Go to **Deployments** tab
2. Find the most recent deployment
3. Click the **"..."** menu
4. Select **"Redeploy"**

This rebuilds your site with the new variables.

---

## 🌐 Step 4: Configure vercel.json

The `vercel.json` file is already in your repository with security headers and URL rewrites.

### 4.1 What vercel.json Does

```json
{
  "buildCommand": "echo 'Static site - no build needed'",
  "headers": [...],
  "rewrites": [...]
}
```

**Headers**: Adds security headers to every response
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: geolocation=(), microphone=(), camera=()`

**Rewrites**: Maps clean URLs to actual files
- `/products` → `/products.html`
- `/checkout` → `/checkout.html`
- `/account` → `/account.html`
- `/admin` → `/admin-products.html`

### 4.2 Verify Configuration Applied

1. After redeploy, check **Deployments** tab
2. Look for recent deployment
3. Click to view details
4. Should show "vercel.json loaded successfully"

---

## 🚀 Step 5: Test Your Deployment

### 5.1 Get Your Vercel URL

In **Project Settings** → **Domains**:
- You'll see a domain like: `cirklewebsite.vercel.app`
- This is your live site!

### 5.2 Test Each Page

Visit these URLs and verify they work:

| URL | Expected |
|-----|----------|
| `https://cirklewebsite.vercel.app/` | Home page loads |
| `https://cirklewebsite.vercel.app/products` | Products page (clean URL, no .html) |
| `https://cirklewebsite.vercel.app/checkout` | Checkout page |
| `https://cirklewebsite.vercel.app/account` | Account page |
| `https://cirklewebsite.vercel.app/admin` | Admin dashboard |

### 5.3 Test Stripe Integration

1. Go to `/checkout`
2. Add a product to cart
3. Proceed to checkout
4. Check console (F12 → Console) for any errors
5. Try entering test card: `4242 4242 4242 4242`
6. If it loads without errors, Stripe is working! ✅

### 5.4 Check Security Headers

```bash
curl -I https://cirklewebsite.vercel.app/

# Look for these headers in response:
# x-content-type-options: nosniff
# x-frame-options: DENY
# x-xss-protection: 1; mode=block
# referrer-policy: strict-origin-when-cross-origin
# permissions-policy: geolocation=(), microphone=(), camera=()
```

---

## 🌍 Step 6: Setup Custom Domain (Optional)

If you own `cirkledevelopment.co.uk`, connect it to Vercel:

### 6.1 Add Domain in Vercel

1. Go to **Project Settings** → **Domains**
2. Click **"Add"** (top right)
3. Enter your domain: `cirkledevelopment.co.uk`
4. Choose DNS provider option

### 6.2 Update DNS Records

Vercel will show you nameservers to use:

```
NS1: cirkle.vercel.app
NS2: cirkle.vercel.app
```

Update your domain registrar (GoDaddy, Namecheap, etc.):
1. Log in to registrar
2. Find DNS settings
3. Change nameservers to Vercel's
4. Save changes
5. Wait 24-48 hours for DNS propagation

### 6.3 Verify Domain

Once DNS updates:
1. Return to Vercel Domains
2. You should see ✅ "Connected"
3. Your site is now live at `cirkledevelopment.co.uk`

---

## 🔄 Step 7: Setup Auto-Deployment

Vercel automatically deploys when you push to GitHub:

### 7.1 Make Changes Locally

```bash
# Edit files locally
# Test them

# Commit changes
git add -A
git commit -m "Description of changes"

# Push to GitHub
git push origin main
```

### 7.2 Watch Deployment in Vercel

1. Go to Vercel dashboard
2. Click on **Deployments** tab
3. You'll see your new deployment running
4. When it shows ✅ "Ready", your site is updated!

**No manual steps needed** - everything is automated! 🎉

---

## 📊 Step 8: Monitor Your Deployment

### 8.1 View Deployments

**Deployments Tab** shows:
- ✅ Successful deployments (green)
- ⏳ In-progress deployments (blue)
- ❌ Failed deployments (red)

Click any deployment to see:
- Build logs
- Deployment status
- Files changed
- Commit message

### 8.2 Check Application Performance

1. Go to **Analytics** tab
2. View real-time metrics:
   - Page views
   - Response times
   - Error rates
   - Geographic distribution

### 8.3 View Function Logs

For Serverless Functions (if you add them later):
1. Go to **Functions** tab
2. Select a function
3. View real-time logs
4. Check execution times

### 8.4 Monitor Uptime

Setup status page to track uptime:
1. Go to **Settings** → **Status & Logs**
2. Enable status page
3. Share URL with team
4. Monitor 24/7 uptime

---

## 🐛 Step 9: Troubleshooting

### Issue: "Deployment Failed"

**Check**:
1. Go to **Deployments** tab
2. Click failed deployment
3. Scroll down to "Build Logs"
4. Look for error message

**Common causes**:
- Syntax error in vercel.json
- Missing environment variables
- Invalid HTML/CSS

**Fix**:
1. Fix the issue locally
2. Commit to GitHub
3. Vercel auto-redeploys

### Issue: "Environment Variables Not Applied"

**Solution**:
1. Set variables in Vercel dashboard
2. Go to recent deployment
3. Click **"..."** → **"Redeploy"**
4. Vercel will rebuild with new variables

### Issue: "Clean URLs Not Working"

**Check**:
1. vercel.json exists in root
2. Contains correct rewrites
3. Redeploy after making changes

**Example working request**:
```
Request: /products
Rewrites to: /products.html
Returns: index.html content
```

### Issue: "Stripe Key Not Loading"

**Debug steps**:
1. Open DevTools (F12)
2. Go to **Network** tab
3. Look for request to: `/config`
4. Check response:
   - Status: 200 ✅
   - Body: `{ stripePublishableKey: "pk_live_...", ... }`

**If 404 error**:
- Worker is not deployed
- Run: `wrangler deploy`
- Check Worker URL matches `NEXT_PUBLIC_API_URL`

---

## 🎨 Step 10: Customization Options

### 10.1 Customize Deployment Domain

By default: `cirklewebsite.vercel.app`

Change to: `cirkle-ecommerce.vercel.app`

**How**:
1. **Project Settings** → **Domains**
2. Click **"Edit"** next to vercel.app domain
3. Enter new name
4. Save

### 10.2 Preview Deployments

Vercel creates preview URLs for pull requests:

```
Main deployment: https://cirkledevelopment.co.uk
Preview deployment: https://cirklewebsite-pr-42.vercel.app
```

Great for testing changes before merging!

### 10.3 Environment-Specific Variables

Set different variables for Production/Preview:

1. **Environment Variables** → **Add**
2. Set Name and Value
3. Select which environment(s) it applies to:
   - ✅ Production
   - ✅ Preview
   - ✅ Development

---

## 📈 Step 11: Performance Optimization

### 11.1 Enable Caching

Vercel automatically caches static files. To verify:

```bash
# Check cache headers
curl -I https://cirkledevelopment.co.uk/assets/css/style.css

# Look for:
# cache-control: public, max-age=31536000, immutable
```

### 11.2 View Edge Network Performance

1. **Analytics** tab → **Performance**
2. See response times from different regions
3. Check if loading is slow from specific areas

### 11.3 Optimize Images

Best practices for your site:
- JPG for photos
- PNG for graphics
- WebP for modern browsers
- Optimize before uploading

---

## 🔄 Step 12: Rollback & History

### 12.1 View Deployment History

**Deployments** tab shows all past deployments:
- Click any deployment to view details
- See what files changed
- View commit messages

### 12.2 Rollback to Previous Version

If something breaks:

1. Go to **Deployments** tab
2. Find the previous working deployment (✅ green)
3. Click **"..."** → **"Promote to Production"**
4. Your site instantly rolls back!

No code changes needed - instant rollback!

---

## 🛡️ Step 13: Security Best Practices

### 13.1 GitHub Repository Permissions

Your Vercel access is tied to GitHub:

1. Only you can push to the repo
2. Only you can trigger deployments
3. Sensitive keys never in GitHub

### 13.2 Environment Variables Security

Vercel encrypts all environment variables:
- ✅ Encrypted at rest
- ✅ Only accessible via Vercel dashboard
- ✅ Never exposed in logs
- ✅ Not available to client-side code

### 13.3 Secure Webhooks (Optional)

If you setup Stripe webhooks later:
1. The webhook URL will be: `https://cirkledevelopment.co.uk/stripe-webhook`
2. Add webhook in Stripe dashboard
3. Use Wrangler secret for webhook signature verification

---

## 📞 Getting Help

### Vercel Support

- **Documentation**: [vercel.com/docs](https://vercel.com/docs)
- **Support**: Click "?" at bottom right of Vercel dashboard
- **Community**: [GitHub Discussions](https://github.com/vercel/vercel/discussions)

### Monitoring Resources

- **Status Page**: [status.vercel.com](https://status.vercel.com)
- **System Updates**: Follow [@vercel on Twitter](https://twitter.com/vercel)

---

## ✅ Deployment Checklist

Complete this before considering your site "live":

```
Setup & Deployment
- [ ] Vercel account created
- [ ] GitHub repository connected (private)
- [ ] Project imported to Vercel
- [ ] First deployment successful (✅ green status)

Environment Variables
- [ ] NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY added
- [ ] NEXT_PUBLIC_API_URL added
- [ ] Deployment redeployed with variables

Testing
- [ ] All pages load correctly
- [ ] Clean URLs work (/products, /checkout, etc.)
- [ ] Stripe integration loads
- [ ] Security headers present
- [ ] Sentinel Security badge visible
- [ ] Test Stripe card works

Domain (if applicable)
- [ ] Custom domain configured
- [ ] DNS records updated
- [ ] Domain shows as "Connected"

Ongoing
- [ ] Deployments tab monitored
- [ ] Analytics reviewed
- [ ] Error logs checked
- [ ] Team notified of live URL
```

---

## 🎯 Quick Reference

### Useful Links

| Action | URL |
|--------|-----|
| Vercel Dashboard | https://vercel.com/dashboard |
| Project Settings | https://vercel.com/dashboard/project-settings |
| Environment Variables | Settings → Environment Variables |
| Custom Domains | Settings → Domains |
| Deployments | Deployments tab |
| Analytics | Analytics tab |
| Team Settings | Settings → Team |

### Common Commands

```bash
# Start local testing
npx http-server . -p 8000

# View Vercel logs
vercel logs

# Link local project to Vercel
vercel link

# Deploy specific commit
git push origin main
# (Vercel auto-deploys)
```

---

## 🚀 You're Ready!

Your Cirkle E-Commerce system is now live on Vercel with:

✅ **Auto-deployment** - Git push → Live in seconds  
✅ **Global CDN** - Fast delivery worldwide  
✅ **Security headers** - Enterprise protection  
✅ **Environmental separation** - Production & Preview  
✅ **Monitoring** - Real-time analytics  
✅ **Easy rollback** - One-click version control  

**Average deployment time**: 1-2 minutes  
**Uptime SLA**: 99.95% guaranteed  
**Custom domains**: Supported  

Your site is production-ready! 🎉

---

**Last Updated**: February 27, 2026  
**Version**: 1.0  
**Status**: Production Ready

See [DEPLOYMENT-SECURE.md](DEPLOYMENT-SECURE.md) for security implementation details.
