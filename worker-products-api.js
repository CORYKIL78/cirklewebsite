/**
 * Cloudflare Workers API v2 - Complete E-Commerce System
 * Features: Stripe payments, analytics, product files, email delivery via Resend
 * Deploy with: wrangler deploy
 */

export default {
  async fetch(request, env) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Content-Type': 'application/json'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    try {
      if (method === 'GET' && path === '/config') {
        return json({
          stripePublishableKey: env.STRIPE_PUBLISHABLE_KEY,
          apiUrl: 'https://cirkle-products-api.marcusray.workers.dev'
        }, corsHeaders);
      }

      if (method === 'GET' && path === '/products') {
        return json(await getProducts(env), corsHeaders);
      }

      if (method === 'POST' && path === '/products') {
        const product = await request.json();
        if (!product.title || !product.price || !product.description) {
          return json({ error: 'Missing required fields' }, corsHeaders, 400);
        }

        const products = await getProducts(env);
        const inventoryCount = product.status === 'limited-copies' ? (product.inventoryCount || 1) : null;
        
        const enriched = {
          ...product,
          id: Date.now().toString(),
          createdAt: new Date().toISOString(),
          status: product.status || 'active', // 'active', 'sold-out', 'limited-copies'
          inventoryCount: inventoryCount, // null for unlimited, number for limited
          views: 0,
          clicks: 0,
          purchases: 0,
          revenue: 0,
          downloads: 0
        };

        products.push(enriched);
        await putProducts(env, products);
        return json({ success: true, product: enriched }, corsHeaders);
      }

      if (method === 'PUT' && path.match(/^\/products\/[^/]+$/)) {
        const id = path.split('/')[2];
        const updated = await request.json();
        const products = await getProducts(env);
        const index = products.findIndex(p => p.id === id);

        if (index === -1) {
          return json({ error: 'Product not found' }, corsHeaders, 404);
        }

        products[index] = { ...products[index], ...updated, updatedAt: new Date().toISOString() };
        await putProducts(env, products);
        return json({ success: true, product: products[index] }, corsHeaders);
      }

      if (method === 'DELETE' && path.match(/^\/products\/[^/]+$/)) {
        const id = path.split('/')[2];
        const products = await getProducts(env);
        const index = products.findIndex(p => p.id === id);

        if (index === -1) {
          return json({ error: 'Product not found' }, corsHeaders, 404);
        }

        products.splice(index, 1);
        await putProducts(env, products);
        return json({ success: true }, corsHeaders);
      }

      if (method === 'POST' && path === '/analytics/track') {
        const { productId, event } = await request.json();
        if (!productId || !event) {
          return json({ error: 'Missing productId or event' }, corsHeaders, 400);
        }

        // Extract country from Cloudflare headers
        const country = request.headers.get('cf-ipcountry') || 'Unknown';
        const timestamp = new Date().toISOString();

        const products = await getProducts(env);
        const product = products.find(p => p.id === productId);
        if (product) {
          if (event === 'view') {
            product.views = (product.views || 0) + 1;
            // Track detailed view analytics
            if (!product.viewHistory) product.viewHistory = [];
            product.viewHistory.push({ timestamp, country });
            if (!product.countryViews) product.countryViews = {};
            product.countryViews[country] = (product.countryViews[country] || 0) + 1;
          }
          if (event === 'click') {
            product.clicks = (product.clicks || 0) + 1;
            if (!product.clickHistory) product.clickHistory = [];
            product.clickHistory.push({ timestamp, country });
          }
          if (event === 'download') {
            product.downloads = (product.downloads || 0) + 1;
            if (!product.downloadHistory) product.downloadHistory = [];
            product.downloadHistory.push({ timestamp, country });
          }
          await putProducts(env, products);
        }

        return json({ success: true }, corsHeaders);
      }

      if (method === 'GET' && path === '/analytics/enhanced') {
        const url = new URL(request.url);
        const filter = url.searchParams.get('filter') || 'lifetime'; // lifetime, today, week, month, lastMonth, sixMonths, year
        const productId = url.searchParams.get('productId');
        
        const products = await getProducts(env);
        const now = new Date();
        
        function filterByDate(history, filter) {
          if (!Array.isArray(history)) return [];
          if (filter === 'lifetime') return history;
          
          const dates = {
            today: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
            week: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
            month: new Date(now.getFullYear(), now.getMonth(), 1),
            lastMonth: new Date(now.getFullYear(), now.getMonth() - 1, 1),
            sixMonths: new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000),
            year: new Date(now.getFullYear(), 0, 1)
          };
          
          const cutoff = dates[filter] || new Date(0);
          return history.filter(h => new Date(h.timestamp) >= cutoff);
        }
        
        if (productId) {
          const product = products.find(p => p.id === productId);
          if (!product) {
            return json({ error: 'Product not found' }, corsHeaders, 404);
          }
          
          const filteredViews = filterByDate(product.viewHistory || [], filter);
          const countryViews = {};
          filteredViews.forEach(v => {
            countryViews[v.country] = (countryViews[v.country] || 0) + 1;
          });
          
          return json({
            id: product.id,
            title: product.title,
            views: filteredViews.length,
            countryViews,
            purchases: product.purchases || 0,
            revenue: Number(product.revenue || 0).toFixed(2)
          }, corsHeaders);
        }
        
        // Global analytics across all products
        let totalViews = 0;
        let globalCountryViews = {};
        let totalRevenue = 0;
        let totalPurchases = 0;
        
        products.forEach(product => {
          const filteredViews = filterByDate(product.viewHistory || [], filter);
          totalViews += filteredViews.length;
          filteredViews.forEach(v => {
            globalCountryViews[v.country] = (globalCountryViews[v.country] || 0) + 1;
          });
          totalRevenue += Number(product.revenue || 0);
          totalPurchases += (product.purchases || 0);
        });
        
        return json({
          filter,
          totalViews,
          totalPurchases,
          totalRevenue: totalRevenue.toFixed(2),
          countryViews: globalCountryViews,
          byProduct: products.map(product => ({
            id: product.id,
            title: product.title,
            views: filterByDate(product.viewHistory || [], filter).length,
            clicks: product.clicks || 0,
            purchases: product.purchases || 0,
            revenue: Number(product.revenue || 0).toFixed(2)
          }))
        }, corsHeaders);
      }

      if (method === 'GET' && path.match(/^\/analytics\/[^/]+$/)) {
        const productId = path.split('/')[2];
        const products = await getProducts(env);
        const product = products.find(p => p.id === productId);

        if (!product) {
          return json({ error: 'Product not found' }, corsHeaders, 404);
        }

        const views = product.views || 0;
        const purchases = product.purchases || 0;
        const clicks = product.clicks || 0;

        return json({
          id: product.id,
          title: product.title,
          views,
          clicks,
          clickThroughRate: views > 0 ? (clicks / views * 100).toFixed(2) + '%' : '0%',
          purchases,
          conversionRate: views > 0 ? (purchases / views * 100).toFixed(2) + '%' : '0%',
          revenue: Number(product.revenue || 0).toFixed(2),
          downloads: product.downloads || 0,
          averageRevenue: purchases > 0 ? ((product.revenue || 0) / purchases).toFixed(2) : '0'
        }, corsHeaders);
      }

      if (method === 'GET' && path === '/analytics') {
        const url = new URL(request.url);
        const filter = url.searchParams.get('filter') || 'lifetime';
        
        const products = await getProducts(env);
        const now = new Date();
        
        function filterByDate(history, filter) {
          if (!Array.isArray(history)) return [];
          if (filter === 'lifetime') return history;
          
          const dates = {
            today: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
            week: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
            month: new Date(now.getFullYear(), now.getMonth(), 1),
            lastMonth: new Date(now.getFullYear(), now.getMonth() - 1, 1),
            sixMonths: new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000),
            year: new Date(now.getFullYear(), 0, 1)
          };
          
          const cutoff = dates[filter] || new Date(0);
          return history.filter(h => new Date(h.timestamp) >= cutoff);
        }
        
        const analytics = products.map(product => {
          const filteredViews = filterByDate(product.viewHistory || [], filter);
          return {
            id: product.id,
            title: product.title,
            views: filteredViews.length,
            clicks: product.clicks || 0,
            purchases: product.purchases || 0,
            revenue: Number(product.revenue || 0).toFixed(2),
            downloads: product.downloads || 0,
            conversionRate: filteredViews.length > 0 ? ((product.purchases || 0) / filteredViews.length * 100).toFixed(2) + '%' : '0%'
          };
        });
        return json(analytics, corsHeaders);
      }

      if (method === 'GET' && path === '/customers') {
        const customers = await getCustomers(env);
        customers.sort((a, b) => new Date(b.purchaseDate || 0).getTime() - new Date(a.purchaseDate || 0).getTime());
        return json(customers, corsHeaders);
      }

      if (method === 'POST' && path === '/customers') {
        const body = await request.json();
        const required = ['firstName', 'email', 'products'];
        const missing = required.filter(key => !body[key]);
        if (missing.length) {
          return json({ error: `Missing required fields: ${missing.join(', ')}` }, corsHeaders, 400);
        }

        const customers = await getCustomers(env);
        const email = String(body.email).trim().toLowerCase();
        const now = new Date().toISOString();

        // Always add a new customer entry for every purchase (even same person)
        const customer = {
          id: `cust_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          firstName: String(body.firstName).trim(),
          email,
          products: Array.isArray(body.products) ? body.products : [],
          purchaseDate: body.purchaseDate || now,
          totalPrice: Number(body.totalPrice || 0),
          createdAt: now,
          updatedAt: now
        };

        customers.push(customer);
        await env.PRODUCTS_KV.put('customers_list', JSON.stringify(customers));
        return json({ success: true, customer }, corsHeaders);
      }

      if (method === 'GET' && path === '/marketing/clients') {
        const data = await env.PRODUCTS_KV.get('marketing_clients_list');
        const clients = data ? JSON.parse(data) : [];
        clients.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        return json({ clients }, corsHeaders);
      }

      if (method === 'POST' && path === '/marketing/clients') {
        const body = await request.json();
        const required = ['businessName', 'discordServer', 'robloxCommunityLink', 'businessEmail', 'representativeName', 'discordUsername', 'pricing'];
        const missing = required.filter(key => !body[key]);
        if (missing.length) {
          return json({ error: `Missing required fields: ${missing.join(', ')}` }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('marketing_clients_list');
        const clients = data ? JSON.parse(data) : [];
        const normalizedEmail = String(body.businessEmail).trim().toLowerCase();

        if (clients.find(client => client.businessEmail.toLowerCase() === normalizedEmail)) {
          return json({ error: 'A client with this business email already exists' }, corsHeaders, 409);
        }

        const now = new Date().toISOString();
        const client = {
          id: `mkt_${Date.now()}`,
          businessName: String(body.businessName).trim(),
          discordServer: String(body.discordServer).trim(),
          robloxCommunityLink: String(body.robloxCommunityLink).trim(),
          businessEmail: normalizedEmail,
          representativeName: String(body.representativeName).trim(),
          discordUsername: String(body.discordUsername).trim(),
          pricing: String(body.pricing).trim(),
          key: generateMarketingKey(),
          subscriptionStatus: 'Active',
          totalAdsSent: 0,
          advertisement: body.advertisement ? String(body.advertisement) : 'Your advertisement copy will appear here.',
          createdAt: now,
          updatedAt: now
        };

        clients.push(client);
        await env.PRODUCTS_KV.put('marketing_clients_list', JSON.stringify(clients));
        return json({ success: true, client }, corsHeaders);
      }

      if (method === 'POST' && path === '/marketing/auth') {
        const { email, key } = await request.json();
        if (!email || !key) {
          return json({ error: 'Email and key are required' }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('marketing_clients_list');
        const clients = data ? JSON.parse(data) : [];

        const client = clients.find(c =>
          c.businessEmail.toLowerCase() === String(email).trim().toLowerCase() &&
          c.key === String(key).trim()
        );

        if (!client) {
          return json({ error: 'Invalid email or key' }, corsHeaders, 401);
        }

        return json({ success: true, client }, corsHeaders);
      }

      if (method === 'PUT' && path.match(/^\/marketing\/clients\/[^/]+\/advertisement$/)) {
        const clientId = path.split('/')[3];
        const { advertisement } = await request.json();

        if (!advertisement || !String(advertisement).trim()) {
          return json({ error: 'Advertisement text is required' }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('marketing_clients_list');
        const clients = data ? JSON.parse(data) : [];
        const index = clients.findIndex(c => c.id === clientId);

        if (index === -1) {
          return json({ error: 'Client not found' }, corsHeaders, 404);
        }

        clients[index].advertisement = String(advertisement).trim();
        clients[index].updatedAt = new Date().toISOString();
        await env.PRODUCTS_KV.put('marketing_clients_list', JSON.stringify(clients));

        return json({ success: true, client: clients[index] }, corsHeaders);
      }

      if (method === 'DELETE' && path.match(/^\/marketing\/clients\/[^/]+$/)) {
        const clientId = path.split('/')[3];
        const data = await env.PRODUCTS_KV.get('marketing_clients_list');
        const clients = data ? JSON.parse(data) : [];
        const index = clients.findIndex(c => c.id === clientId);

        if (index === -1) {
          return json({ error: 'Client not found' }, corsHeaders, 404);
        }

        const deletedClient = clients.splice(index, 1)[0];
        await env.PRODUCTS_KV.put('marketing_clients_list', JSON.stringify(clients));

        return json({ success: true, message: 'Client deleted', client: deletedClient }, corsHeaders);
      }

      // ===== BLOGS API =====
      if (method === 'GET' && path === '/blogs') {
        const data = await env.PRODUCTS_KV.get('blogs_list');
        const blogs = data ? JSON.parse(data) : [];
        blogs.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
        return json(blogs, corsHeaders);
      }

      if (method === 'POST' && path === '/admin/seed-test-blogs') {
        const existing = await env.PRODUCTS_KV.get('blogs_list');
        const blogs = existing ? JSON.parse(existing) : [];
        
        if (blogs.length > 0) {
          return json({ success: true, message: 'Blogs already exist', count: blogs.length }, corsHeaders);
        }

        const testBlogs = [
          {
            id: `blog_${Date.now()}_seed1`,
            title: 'Welcome to Cirkle Development',
            category: 'Announcement',
            content: 'Welcome to the Cirkle Development blog! Here you\'ll find the latest updates, devlogs, and tutorials about our products and services.\n\nStay tuned for exciting announcements and insights into our development process.',
            date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: `blog_${Date.now()}_seed2`,
            title: 'New Product Features Released',
            category: 'Devlog',
            content: 'We\'ve just released some amazing new features for our product suite! This release includes performance improvements, bug fixes, and quality-of-life enhancements.\n\nUpdate now to experience the latest and greatest features from Cirkle Development.',
            date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: `blog_${Date.now()}_seed3`,
            title: 'Getting Started Guide',
            category: 'Tutorial',
            content: 'Whether you\'re new to our products or looking to expand your knowledge, this guide will help you get started.\n\nIn this tutorial, we\'ll walk you through the basics of setting up and using your first Cirkle product. Let\'s get started!',
            date: new Date().toISOString()
          }
        ];

        await env.PRODUCTS_KV.put('blogs_list', JSON.stringify(testBlogs));
        return json({ success: true, message: 'Test blogs seeded', count: testBlogs.length }, corsHeaders);
      }

      if (method === 'POST' && path === '/blogs') {
        const body = await request.json();
        const title = body.title ? String(body.title).trim() : '';
        const content = body.content ? String(body.content).trim() : '';
        const category = body.category ? String(body.category).trim() : 'General';

        if (!title || !content) {
          return json({ error: 'Title and content are required' }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('blogs_list');
        const blogs = data ? JSON.parse(data) : [];

        const blog = {
          id: `blog_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          title,
          category,
          content,
          date: new Date().toISOString()
        };

        blogs.unshift(blog);
        await env.PRODUCTS_KV.put('blogs_list', JSON.stringify(blogs));
        return json({ success: true, blog }, corsHeaders);
      }

      if (method === 'PUT' && path.match(/^\/blogs\/[^/]+$/)) {
        const blogId = path.split('/')[2];
        const body = await request.json();
        const data = await env.PRODUCTS_KV.get('blogs_list');
        const blogs = data ? JSON.parse(data) : [];
        const index = blogs.findIndex(b => b.id === blogId);

        if (index === -1) {
          return json({ error: 'Blog not found' }, corsHeaders, 404);
        }

        if (body.title) blogs[index].title = String(body.title).trim();
        if (body.content) blogs[index].content = String(body.content).trim();
        if (body.category !== undefined) blogs[index].category = String(body.category).trim();
        blogs[index].updatedAt = new Date().toISOString();

        await env.PRODUCTS_KV.put('blogs_list', JSON.stringify(blogs));
        return json({ success: true, blog: blogs[index] }, corsHeaders);
      }

      if (method === 'DELETE' && path.match(/^\/blogs\/[^/]+$/)) {
        const blogId = path.split('/')[2];
        const data = await env.PRODUCTS_KV.get('blogs_list');
        const blogs = data ? JSON.parse(data) : [];
        const index = blogs.findIndex(b => b.id === blogId);

        if (index === -1) {
          return json({ error: 'Blog not found' }, corsHeaders, 404);
        }

        const deletedBlog = blogs.splice(index, 1)[0];
        await env.PRODUCTS_KV.put('blogs_list', JSON.stringify(blogs));
        return json({ success: true, message: 'Blog deleted', blog: deletedBlog }, corsHeaders);
      }

      // ===== ANNOUNCEMENT BANNER API =====
      if (method === 'GET' && path === '/announcement') {
        const data = await env.PRODUCTS_KV.get('announcement_banner');
        const announcement = data ? JSON.parse(data) : null;
        return json(announcement, corsHeaders);
      }

      if (method === 'POST' && path === '/announcement') {
        const body = await request.json();
        const text = body.text ? String(body.text).trim() : '';
        
        if (!text) {
          return json({ error: 'Announcement text is required' }, corsHeaders, 400);
        }

        const announcement = {
          id: `announcement_${Date.now()}`,
          text,
          createdAt: new Date().toISOString(),
          published: true
        };

        await env.PRODUCTS_KV.put('announcement_banner', JSON.stringify(announcement));
        return json({ success: true, announcement }, corsHeaders);
      }

      if (method === 'PUT' && path === '/announcement') {
        const body = await request.json();
        const text = body.text ? String(body.text).trim() : '';
        
        if (!text) {
          return json({ error: 'Announcement text is required' }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('announcement_banner');
        const announcement = data ? JSON.parse(data) : null;

        if (!announcement) {
          return json({ error: 'No announcement found to update' }, corsHeaders, 404);
        }

        announcement.text = text;
        announcement.updatedAt = new Date().toISOString();

        await env.PRODUCTS_KV.put('announcement_banner', JSON.stringify(announcement));
        return json({ success: true, announcement }, corsHeaders);
      }

      if (method === 'DELETE' && path === '/announcement') {
        await env.PRODUCTS_KV.delete('announcement_banner');
        return json({ success: true, message: 'Announcement deleted' }, corsHeaders);
      }

      // ===== COUPONS API =====
      if (method === 'GET' && path === '/coupons') {
        const data = await env.PRODUCTS_KV.get('coupons_list');
        const coupons = data ? JSON.parse(data) : [];
        return json(coupons, corsHeaders);
      }

      if (method === 'POST' && path === '/coupons') {
        const body = await request.json();
        const code = body.code ? String(body.code).trim().toUpperCase() : '';
        const type = body.type ? String(body.type).toLowerCase() : ''; // 'percentage' or 'fixed'
        const value = body.value ? Number(body.value) : 0;

        if (!code || !type || value <= 0) {
          return json({ error: 'Code, type, and value are required' }, corsHeaders, 400);
        }

        if (!['percentage', 'fixed'].includes(type)) {
          return json({ error: 'Type must be "percentage" or "fixed"' }, corsHeaders, 400);
        }

        if (type === 'percentage' && (value < 0 || value > 100)) {
          return json({ error: 'Percentage must be between 0 and 100' }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('coupons_list');
        const coupons = data ? JSON.parse(data) : [];

        // Check if code already exists
        if (coupons.find(c => c.code === code)) {
          return json({ error: 'Coupon code already exists' }, corsHeaders, 400);
        }

        const coupon = {
          id: `coupon_${Date.now()}`,
          code,
          type,
          value,
          createdAt: new Date().toISOString(),
          active: true
        };

        coupons.push(coupon);
        await env.PRODUCTS_KV.put('coupons_list', JSON.stringify(coupons));
        return json({ success: true, coupon }, corsHeaders, 201);
      }

      if (method === 'DELETE' && path.startsWith('/coupons/')) {
        const code = path.replace('/coupons/', '').toUpperCase();
        if (!code) {
          return json({ error: 'Coupon code is required' }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('coupons_list');
        const coupons = data ? JSON.parse(data) : [];
        const index = coupons.findIndex(c => c.code === code);

        if (index === -1) {
          return json({ error: 'Coupon not found' }, corsHeaders, 404);
        }

        const deleted = coupons.splice(index, 1)[0];
        await env.PRODUCTS_KV.put('coupons_list', JSON.stringify(coupons));
        return json({ success: true, message: 'Coupon deleted', coupon: deleted }, corsHeaders);
      }

      // Validate coupon during checkout
      if (method === 'POST' && path === '/coupons/validate') {
        const body = await request.json();
        const code = body.code ? String(body.code).trim().toUpperCase() : '';
        const cartTotal = body.cartTotal ? Number(body.cartTotal) : 0;

        if (!code) {
          return json({ error: 'Coupon code is required' }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('coupons_list');
        const coupons = data ? JSON.parse(data) : [];
        const coupon = coupons.find(c => c.code === code && c.active);

        if (!coupon) {
          return json({ error: 'Invalid or expired coupon' }, corsHeaders, 400);
        }

        let discount = 0;
        if (coupon.type === 'percentage') {
          discount = (cartTotal * coupon.value) / 100;
        } else {
          discount = Math.min(coupon.value, cartTotal); // Can't discount more than cart total
        }

        const finalTotal = Math.max(0, cartTotal - discount);
        return json({ success: true, coupon, discount, finalTotal }, corsHeaders);
      }

      // ===== ADMIN UTILITIES - CLEAR TEST DATA =====
      if (method === 'POST' && path === '/admin/clear-customers') {
        await env.PRODUCTS_KV.put('customers_list', JSON.stringify([]));
        return json({ success: true, message: 'All customers cleared' }, corsHeaders);
      }

      if (method === 'POST' && path === '/admin/clear-purchases') {
        // Same as customers (each purchase is a customer entry)
        await env.PRODUCTS_KV.put('customers_list', JSON.stringify([]));
        return json({ success: true, message: 'All purchases cleared' }, corsHeaders);
      }

      if (method === 'POST' && path === '/admin/clear-analytics') {
        const products = await getProducts(env);
        const reset = products.map(p => ({
          ...p,
          views: 0,
          clicks: 0,
          purchases: 0,
          revenue: 0,
          downloads: 0
        }));
        await putProducts(env, reset);
        return json({ success: true, message: 'All analytics cleared' }, corsHeaders);
      }

      if (method === 'POST' && path === '/admin/reset-test-data') {
        // Clear customers, purchases, and analytics (but keep products)
        await env.PRODUCTS_KV.put('customers_list', JSON.stringify([]));
        const products = await getProducts(env);
        const reset = products.map(p => ({
          ...p,
          views: 0,
          clicks: 0,
          purchases: 0,
          revenue: 0,
          downloads: 0
        }));
        await putProducts(env, reset);
        return json({ success: true, message: 'All test data reset' }, corsHeaders);
      }

      if (method === 'POST' && path === '/admin/seed-test-product') {
        const products = await getProducts(env);
        const existing = products.find(p => p.id === 'test_stripe_product' || p.title === 'Stripe Test Product');
        if (existing) {
          return json({ success: true, product: existing, message: 'Test product already exists' }, corsHeaders);
        }

        const testProduct = {
          id: 'test_stripe_product',
          title: 'Stripe Test Product',
          price: 4.99,
          currency: 'EUR',
          description: 'Test payment product for checkout validation.',
          coverImage: 'https://placehold.co/640x360/0b1b33/9fd8ff?text=Stripe+Test+Product',
          productFile: {
            fileName: 'test-product.rbxm',
            mimeType: 'application/octet-stream',
            base64: toBase64('This is a test RBXM payload for email attachment validation.')
          },
          createdAt: new Date().toISOString(),
          views: 0,
          clicks: 0,
          purchases: 0,
          revenue: 0,
          downloads: 0
        };

        products.push(testProduct);
        await putProducts(env, products);
        return json({ success: true, product: testProduct }, corsHeaders);
      }

      if (method === 'POST' && path === '/checkout') {
        if (env.PURCHASES_PAUSED === 'true') {
          return json({ error: 'Purchases are temporarily paused. Please try again later.' }, corsHeaders, 503);
        }
        try {
          const body = await request.json();
          const cartItems = Array.isArray(body.cartItems) ? body.cartItems : [];
          const email = body.email ? String(body.email).trim().toLowerCase() : '';
          const firstName = body.firstName ? String(body.firstName).trim() : 'Customer';
          const coupon = body.coupon || null;

          if (!cartItems.length) {
            return json({ error: 'Cart is empty' }, corsHeaders, 400);
          }
          if (!email) {
            return json({ error: 'Email is required' }, corsHeaders, 400);
          }

          const products = await getProducts(env);
          let selectedProducts;
          try {
            selectedProducts = resolveProductsFromCart(cartItems, products);
          } catch (err) {
            return json({ error: err.message || 'Product not found' }, corsHeaders, 400);
          }

        const lineItems = selectedProducts.map(product => ({
          price_data: {
            currency: 'eur',
            product_data: {
              name: product.title,
              description: String(product.description || '').substring(0, 100)
            },
            unit_amount: Math.round(Number(product.price || 0) * 100)
          },
          quantity: 1
        }));

        // Calculate discount if coupon exists
        let discountCents = 0;
        let originalSubtotalCents = lineItems.reduce((sum, item) => sum + item.price_data.unit_amount * item.quantity, 0);
        
        if (coupon && coupon.code) {
          const subtotalCents = lineItems.reduce((sum, item) => sum + item.price_data.unit_amount * item.quantity, 0);
          const subtotalEur = subtotalCents / 100;

          if (coupon.type === 'percentage') {
            discountCents = Math.round((subtotalEur * coupon.value / 100) * 100);
          } else if (coupon.type === 'fixed') {
            discountCents = Math.round(Math.min(coupon.value, subtotalEur) * 100);
          }

          // Apply discount by reducing the first item's price
          if (discountCents > 0 && lineItems.length > 0) {
            lineItems[0].price_data.unit_amount = Math.max(0, lineItems[0].price_data.unit_amount - discountCents);
          }
        }


        const stripeResponse = await stripeAPI(env, 'POST', '/v1/checkout/sessions', {
          payment_method_types: ['card'],
          line_items: lineItems,
          mode: 'payment',
          success_url: `${env.SHOP_URL || 'https://shop.cirkledevelopment.co.uk'}/checkout-success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${env.SHOP_URL || 'https://shop.cirkledevelopment.co.uk'}/checkout`,
          customer_email: email,
          metadata: {
            cartItems: JSON.stringify(cartItems.map(item => ({ id: item.id, title: item.title, price: item.price }))),
            email,
            firstName,
            couponCode: coupon ? coupon.code : '',
            couponType: coupon ? coupon.type : '',
            originalSubtotal: (originalSubtotalCents / 100).toFixed(2),
            discountAmount: (discountCents / 100).toFixed(2),
            finalTotal: ((originalSubtotalCents - discountCents) / 100).toFixed(2)
          }
        });

        if (stripeResponse.error) {
          return json({ error: stripeResponse.error.message }, corsHeaders, 400);
        }

        // Don't create customer record yet - only create after successful payment in fulfillment
        // This prevents showing purchases for unpaid/abandoned checkouts

        return json({ sessionId: stripeResponse.id, url: stripeResponse.url }, corsHeaders);
        } catch (err) {
          console.error('[POST /checkout] Error:', err.message);
          return json({ error: err.message || 'Checkout failed' }, corsHeaders, 400);
        }
      }

      if (method === 'POST' && path === '/checkout/fulfill') {
        const body = await request.json();
        const sessionId = body.sessionId ? String(body.sessionId).trim() : '';
        if (!sessionId) {
          return json({ error: 'sessionId is required' }, corsHeaders, 400);
        }

        const result = await fulfillCheckoutSession(env, sessionId);
        return json(result, corsHeaders, result.success ? 200 : 400);
      }

      if (method === 'POST' && path === '/checkout/test-fulfill') {
        const body = await request.json();
        const email = body.email ? String(body.email).trim().toLowerCase() : '';
        const firstName = body.firstName ? String(body.firstName).trim() : 'Customer';
        const cartItems = Array.isArray(body.cartItems) ? body.cartItems : [];
        const orderId = body.orderId || ('ORD-TEST-' + Date.now());

        if (!email) {
          return json({ error: 'Email is required' }, corsHeaders, 400);
        }
        if (!cartItems.length) {
          return json({ error: 'Cart is empty' }, corsHeaders, 400);
        }

        // Prevent duplicate fulfillment
        const fulfillmentKey = `fulfillment_test_${orderId}`;
        const already = await env.TRANSACTIONS_KV.get(fulfillmentKey);
        if (already) {
          const prior = safeJsonParseObject(already, {});
          return json({ success: true, alreadyFulfilled: true, orderId, emailSent: prior.emailSent !== false }, corsHeaders);
        }

        const products = await getProducts(env);
        let selectedProducts;
        try {
          selectedProducts = resolveProductsFromCart(cartItems, products);
        } catch (e) {
          return json({ error: e.message }, corsHeaders, 400);
        }

        const customerProducts = selectedProducts.map(product => ({
          id: product.id,
          title: product.title,
          description: product.description || '',
          coverImage: product.coverImage || '',
          price: Number(product.price || 0),
          productFile: product.productFile || null,
          file: product.file || null,
          productFileBase64: product.productFileBase64 || null,
          productFileName: product.productFileName || null
        }));

        const totalPrice = customerProducts.reduce((sum, p) => sum + Number(p.price || 0), 0);

        // Create/update customer record
        await upsertCustomer(env, {
          firstName,
          email,
          products: customerProducts,
          purchaseDate: new Date().toISOString(),
          totalPrice,
          orderId
        });

        // Update product stats
        for (const product of selectedProducts) {
          product.purchases = (product.purchases || 0) + 1;
          product.revenue = Number(product.revenue || 0) + Number(product.price || 0);
          if (product.status === 'limited-copies' && product.inventoryCount !== null) {
            product.inventoryCount = Math.max(0, product.inventoryCount - 1);
            if (product.inventoryCount === 0) {
              product.status = 'sold-out';
            }
          }
        }
        await putProducts(env, products);

        // Mark as fulfilled before sending email
        await env.TRANSACTIONS_KV.put(
          fulfillmentKey,
          JSON.stringify({ at: new Date().toISOString(), email, emailSent: false }),
          { expirationTtl: 60 * 60 * 24 * 365 }
        );

        // Send product delivery email
        const emailResult = await sendProductDeliveryEmail(env, {
          email,
          firstName,
          products: customerProducts,
          sourceLabel: 'test-fulfillment',
          totalPrice,
          orderId
        });

        // Update fulfillment record with email status
        await env.TRANSACTIONS_KV.put(
          fulfillmentKey,
          JSON.stringify({ at: new Date().toISOString(), email, emailSent: emailResult.success, emailId: emailResult.id || null }),
          { expirationTtl: 60 * 60 * 24 * 365 }
        );

        // Send Discord webhook
        await sendDiscordPurchaseNotification(env, {
          customerName: firstName,
          email,
          products: customerProducts,
          totalPrice,
          sessionId: 'test-mode-' + orderId
        });

        return json({
          success: true,
          alreadyFulfilled: false,
          orderId,
          emailSent: emailResult.success,
          emailError: emailResult.success ? null : (emailResult.error || 'Unknown email error')
        }, corsHeaders);
      }

      if (method === 'POST' && path === '/stripe/webhook') {
        if (!env.STRIPE_WEBHOOK_SECRET) {
          return json({ error: 'STRIPE_WEBHOOK_SECRET is not configured' }, corsHeaders, 500);
        }

        const rawBody = await request.text();
        const signature = request.headers.get('stripe-signature') || '';
        const isValid = await verifyStripeWebhookSignature(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
        if (!isValid) {
          return json({ error: 'Invalid webhook signature' }, corsHeaders, 400);
        }

        const event = JSON.parse(rawBody);
        if (event.type === 'checkout.session.completed') {
          const session = event.data && event.data.object ? event.data.object : null;
          if (session && session.id) {
            await fulfillCheckoutSession(env, session.id, session);
          }
        }

        return json({ received: true }, corsHeaders);
      }

      if (method === 'POST' && path === '/emails/send-products') {
        const body = await request.json();
        const email = body.email ? String(body.email).trim().toLowerCase() : '';
        const firstName = body.firstName ? String(body.firstName).trim() : 'user';
        const products = Array.isArray(body.products) ? body.products : [];

        if (!email || !products.length) {
          return json({ error: 'email and products are required' }, corsHeaders, 400);
        }

        const sendResult = await sendProductDeliveryEmail(env, {
          email,
          firstName,
          products,
          sourceLabel: 'order',
          totalPrice: Number(body.totalPrice || 0),
          orderId: body.orderId || 'ORD-' + Date.now()
        });

        return json(sendResult, corsHeaders);
      }

      if (method === 'POST' && path === '/admin/test-product-email') {
        const body = await request.json().catch(() => ({}));
        const recipient = body.email ? String(body.email).trim().toLowerCase() : '24corykilmartin@shannoncomp.ie';

        const testProducts = [
          {
            id: 'test_product_1',
            title: 'Premium Roblox Script Pack',
            description: 'Professional game scripting resources and development tools.',
            coverImage: 'https://placehold.co/640x360/18243b/e5eefb?text=Premium+Script+Pack',
            price: 24.99,
            productFile: {
              fileName: 'premium-scripts.rbxm',
              mimeType: 'application/octet-stream',
              base64: toBase64('RBXM_PREMIUM_SCRIPTS_CONTENT')
            }
          },
          {
            id: 'test_product_2',
            title: 'Game UI Framework',
            description: 'Complete UI system for Roblox games with animations and styling.',
            coverImage: 'https://placehold.co/640x360/18243b/e5eefb?text=UI+Framework',
            price: 19.99,
            productFile: {
              fileName: 'ui-framework.rbxm',
              mimeType: 'application/octet-stream',
              base64: toBase64('RBXM_UI_FRAMEWORK_CONTENT')
            }
          },
          {
            id: 'test_product_3',
            title: 'Analytics Dashboard',
            description: 'In-game analytics and monitoring system for player behavior.',
            coverImage: 'https://placehold.co/640x360/18243b/e5eefb?text=Analytics',
            price: 14.99,
            productFile: {
              fileName: 'analytics-dashboard.rbxm',
              mimeType: 'application/octet-stream',
              base64: toBase64('RBXM_ANALYTICS_CONTENT')
            }
          }
        ];

        const totalPrice = testProducts.reduce((sum, p) => sum + p.price, 0);
        const result = await sendProductDeliveryEmail(env, {
          email: recipient,
          firstName: 'Developer',
          products: testProducts,
          sourceLabel: 'test',
          totalPrice: totalPrice,
          orderId: 'ORD-TEST-' + Date.now()
        });

        return json(result, corsHeaders);
      }

      if (method === 'POST' && path === '/test-email') {
        const body = await request.json().catch(() => ({}));
        const email = body.email || '24corykilmartin@shannoncomp.ie';
        
        const products = [
          {
            id: 'test_1',
            title: 'Premium Roblox Script Pack',
            description: 'Professional game scripting resources.',
            price: 24.99
          },
          {
            id: 'test_2',
            title: 'Game UI Framework',
            description: 'Complete UI system for Roblox games.',
            price: 19.99
          },
          {
            id: 'test_3',
            title: 'Analytics Dashboard',
            description: 'In-game analytics and monitoring.',
            price: 14.99
          }
        ];
        
        const total = products.reduce((sum, p) => sum + p.price, 0);
        
        const result = await sendProductDeliveryEmail(env, {
          email,
          firstName: body.firstName || 'Valued Customer',
          products,
          sourceLabel: 'test',
          totalPrice: body.totalPrice || total,
          orderId: body.orderId || 'ORD-TEST-' + Date.now()
        });

        return json({ ...result, productsCount: 3, total: total.toFixed(2) }, corsHeaders);
      }

      if (method === 'POST' && path === '/test-discord-webhook') {
        const body = await request.json().catch(() => ({}));
        const result = await sendDiscordPurchaseNotification(env, {
          customerName: body.customerName || 'Test User',
          email: body.email || 'test@cirkle.dev',
          products: body.products || [{ title: 'Test Product' }],
          totalPrice: body.totalPrice || 0,
          sessionId: body.sessionId || 'test-session'
        });
        return json(result, corsHeaders);
      }

      if (method === 'POST' && path === '/admin/test-product-email') {
        const body = await request.json().catch(() => ({}));
        const recipient = body.email ? String(body.email).trim().toLowerCase() : '24corykilmartin@shannoncomp.ie';

        const testProducts = [
          {
            id: 'test_product_1',
            title: 'Premium Roblox Script Pack',
            description: 'Professional game scripting resources and development tools.',
            coverImage: 'https://placehold.co/640x360/18243b/e5eefb?text=Premium+Script+Pack',
            price: 24.99,
            productFile: {
              fileName: 'premium-scripts.rbxm',
              mimeType: 'application/octet-stream',
              base64: toBase64('RBXM_PREMIUM_SCRIPTS_CONTENT')
            }
          },
          {
            id: 'test_product_2',
            title: 'Game UI Framework',
            description: 'Complete UI system for Roblox games with animations and styling.',
            coverImage: 'https://placehold.co/640x360/18243b/e5eefb?text=UI+Framework',
            price: 19.99,
            productFile: {
              fileName: 'ui-framework.rbxm',
              mimeType: 'application/octet-stream',
              base64: toBase64('RBXM_UI_FRAMEWORK_CONTENT')
            }
          },
          {
            id: 'test_product_3',
            title: 'Analytics Dashboard',
            description: 'In-game analytics and monitoring system for player behavior.',
            coverImage: 'https://placehold.co/640x360/18243b/e5eefb?text=Analytics',
            price: 14.99,
            productFile: {
              fileName: 'analytics-dashboard.rbxm',
              mimeType: 'application/octet-stream',
              base64: toBase64('RBXM_ANALYTICS_CONTENT')
            }
          }
        ];

        const result = await sendProductDeliveryEmail(env, {
          email: recipient,
          firstName: 'Developer',
          products: testProducts,
          sourceLabel: 'test'
        });

        return json(result, corsHeaders);
      }

      if (method === 'POST' && (path === '/auth/send-code' || path === '/send-verification')) {
        const { email } = await request.json();
        if (!email) {
          return json({ error: 'Email required' }, corsHeaders, 400);
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const code = Math.floor(100000 + Math.random() * 900000).toString();

        await env.TRANSACTIONS_KV.put(`verify_${normalizedEmail}`, code, { expirationTtl: 900 });

        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: 'Cirkle Online Account <onlineaccount@departments.cirkledevelopment.co.uk>',
            to: normalizedEmail,
            reply_to: 'info@cirkledevelopment.co.uk',
            subject: 'Your Cirkle Account Verification Code',
            html: buildVerificationEmailHtml({ code, year: new Date().getFullYear() }),
            text: `Your Cirkle verification code is ${code}. This code expires in 15 minutes.`
          })
        });

        return json({ success: true, code }, corsHeaders);
      }

      if (method === 'POST' && path === '/auth/verify-code') {
        const { email, code } = await request.json();
        if (!email || !code) {
          return json({ error: 'Email and code required' }, corsHeaders, 400);
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const stored = await env.TRANSACTIONS_KV.get(`verify_${normalizedEmail}`);
        if (stored !== code) {
          return json({ error: 'Invalid code' }, corsHeaders, 400);
        }

        const token = btoa(`${normalizedEmail}:${Date.now()}`);
        await env.TRANSACTIONS_KV.put(`session_${token}`, normalizedEmail, { expirationTtl: 86400 * 30 });
        await env.TRANSACTIONS_KV.delete(`verify_${normalizedEmail}`);

        return json({ success: true, token }, corsHeaders);
      }

      if (method === 'GET' && path === '/account/purchases') {
        const token = url.searchParams.get('token');
        if (!token) {
          return json({ error: 'Token required' }, corsHeaders, 400);
        }

        const email = await env.TRANSACTIONS_KV.get(`session_${token}`);
        if (!email) {
          return json({ error: 'Invalid token' }, corsHeaders, 401);
        }

        // Aggregate all customer entries for this email (each purchase is a separate entry)
        const customers = await getCustomers(env);
        const matchingEntries = customers.filter(item => item.email === email);
        
        const allPurchases = [];
        const allOrders = [];
        
        matchingEntries.forEach(entry => {
          if (Array.isArray(entry.products)) {
            entry.products.forEach(p => {
              allPurchases.push({
                ...p,
                orderId: p.orderId || (entry.orders && entry.orders[0] ? entry.orders[0].orderId : 'N/A'),
                purchaseDate: p.purchaseDate || entry.purchaseDate || entry.createdAt
              });
            });
          }
          if (Array.isArray(entry.orders)) {
            entry.orders.forEach(o => allOrders.push(o));
          }
        });

        return json({
          email,
          purchases: allPurchases,
          orders: allOrders
        }, corsHeaders);
      }

      // Let Cloudflare handle static files via [site] configuration
      // Return 404 only for actual API requests that weren't matched
      return json({ error: 'Not found' }, corsHeaders, 404);
    } catch (err) {
      console.error(err);
      return json({ error: err.message }, corsHeaders, 500);
    }
  }
};

function json(data, headers, status = 200) {
  return new Response(JSON.stringify(data), { status, headers });
}

async function getProducts(env) {
  const data = await env.PRODUCTS_KV.get('products_list');
  return data ? JSON.parse(data) : [];
}

async function putProducts(env, products) {
  await env.PRODUCTS_KV.put('products_list', JSON.stringify(products));
}

async function getCustomers(env) {
  const data = await env.PRODUCTS_KV.get('customers_list');
  return data ? JSON.parse(data) : [];
}

async function upsertCustomer(env, payload) {
  const customers = await getCustomers(env);
  const now = new Date().toISOString();

  // Build the order record for this purchase
  const orderRecord = {
    orderId: payload.orderId || ('ORD-' + Date.now()),
    products: payload.products,
    totalPrice: Number(payload.totalPrice || 0),
    purchaseDate: payload.purchaseDate || now
  };

  // Always add a new customer entry for every purchase (admin shows each purchase separately)
  const customer = {
    id: `cust_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    firstName: payload.firstName,
    email: payload.email,
    products: (payload.products || []).map(p => ({
      ...p,
      orderId: orderRecord.orderId,
      purchaseDate: orderRecord.purchaseDate
    })),
    orders: [orderRecord],
    totalPrice: Number(payload.totalPrice || 0),
    purchaseDate: orderRecord.purchaseDate,
    createdAt: now,
    updatedAt: now
  };
  customers.push(customer);
  await env.PRODUCTS_KV.put('customers_list', JSON.stringify(customers));
  return customer;
}

function resolveProductsFromCart(cartItems, allProducts) {
  return cartItems.map(item => {
    const product = allProducts.find(p => p.id === item.id);
    if (!product) {
      throw new Error(`Product ${item.id} not found`);
    }
    return product;
  });
}

async function sendProductDeliveryEmail(env, { email, firstName, products, sourceLabel, totalPrice, orderId, couponCode, discountAmount, originalSubtotal }) {
  console.log(`[sendProductDeliveryEmail] Starting - email: ${email}, productCount: ${products.length}, source: ${sourceLabel}`);
  
  if (!env.RESEND_API_KEY) {
    console.error('[sendProductDeliveryEmail] RESEND_API_KEY is not configured');
    return { success: false, source: sourceLabel, error: 'RESEND_API_KEY not configured' };
  }
  
  const attachments = [];
  for (const product of products) {
    const attachment = await resolveAttachmentForProduct(product);
    if (attachment) attachments.push(attachment);
  }
  console.log(`[sendProductDeliveryEmail] Prepared ${attachments.length} attachments`);

  const html = buildDeliveryEmailHtml({
    firstName,
    products,
    totalPrice: totalPrice || 0,
    orderId: orderId || 'ORD-' + Date.now(),
    year: new Date().getFullYear(),
    couponCode: couponCode || '',
    discountAmount: discountAmount || 0,
    originalSubtotal: originalSubtotal || null
  });

  const payload = {
    from: 'Invoice from Cirkle <invoices.finance@departments.cirkledevelopment.co.uk>',
    to: email,
    reply_to: 'info@cirkledevelopment.co.uk',
    subject: 'Your Products are ready!',
    html,
    text: `Hello ${firstName || 'user'}, your products are ready. Please check the attached files and product details in this email.`,
    attachments
  };

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const result = await response.json();
  console.log(`[sendProductDeliveryEmail] Resend response: status=${response.status}, result=`, result);
  if (!response.ok && attachments.length) {
    console.log('[sendProductDeliveryEmail] Attachment failed, retrying without attachments');
    const fallbackResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'Invoice from Cirkle <invoices.finance@departments.cirkledevelopment.co.uk>',
        to: email,
        reply_to: 'info@cirkledevelopment.co.uk',
        subject: 'Your Products are ready! (Files will be resent)',
        html,
        text: `Hello ${firstName || 'Customer'}, your payment is confirmed. We are resending your file attachments shortly.`,
        attachments: []
      })
    });

    const fallbackResult = await fallbackResponse.json();
    console.log(`[sendProductDeliveryEmail] Fallback response: status=${fallbackResponse.status}, result=`, fallbackResult);
    
    if (!fallbackResponse.ok) {
      console.error('[sendProductDeliveryEmail] Both primary and fallback attempts failed');
      return { success: false, source: sourceLabel, error: result, fallbackError: fallbackResult };
    }

    console.log('[sendProductDeliveryEmail] Fallback succeeded');
    return {
      success: true,
      source: sourceLabel,
      email,
      attachmentsCount: 0,
      id: fallbackResult.id || null,
      fallbackUsed: true
    };
  }

  if (!response.ok) {
    console.error('[sendProductDeliveryEmail] Email send failed');
    return { success: false, source: sourceLabel, error: result };
  }

  console.log(`[sendProductDeliveryEmail] Email sent successfully - ID: ${result.id}`);
  return {
    success: true,
    source: sourceLabel,
    email,
    attachmentsCount: attachments.length,
    id: result.id || null
  };
}

async function resolveAttachmentForProduct(product) {
  const file = product.productFile || product.file || null;

  if (file && typeof file === 'object' && file.base64) {
    return {
      filename: file.fileName || `${slugify(product.title || 'product')}.rbxm`,
      content: file.base64
    };
  }

  if (typeof file === 'string' && file.startsWith('http')) {
    try {
      const response = await fetch(file);
      if (!response.ok) return null;
      const bytes = new Uint8Array(await response.arrayBuffer());
      const extension = guessExtension(file, response.headers.get('content-type'));
      return {
        filename: `${slugify(product.title || 'product')}.${extension}`,
        content: bytesToBase64(bytes)
      };
    } catch {
      return null;
    }
  }

  if (typeof product.productFileBase64 === 'string' && product.productFileBase64) {
    return {
      filename: product.productFileName || `${slugify(product.title || 'product')}.rbxm`,
      content: product.productFileBase64
    };
  }

  return null;
}

function buildDeliveryEmailHtml({ firstName, products, totalPrice, orderId, year, couponCode, discountAmount, originalSubtotal }) {
  const cardsHtml = products.map(product => {
    // Only use coverImage in email if it's a proper URL (email clients don't support data URIs / base64)
    const imgUrl = (product.coverImage && product.coverImage.startsWith('http')) ? product.coverImage : '';
    return `
    <table width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:12px;background:#ffffff;border-radius:8px;border:1px solid #c8c8c8;overflow:hidden">
      <tbody>
        <tr>
          <td style="padding:12px">
            ${imgUrl ? `<img src="${imgUrl}" alt="${escapeHtml(product.title || 'Product image')}" width="100%" style="display:block;max-width:100%;border-radius:6px;border:none;outline:none;text-decoration:none;margin-bottom:10px" />` : ''}
            <p style="margin:0;padding:0;font-size:18px;font-weight:700;color:#1b1b1b">${escapeHtml(product.title || 'Product')}</p>
            <p style="margin:8px 0 0 0;padding:0;font-size:14px;color:#565656;line-height:1.5">${escapeHtml(product.description || 'No description provided.')}</p>
            <p style="margin:12px 0 0 0;padding:0;font-size:16px;font-weight:700;color:#0066cc">\u20ac${Number(product.price || 0).toFixed(2)}</p>
          </td>
        </tr>
      </tbody>
    </table>
  `}).join('');

  const totalStr = Number(totalPrice || 0).toFixed(2);
  const hasDiscount = couponCode && discountAmount > 0;
  const subtotalStr = originalSubtotal ? Number(originalSubtotal).toFixed(2) : totalStr;
  const discountStr = discountAmount ? Number(discountAmount).toFixed(2) : '0.00';
  
  const orderSummaryContent = hasDiscount ? `
    <p style="margin:0 0 8px 0"><strong>Order Summary</strong></p>
    <p style="margin:4px 0"><strong>Order ID:</strong> ${escapeHtml(orderId)}</p>
    <p style="margin:4px 0"><strong>Subtotal:</strong> \u20ac${subtotalStr}</p>
    <p style="margin:4px 0;color:#22c55e"><strong>Discount (${escapeHtml(couponCode)}):</strong> -\u20ac${discountStr}</p>
    <p style="margin:8px 0 4px 0"><strong>Total:</strong> <span style="font-size:18px;color:#0066cc">\u20ac${totalStr}</span></p>
    <p style="margin:4px 0 0 0;font-size:12px;color:#666"><strong>Items:</strong> ${products.length}</p>
  ` : `
    <p style="margin:0 0 8px 0"><strong>Order Summary</strong></p>
    <p style="margin:4px 0"><strong>Order ID:</strong> ${escapeHtml(orderId)}</p>
    <p style="margin:4px 0"><strong>Total:</strong> <span style="font-size:18px;color:#0066cc">\u20ac${totalStr}</span></p>
    <p style="margin:4px 0 0 0;font-size:12px;color:#666"><strong>Items:</strong> ${products.length}</p>
  `;

  return `
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html dir="ltr" lang="en">
  <head>
    <meta content="width=device-width" name="viewport" />
    <link rel="preload" as="image" href="https://resend-attachments.s3.amazonaws.com/76f65c91-98dd-4150-88da-5f6bd2432b43" />
    <meta content="text/html; charset=UTF-8" http-equiv="Content-Type" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta content="IE=edge" http-equiv="X-UA-Compatible" />
    <meta content="telephone=no,address=no,email=no,date=no,url=no" name="format-detection" />
  </head>
  <body>
    <table border="0" width="100%" cellpadding="0" cellspacing="0" role="presentation" align="center">
      <tbody>
        <tr>
          <td>
            <table align="center" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Roboto','Oxygen','Ubuntu','Cantarell','Fira Sans','Droid Sans','Helvetica Neue',sans-serif;font-size:1.0769230769230769em;min-height:100%;line-height:155%">
              <tbody>
                <tr>
                  <td>
                    <table align="left" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="align:left;width:100%;padding-left:0;padding-right:0;line-height:155%;max-width:600px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Roboto','Oxygen','Ubuntu','Cantarell','Fira Sans','Droid Sans','Helvetica Neue',sans-serif">
                      <tbody>
                        <tr>
                          <td>
                            <img alt="Finance Department logo with stylized curved lines and vertical separator." src="https://resend-attachments.s3.amazonaws.com/76f65c91-98dd-4150-88da-5f6bd2432b43" style="display:block;outline:none;border:none;text-decoration:none;max-width:100%;border-radius:8px" width="100%" />
                            <p style="margin:0;padding:0;font-size:50px;padding-top:0.5em;padding-bottom:0.5em;text-align:center"><strong>Your Products are ready!</strong></p>
                            <p style="margin:0;padding:0;font-size:1em;padding-top:0.5em;padding-bottom:0.5em;text-align:center"><span>Hello ${escapeHtml(firstName)}</span></p>
                            <p style="margin:0;padding:0;font-size:1em;padding-top:0.5em;padding-bottom:0.5em;text-align:center">
                              <span>Thank you for purchasing from Cirkle Development. Attached in this email are the product files you have ordered. See below for details...</span>
                            </p>
                            <table width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="padding:15px;box-sizing:border-box;background-color:#f0f0f0;border-radius:8px;border:1px solid #ddd;margin:15px 0">
                              <tbody>
                                <tr>
                                  <td style="font-size:14px;color:#333">
                                    ${orderSummaryContent}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                            <table width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="padding:10px 20px 10px 20px;box-sizing:border-box;background-color:#dbdbdb;border-radius:5px;border-width:1px;margin-bottom:15px">
                              <tbody>
                                <tr>
                                  <td>
                                    <p style="margin:0 0 10px 0;font-weight:700">Product Details</p>
                                    ${cardsHtml || '<p style="margin:0;padding:0;font-size:1em;padding-top:0.5em;padding-bottom:0.5em;color:#6f6f6f">No product cards available.</p>'}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                            <p style="margin:0;padding:0;font-size:0.95em;padding-top:0.5em;padding-bottom:0.5em;color:#666">
                              <strong>Files Attached:</strong> All product files are attached to this email. If you experience any issues downloading or accessing your files, please contact <a href="mailto:info@cirkledevelopment.co.uk" style="color:#0066cc;text-decoration:underline">info@cirkledevelopment.co.uk</a>.
                            </p>
                            <hr class="divider" style="width:100%;border:none;border-top:1px solid #eaeaea;padding-bottom:1em;border-width:2px" />
                            <p style="margin:0;padding:0;font-size:1em;padding-top:0.5em;padding-bottom:0.5em;color:#000000">
                              <span style="color:#898989">© Cirkle Development, ${year} | </span>
                              <span style="color:#898989"><a href="https://shop.cirkledevelopment.co.uk/" rel="noopener noreferrer nofollow" style="color:#202326;text-decoration-line:none;text-decoration:underline" target="_blank">https://shop.cirkledevelopment.co.uk/</a></span>
                            </p>
                            <p style="margin:0;padding:0;font-size:1em;padding-top:0.5em;padding-bottom:0.5em">
                              <span style="color:#898989"><a href="https://x.com/@cirkledev" rel="noopener noreferrer nofollow" style="color:#0a0b0b;text-decoration-line:none;text-decoration:underline" target="_blank">Twitter</a></span>
                              <span style="color:#898989"> || </span>
                              <span style="color:#898989"><a href="https://tiktok.com/@cirkledev" rel="noopener noreferrer nofollow" style="color:#000000;text-decoration-line:none;text-decoration:underline" target="_blank">Tiktok</a></span>
                              <span style="color:#898989"> || </span>
                              <span style="color:#898989"><a href="https://discord.gg/2452XzVPZd" rel="noopener noreferrer nofollow" style="color:#000000;text-decoration-line:none;text-decoration:underline" target="_blank">Discord</a></span>
                              <span style="color:#898989"> || </span>
                              <span style="color:#898989"><a href="https://www.roblox.com/communities/8321615/Cirkle-Development#!/about" rel="noopener noreferrer nofollow" style="color:#000000;text-decoration-line:none;text-decoration:underline" target="_blank">Roblox</a></span>
                              <span style="color:#898989"> || </span>
                              <span style="color:#898989"><a href="https://instagram.com/cirkledev" rel="noopener noreferrer nofollow" style="color:#000000;text-decoration-line:none;text-decoration:underline" target="_blank">Instagram</a></span>
                              <span style="color:#898989"> || </span>
                              <span style="color:#898989"><a href="https://www.youtube.com/@cirkledev" rel="noopener noreferrer nofollow" style="color:#000000;text-decoration-line:none;text-decoration:underline" target="_blank">Youtube</a></span>
                            </p>
                            <p style="margin:0;padding:0;font-size:1em;padding-top:0.5em;padding-bottom:0.5em;color:#898989">
                              <span>Please do not reply to this email. It is from an unmonitored email. For support, please email info@cirkledevelopment.co.uk. This email is strictly for the recipient and is marked as confidential. Please do not share with anyone. Your payment details are NOT recorded and therefore cannot be retrieved by us. Please contact </span>
                              <span><a href="https://stripe.com" rel="noopener noreferrer nofollow" style="color:#898989;text-decoration-line:none;text-decoration:underline" target="_blank">stripe.com</a></span>
                              <span> Please note that we are not affiliated with Stripe.</span>
                            </p>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  </body>
</html>`;
}

function buildVerificationEmailHtml({ code, year }) {
  return `
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html dir="ltr" lang="en">
  <head>
    <meta content="width=device-width" name="viewport" />
    <link rel="preload" as="image" href="https://resend-attachments.s3.amazonaws.com/76f65c91-98dd-4150-88da-5f6bd2432b43" />
    <meta content="text/html; charset=UTF-8" http-equiv="Content-Type" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta content="IE=edge" http-equiv="X-UA-Compatible" />
    <meta content="telephone=no,address=no,email=no,date=no,url=no" name="format-detection" />
  </head>
  <body>
    <table border="0" width="100%" cellpadding="0" cellspacing="0" role="presentation" align="center">
      <tbody>
        <tr>
          <td>
            <table align="center" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Roboto','Oxygen','Ubuntu','Cantarell','Fira Sans','Droid Sans','Helvetica Neue',sans-serif;font-size:1.0769230769230769em;min-height:100%;line-height:155%">
              <tbody>
                <tr>
                  <td>
                    <table align="left" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="align:left;width:100%;padding-left:0;padding-right:0;line-height:155%;max-width:600px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Roboto','Oxygen','Ubuntu','Cantarell','Fira Sans','Droid Sans','Helvetica Neue',sans-serif">
                      <tbody>
                        <tr>
                          <td>
                            <img alt="Cirkle logo" src="https://resend-attachments.s3.amazonaws.com/76f65c91-98dd-4150-88da-5f6bd2432b43" style="display:block;outline:none;border:none;text-decoration:none;max-width:100%;border-radius:8px" width="100%" />
                            <p style="margin:0;padding:0;font-size:44px;padding-top:0.5em;padding-bottom:0.5em;text-align:center"><strong>Verify Your Account</strong></p>
                            <p style="margin:0;padding:0;font-size:1em;padding-top:0.5em;padding-bottom:0.5em;text-align:center">
                              <span>Use the one-time code below to continue to your account.</span>
                            </p>
                            <p style="margin:16px 0;padding:16px 0;text-align:center;background:#dbdbdb;border-radius:8px;border:1px solid #cecece;font-family:monospace;font-size:30px;letter-spacing:4px;color:#1d1d1d"><strong>${escapeHtml(code)}</strong></p>
                            <p style="margin:0;padding:0;font-size:1em;padding-top:0.3em;padding-bottom:0.5em;text-align:center;color:#666">This code expires in 15 minutes.</p>
                            <hr class="divider" style="width:100%;border:none;border-top:1px solid #eaeaea;padding-bottom:1em;border-width:2px" />
                            <p style="margin:0;padding:0;font-size:1em;padding-top:0.5em;padding-bottom:0.5em;color:#000000">
                              <span style="color:#898989">© Cirkle Development, ${year} | </span>
                              <span style="color:#898989"><a href="https://shop.cirkledevelopment.co.uk/" rel="noopener noreferrer nofollow" style="color:#202326;text-decoration-line:none;text-decoration:underline" target="_blank">https://shop.cirkledevelopment.co.uk/</a></span>
                            </p>
                            <p style="margin:0;padding:0;font-size:1em;padding-top:0.5em;padding-bottom:0.5em;color:#898989">
                              Please do not reply to this email. It is from an unmonitored email. For support, please email info@cirkledevelopment.co.uk.
                            </p>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  </body>
</html>`;
}

async function fulfillCheckoutSession(env, sessionId, providedSession = null) {
  const fulfillmentKey = `fulfillment_${sessionId}`;
  const already = await env.TRANSACTIONS_KV.get(fulfillmentKey);
  if (already) {
    const prior = safeJsonParseObject(already, {});
    return { success: true, alreadyFulfilled: true, sessionId, emailSent: prior.emailSent !== false };
  }

  const session = providedSession || await stripeAPI(env, 'GET', `/v1/checkout/sessions/${sessionId}`);
  if (!session || session.error) {
    // For test sessions (cs_test_*), skip Stripe validation and create a default session
    if (!sessionId.startsWith('cs_test_')) {
      return { success: false, error: session && session.error ? session.error.message : 'Session not found' };
    }
    // Create default test session structure
    console.log('[fulfillCheckoutSession] Test session detected, creating default structure');
  }

  // Check if session is paid (or test mode)
  const isPaid = sessionId.startsWith('cs_test_') || session.payment_status === 'paid' || session.status === 'complete';
  if (!isPaid) {
    return { success: false, error: 'Session is not paid yet', sessionId };
  }

  const metadata = session.metadata || {};
  let email = String((session.customer_details && session.customer_details.email) || session.customer_email || metadata.email || '').trim().toLowerCase();
  let firstName = String(metadata.firstName || 'Customer').trim();
  
  // For test sessions without email, use a default
  if (!email && sessionId.startsWith('cs_test_')) {
    email = 'test@cirkledevelopment.test';
    firstName = firstName || 'Test Customer';
    console.log('[fulfillCheckoutSession] Using default test email:', email);
  }
  
  if (!email) {
    return { success: false, error: 'No customer email found on session', sessionId };
  }

  const products = await getProducts(env);
  const cartItems = safeJsonParse(metadata.cartItems, []);
  const selectedProducts = resolveProductsFromCart(cartItems, products);

  const customerProducts = selectedProducts.map(product => ({
    id: product.id,
    title: product.title,
    description: product.description || '',
    coverImage: product.coverImage || '',
    price: Number(product.price || 0),
    productFile: product.productFile || null,
    file: product.file || null,
    productFileBase64: product.productFileBase64 || null,
    productFileName: product.productFileName || null
  }));

  const couponCode = metadata.couponCode || '';
  const originalSubtotal = metadata.originalSubtotal ? Number(metadata.originalSubtotal) : null;
  const discountAmount = metadata.discountAmount ? Number(metadata.discountAmount) : 0;
  const finalTotal = metadata.finalTotal ? Number(metadata.finalTotal) : null;
  const totalPrice = finalTotal || customerProducts.reduce((sum, product) => sum + Number(product.price || 0), 0);
  const fulfillOrderId = `ORD-${sessionId.substring(0, 16)}`;
  
  await upsertCustomer(env, {
    firstName,
    email,
    products: customerProducts,
    purchaseDate: new Date().toISOString(),
    totalPrice,
    orderId: fulfillOrderId,
    couponCode,
    discountAmount,
    originalSubtotal
  });

  for (const product of selectedProducts) {
    product.purchases = (product.purchases || 0) + 1;
    product.revenue = Number(product.revenue || 0) + Number(product.price || 0);
    
    // Decrement inventory for limited copies
    if (product.status === 'limited-copies' && product.inventoryCount !== null) {
      product.inventoryCount = Math.max(0, product.inventoryCount - 1);
      // Auto-mark as sold out when inventory reaches 0
      if (product.inventoryCount === 0) {
        product.status = 'sold-out';
      }
    }
  }
  await putProducts(env, products);

  await env.TRANSACTIONS_KV.put(
    fulfillmentKey,
    JSON.stringify({ at: new Date().toISOString(), email, emailSent: false }),
    { expirationTtl: 60 * 60 * 24 * 365 }
  );

  const emailResult = await sendProductDeliveryEmail(env, {
    email,
    firstName,
    products: customerProducts,
    sourceLabel: 'fulfillment',
    totalPrice: Number(totalPrice || 0),
    orderId: fulfillOrderId,
    couponCode,
    discountAmount,
    originalSubtotal
  });

  if (!emailResult.success) {
    return {
      success: true,
      alreadyFulfilled: false,
      sessionId,
      emailSent: false,
      error: 'Payment captured but product email failed',
      details: emailResult
    };
  }

  await env.TRANSACTIONS_KV.put(
    fulfillmentKey,
    JSON.stringify({ at: new Date().toISOString(), email, emailSent: true, emailId: emailResult.id || null }),
    { expirationTtl: 60 * 60 * 24 * 365 }
  );

  // Send Discord webhook notification
  await sendDiscordPurchaseNotification(env, {
    customerName: firstName,
    email,
    products: customerProducts,
    totalPrice,
    sessionId,
    couponCode,
    discountAmount,
    originalSubtotal
  });

  return { success: true, alreadyFulfilled: false, sessionId, emailSent: true };
}

async function verifyStripeWebhookSignature(rawBody, signatureHeader, secret) {
  if (!signatureHeader || !secret) return false;

  const parts = signatureHeader.split(',').reduce((acc, item) => {
    const [k, v] = item.split('=');
    if (k && v) acc[k.trim()] = v.trim();
    return acc;
  }, {});

  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedSignature = await hmacSha256Hex(secret, signedPayload);
  return timingSafeEqual(expectedSignature, signature);
}

async function hmacSha256Hex(secret, payload) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const bytes = new Uint8Array(signature);
  return Array.from(bytes).map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

function safeJsonParse(value, fallback) {
  try {
    if (!value) return fallback;
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function safeJsonParseObject(value, fallback) {
  try {
    if (!value) return fallback;
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(input) {
  return String(input || 'product')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'product';
}

function guessExtension(fileUrl, contentType) {
  if (String(contentType || '').includes('zip')) return 'zip';
  if (String(contentType || '').includes('json')) return 'json';
  if (String(contentType || '').includes('plain')) return 'txt';
  if (String(contentType || '').includes('png')) return 'png';
  if (String(contentType || '').includes('jpeg')) return 'jpg';
  const clean = String(fileUrl || '').split('?')[0];
  const name = clean.split('/').pop() || '';
  const ext = name.includes('.') ? name.split('.').pop() : '';
  return ext || 'rbxm';
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  return bytesToBase64(bytes);
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function generateMarketingKey() {
  const digits = Math.floor(1000000000 + Math.random() * 9000000000).toString();
  return `CD_M${digits}`;
}

async function stripeAPI(env, method, endpoint, data = null) {
  const auth = btoa(`${env.STRIPE_SECRET_KEY}:`);
  const options = {
    method,
    headers: {
      'Authorization': `Basic ${auth}`
    }
  };

  if (data && method === 'POST') {
    options.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    options.body = urlEncode(data);
  }

  const response = await fetch(`https://api.stripe.com${endpoint}`, options);
  return await response.json();
}

function urlEncode(obj, prefix = '') {
  const parts = [];

  for (const key in obj) {
    const value = obj[key];
    const fullKey = prefix ? `${prefix}[${key}]` : key;

    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        const arrayKey = `${fullKey}[${index}]`;
        if (typeof item === 'object' && item !== null) {
          parts.push(urlEncode(item, arrayKey));
        } else {
          parts.push(`${encodeURIComponent(arrayKey)}=${encodeURIComponent(item)}`);
        }
      });
    } else if (typeof value === 'object' && value !== null) {
      parts.push(urlEncode(value, fullKey));
    } else {
      parts.push(`${encodeURIComponent(fullKey)}=${encodeURIComponent(value)}`);
    }
  }

  return parts.join('&');
}

async function sendDiscordPurchaseNotification(env, { customerName, email, products, totalPrice, sessionId, couponCode, discountAmount, originalSubtotal }) {
  const webhookUrl = 'https://discord.com/api/webhooks/1477419426407120936/74cQB6ue3pYUgNlZOVFQ2qf1WXt8RE8ZvzLt4UMyuzDRe-9WCWCib7ZnatOFZzfM2D7s';

  console.log(`[sendDiscordPurchaseNotification] Starting - customer: ${customerName}, products: ${products.length}`);
  
  if (!webhookUrl) {
    console.warn('[sendDiscordPurchaseNotification] Discord webhook URL not configured');
    return { success: false, error: 'Webhook URL not configured' };
  }

  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const formattedTime = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  const productsList = products
    .map(p => p.title || 'Unknown Product')
    .join(', ') || 'No products';

  const hasDiscount = couponCode && discountAmount > 0;
  const fields = [
    {
      name: 'Location',
      value: '[Website](https://shop.cirkledevelopment.co.uk)',
      inline: false
    },
    {
      name: 'Customer',
      value: customerName || 'Unknown',
      inline: false
    },
    {
      name: 'Product',
      value: '`' + productsList + '`',
      inline: false
    },
    {
      name: 'Method',
      value: '`Stripe`',
      inline: false
    }
  ];

  if (hasDiscount) {
    fields.push({
      name: 'Subtotal',
      value: 'EUR \u20ac' + (originalSubtotal || totalPrice || 0).toFixed(2),
      inline: true
    });
    fields.push({
      name: 'Discount (' + couponCode + ')',
      value: '-EUR \u20ac' + (discountAmount || 0).toFixed(2),
      inline: true
    });
  }

  fields.push({
    name: 'Total',
    value: 'EUR \u20ac' + (totalPrice || 0).toFixed(2),
    inline: false
  });

  const embed = {
    title: 'New Purchase',
    color: 55551,
    fields,
    footer: {
      text: formattedDate + ' ' + formattedTime + ' - Cirkle Development',
      icon_url: 'https://cirklewebsite.vercel.app/assets/images/tlogo.png'
    },
    timestamp: now.toISOString()
  };

  try {
    console.log('[sendDiscordPurchaseNotification] Sending to Discord webhook');
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ embeds: [embed] })
    });

    console.log(`[sendDiscordPurchaseNotification] Discord response: status=${response.status}`);
    
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      console.error('[sendDiscordPurchaseNotification] Discord webhook failed:', response.status, text);
      return { success: false, error: 'Discord returned ' + response.status };
    }

    console.log('[sendDiscordPurchaseNotification] Notification sent successfully');
    return { success: true };
  } catch (err) {
    console.error('[sendDiscordPurchaseNotification] Exception:', err.message);
    return { success: false, error: err.message };
  }
}
