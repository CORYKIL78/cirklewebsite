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
      // ==================== CONFIG ====================

      // GET /config - Get public configuration
      if (method === 'GET' && path === '/config') {
        return json({
          stripePublishableKey: env.STRIPE_PUBLISHABLE_KEY,
          apiUrl: 'https://cirkle-products-api.marcusray.workers.dev'
        }, corsHeaders);
      }

      // ==================== PRODUCTS ====================
      
      // GET /products - List all products
      if (method === 'GET' && path === '/products') {
        const data = await env.PRODUCTS_KV.get('products_list');
        const products = data ? JSON.parse(data) : [];
        return json(products, corsHeaders);
      }

      // POST /products - Create product
      if (method === 'POST' && path === '/products') {
        const product = await request.json();
        
        if (!product.title || !product.price || !product.description) {
          return json({ error: 'Missing required fields' }, corsHeaders, 400);
        }

        // Generate ID and add metadata
        const id = Date.now().toString();
        const enriched = {
          ...product,
          id,
          createdAt: new Date().toISOString(),
          views: 0,
          clicks: 0,
          purchases: 0,
          revenue: 0,
          downloads: 0
        };

        const data = await env.PRODUCTS_KV.get('products_list');
        const products = data ? JSON.parse(data) : [];
        products.push(enriched);
        await env.PRODUCTS_KV.put('products_list', JSON.stringify(products));

        return json({ success: true, product: enriched }, corsHeaders);
      }

      // PUT /products/:id - Update product
      if (method === 'PUT' && path.match(/^\/products\/[^/]+$/)) {
        const id = path.split('/')[2];
        const updated = await request.json();

        const data = await env.PRODUCTS_KV.get('products_list');
        const products = data ? JSON.parse(data) : [];

        const index = products.findIndex(p => p.id === id);
        if (index === -1) {
          return json({ error: 'Product not found' }, corsHeaders, 404);
        }

        products[index] = { ...products[index], ...updated, updatedAt: new Date().toISOString() };
        await env.PRODUCTS_KV.put('products_list', JSON.stringify(products));

        return json({ success: true, product: products[index] }, corsHeaders);
      }

      // DELETE /products/:id - Delete product
      if (method === 'DELETE' && path.match(/^\/products\/[^/]+$/)) {
        const id = path.split('/')[2];

        const data = await env.PRODUCTS_KV.get('products_list');
        const products = data ? JSON.parse(data) : [];

        const index = products.findIndex(p => p.id === id);
        if (index === -1) {
          return json({ error: 'Product not found' }, corsHeaders, 404);
        }

        products.splice(index, 1);
        await env.PRODUCTS_KV.put('products_list', JSON.stringify(products));

        return json({ success: true }, corsHeaders);
      }

      // ==================== ANALYTICS ====================

      // POST /analytics/track - Track view, click, download
      if (method === 'POST' && path === '/analytics/track') {
        const { productId, event } = await request.json();
        
        if (!productId || !event) {
          return json({ error: 'Missing productId or event' }, corsHeaders, 400);
        }

        // Update product stats
        const data = await env.PRODUCTS_KV.get('products_list');
        const products = data ? JSON.parse(data) : [];
        const product = products.find(p => p.id === productId);

        if (product) {
          if (event === 'view') product.views = (product.views || 0) + 1;
          if (event === 'click') product.clicks = (product.clicks || 0) + 1;
          if (event === 'download') product.downloads = (product.downloads || 0) + 1;
          
          await env.PRODUCTS_KV.put('products_list', JSON.stringify(products));
        }

        return json({ success: true }, corsHeaders);
      }

      // GET /analytics/:productId - Get product analytics
      if (method === 'GET' && path.match(/^\/analytics\/[^/]+$/)) {
        const productId = path.split('/')[2];
        
        const data = await env.PRODUCTS_KV.get('products_list');
        const products = data ? JSON.parse(data) : [];
        const product = products.find(p => p.id === productId);

        if (!product) {
          return json({ error: 'Product not found' }, corsHeaders, 404);
        }

        const totalViews = product.views || 0;
        const totalClicks = product.clicks || 0;
        const purchases = product.purchases || 0;

        return json({
          id: product.id,
          title: product.title,
          views: totalViews,
          clicks: totalClicks,
          clickThroughRate: totalViews > 0 ? (totalClicks / totalViews * 100).toFixed(2) + '%' : '0%',
          purchases: purchases,
          conversionRate: totalViews > 0 ? (purchases / totalViews * 100).toFixed(2) + '%' : '0%',
          revenue: (product.revenue || 0).toFixed(2),
          downloads: product.downloads || 0,
          averageRevenue: purchases > 0 ? ((product.revenue || 0) / purchases).toFixed(2) : '0'
        }, corsHeaders);
      }

      // GET /analytics - Get all analytics
      if (method === 'GET' && path === '/analytics') {
        const data = await env.PRODUCTS_KV.get('products_list');
        const products = data ? JSON.parse(data) : [];

        const analytics = products.map(product => ({
          id: product.id,
          title: product.title,
          views: product.views || 0,
          clicks: product.clicks || 0,
          purchases: product.purchases || 0,
          revenue: (product.revenue || 0).toFixed(2),
          downloads: product.downloads || 0,
          conversionRate: ((product.purchases || 0) / (product.views || 1) * 100).toFixed(2) + '%'
        }));

        return json(analytics, corsHeaders);
      }

      // ==================== CUSTOMERS ====================

      // GET /customers - Get all customers with purchase history
      if (method === 'GET' && path === '/customers') {
        const data = await env.PRODUCTS_KV.get('customers_list');
        const customers = data ? JSON.parse(data) : [];
        customers.sort((a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime());
        return json(customers, corsHeaders);
      }

      // POST /customers - Create/update customer record (internal use from checkout)
      if (method === 'POST' && path === '/customers') {
        const body = await request.json();
        const required = ['firstName', 'email', 'products'];

        const missing = required.filter(key => !body[key]);
        if (missing.length) {
          return json({ error: `Missing required fields: ${missing.join(', ')}` }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('customers_list');
        const customers = data ? JSON.parse(data) : [];

        // Check if customer already exists
        const existing = customers.find(c => c.email.toLowerCase() === String(body.email).toLowerCase());
        
        const now = new Date().toISOString();
        const customer = {
          id: existing ? existing.id : `cust_${Date.now()}`,
          firstName: String(body.firstName).trim(),
          email: String(body.email).trim().toLowerCase(),
          products: body.products || [],
          purchaseDate: body.purchaseDate || now,
          totalPrice: body.totalPrice || 0,
          createdAt: existing ? existing.createdAt : now,
          updatedAt: now
        };

        if (existing) {
          const index = customers.findIndex(c => c.id === existing.id);
          customers[index] = customer;
        } else {
          customers.push(customer);
        }

        await env.PRODUCTS_KV.put('customers_list', JSON.stringify(customers));
        return json({ success: true, customer }, corsHeaders);
      }

      // ==================== MARKETING CLIENTS ====================

      // GET /marketing/clients - List marketing clients
      if (method === 'GET' && path === '/marketing/clients') {
        const data = await env.PRODUCTS_KV.get('marketing_clients_list');
        const clients = data ? JSON.parse(data) : [];
        clients.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return json({ clients }, corsHeaders);
      }

      // POST /marketing/clients - Create a marketing client
      if (method === 'POST' && path === '/marketing/clients') {
        const body = await request.json();
        const required = [
          'businessName',
          'discordServer',
          'robloxCommunityLink',
          'businessEmail',
          'representativeName',
          'discordUsername',
          'pricing'
        ];

        const missing = required.filter(key => !body[key]);
        if (missing.length) {
          return json({ error: `Missing required fields: ${missing.join(', ')}` }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('marketing_clients_list');
        const clients = data ? JSON.parse(data) : [];

        const exists = clients.find(c => c.businessEmail.toLowerCase() === String(body.businessEmail).toLowerCase());
        if (exists) {
          return json({ error: 'A client with this business email already exists' }, corsHeaders, 409);
        }

        const now = new Date().toISOString();
        const client = {
          id: `mkt_${Date.now()}`,
          businessName: String(body.businessName).trim(),
          discordServer: String(body.discordServer).trim(),
          robloxCommunityLink: String(body.robloxCommunityLink).trim(),
          businessEmail: String(body.businessEmail).trim().toLowerCase(),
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

      // POST /marketing/auth - Login client with email and key
      if (method === 'POST' && path === '/marketing/auth') {
        const { email, key } = await request.json();

        if (!email || !key) {
          return json({ error: 'Email and key are required' }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('marketing_clients_list');
        const clients = data ? JSON.parse(data) : [];

        const client = clients.find(c =>
          c.businessEmail.toLowerCase() === String(email).toLowerCase() &&
          c.key === String(key).trim()
        );

        if (!client) {
          return json({ error: 'Invalid email or key' }, corsHeaders, 401);
        }

        return json({ success: true, client }, corsHeaders);
      }

      // PUT /marketing/clients/:id/advertisement - Update client advertisement text
      if (method === 'PUT' && path.match(/^\/marketing\/clients\/[^/]+\/advertisement$/)) {
        const clientId = path.split('/')[3];
        const { advertisement } = await request.json();

        if (!advertisement || !String(advertisement).trim()) {
          return json({ error: 'Advertisement text is required' }, corsHeaders, 400);
        }

        const data = await env.PRODUCTS_KV.get('marketing_clients_list');
        const clients = data ? JSON.parse(data) : []; and track customer
      if (method === 'POST' && path === '/checkout') {
        const { cartItems, email, firstName } = await request.json();
        
        if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
          return json({ error: 'Cart is empty' }, corsHeaders, 400);
        }

        if (!email) {
          return json({ error: 'Email is required' }, corsHeaders, 400);
        }

        // Get products data
        const data = await env.PRODUCTS_KV.get('products_list');
        const products = data ? JSON.parse(data) : [];

        // Build line items for Stripe
        const lineItems = cartItems.map(item => {
          const product = products.find(p => p.id === item.id);
          if (!product) throw new Error(`Product ${item.id} not found`);

          return {
            price_data: {
              currency: 'eur',
              product_data: {
                name: product.title,
                description: product.description.substring(0, 100)
              },
              unit_amount: Math.round(product.price * 100) // Convert to cents
            },
            quantity: 1
          };
        });

        // Calculate total price
        const totalPrice = cartItems.reduce((sum, item) => {
          const product = products.find(p => p.id === item.id);
          return sum + (product ? product.price : 0);
        }, 0);

        // Create Stripe session using REST API
        const stripeResponse = await stripeAPI(env, 'POST', '/v1/checkout/sessions', {
          payment_method_types: ['card'],
          line_items: lineItems,
          mode: 'payment',
          success_url: `https://cirkledevelopment.co.uk/checkout-success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `https://cirkledevelopment.co.uk/checkout`,
          customer_email: email,
          metadata: {
            cartItems: JSON.stringify(cartItems),
            email,
            firstName: firstName || 'Guest'
          }
        });

        if (stripeResponse.error) {
          return json({ error: stripeResponse.error.message }, corsHeaders, 400);
        }

        // Store customer record with purchase info
        const customerProducts = cartItems.map(item => {
          const product = products.find(p => p.id === item.id);
          return {
            id: item.id,
            title: product ? product.title : 'Unknown Product',
            price: product ? product.price : 0
          };
        });

        const customerData = {
          firstName: firstName || 'Guest',
          email: email,
          products: customerProducts,
          purchaseDate: new Date().toISOString(),
          totalPrice: totalPrice
        };

        // Create customer record
        try {
          await fetch(new URL(request.url).origin + '/customers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(customerData)
          });
        } catch (e) {
          console.error('Failed to store customer:', e);
          // Don't fail the checkout if customer storage fails

      // ==================== STRIPE CHECKOUT ====================

      // POST /checkout - Create Stripe checkout session
      if (method === 'POST' && path === '/checkout') {
        const { cartItems, email } = await request.json();
        
        if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
          return json({ error: 'Cart is empty' }, corsHeaders, 400);
        }

        // Get products data
        const data = await env.PRODUCTS_KV.get('products_list');
        const products = data ? JSON.parse(data) : [];

        // Build line items for Stripe
        const lineItems = cartItems.map(item => {
          const product = products.find(p => p.id === item.id);
          if (!product) throw new Error(`Product ${item.id} not found`);

          return {
            price_data: {
              currency: 'eur',
              product_data: {
                name: product.title,
                description: product.description.substring(0, 100)
              },
              unit_amount: Math.round(product.price * 100) // Convert to cents
            },
            quantity: 1
          };
        });

        // Create Stripe session using REST API
        const stripeResponse = await stripeAPI(env, 'POST', '/v1/checkout/sessions', {
          payment_method_types: ['card'],
          line_items: lineItems,
          mode: 'payment',
          success_url: `https://cirkledevelopment.co.uk/checkout-success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `https://cirkledevelopment.co.uk/checkout`,
          customer_email: email,
          metadata: {
            cartItems: JSON.stringify(cartItems),
            email
          }
        });

        if (stripeResponse.error) {
          return json({ error: stripeResponse.error.message }, corsHeaders, 400);
        }

        return json({ sessionId: stripeResponse.id, url: stripeResponse.url }, corsHeaders);
      }

      // ==================== ACCOUNT & VERIFICATION ====================

      // POST /auth/send-code - Send verification code to email
      if (method === 'POST' && path === '/auth/send-code') {
        const { email } = await request.json();

        if (!email) {
          return json({ error: 'Email required' }, corsHeaders, 400);
        }

        // Generate 6-digit code
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Store code (expires in 15 minutes)
        await env.TRANSACTIONS_KV.put(
          `verify_${email}`,
          code,
          { expirationTtl: 900 }
        );

        // Send email via Resend
        const emailResponse = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: 'development@departments.cirkledevelopment.co.uk',
            to: email,
            subject: 'Your Cirkle Verification Code',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>🔐 Verify Your Account</h2>
                <p>Your verification code is:</p>
                <h1 style="background: #f0f0f0; padding: 20px; text-align: center; border-radius: 8px; letter-spacing: 2px; font-family: monospace;">
                  ${code}
                </h1>
                <p style="color: #666;">This code expires in 15 minutes.</p>
              </div>
            `
          })
        });

        return json({ success: true }, corsHeaders);
      }

      // POST /auth/verify-code - Verify code
      if (method === 'POST' && path === '/auth/verify-code') {
        const { email, code } = await request.json();

        if (!email || !code) {
          return json({ error: 'Email and code required' }, corsHeaders, 400);
        }

        const stored = await env.TRANSACTIONS_KV.get(`verify_${email}`);

        if (stored !== code) {
          return json({ error: 'Invalid code' }, corsHeaders, 400);
        }

        // Create session token
        const token = btoa(`${email}:${Date.now()}`);
        
        // Store token
        await env.TRANSACTIONS_KV.put(
          `session_${token}`,
          email,
          { expirationTtl: 86400 * 30 } // 30 days
        );

        // Clear verification code
        await env.TRANSACTIONS_KV.delete(`verify_${email}`);

        return json({ success: true, token }, corsHeaders);
      }

      // GET /account/purchases - Get user's purchases
      if (method === 'GET' && path === '/account/purchases') {
        const token = url.searchParams.get('token');

        if (!token) {
          return json({ error: 'Token required' }, corsHeaders, 400);
        }

        const email = await env.TRANSACTIONS_KV.get(`session_${token}`);

        if (!email) {
          return json({ error: 'Invalid token' }, corsHeaders, 401);
        }

        // Get all transactions for this email
        const data = await env.PRODUCTS_KV.get('products_list');
        const products = data ? JSON.parse(data) : [];

        // Fetch transactions (you'd store these per email in real app)
        // For now, return empty or implement via webhook data
        const purchases = [];

        return json({ email, purchases }, corsHeaders);
      }

      // 404
      return json({ error: 'Not found' }, corsHeaders, 404);

    } catch (err) {
      console.error(err);
      return json({ error: err.message }, corsHeaders, 500);
    }
  }
};

// Helper: JSON response
function json(data, headers, status = 200) {
  return new Response(JSON.stringify(data), { status, headers });
}

function generateMarketingKey() {
  const digits = Math.floor(1000000000 + Math.random() * 9000000000).toString();
  return `CD_M${digits}`;
}

// Helper: Call Stripe REST API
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
  const result = await response.json();
  
  return result;
}

// Helper: URL encode for Stripe API
function urlEncode(obj, prefix = '') {
  const parts = [];
  
  for (const key in obj) {
    const value = obj[key];
    const fullKey = prefix ? `${prefix}[${key}]` : key;
    
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        const arrayKey = `${fullKey}[${index}]`;
        if (typeof item === 'object') {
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
