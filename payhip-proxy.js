/* ============================================================
   PAYHIP PROXY SERVER — Backend API gateway
   Runs on PORT 3001, bypasses Cloudflare protection
   ============================================================ */
const http = require('http');
const https = require('https');
const url = require('url');

const PORT = 3001;
const PAYHIP_API = "https://payhip.com/api/v1/product/list";

/* Simple request handler */
const server = http.createServer((req, res) => {
  /* Enable CORS */
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  /* Parse query params */
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;

  /* Route: /sync?key=YOUR_API_KEY */
  if (pathname === '/sync' && req.method === 'GET') {
    const apiKey = query.key;
    if (!apiKey) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: "Missing 'key' parameter" }));
      return;
    }

    console.log(`🔄 Proxying Payhip API request with key: ${apiKey.substring(0, 8)}...`);

    /* Make server-to-server request (bypasses Cloudflare) */
    const options = {
      hostname: 'payhip.com',
      path: '/api/v1/product/list',
      method: 'GET',
      headers: {
        'payhip-api-key': apiKey,
        'User-Agent': 'Cirkle-Website/1.0'
      }
    };

    https.request(options, (apiRes) => {
      let data = '';

      apiRes.on('data', (chunk) => {
        data += chunk;
      });

      apiRes.on('end', () => {
        console.log(`✅ Payhip API response status: ${apiRes.statusCode}`);
        
        if (apiRes.statusCode === 200) {
          try {
            const parsed = JSON.parse(data);
            res.writeHead(200);
            res.end(JSON.stringify(parsed));
          } catch (e) {
            console.error('❌ Failed to parse Payhip response:', e.message);
            res.writeHead(500);
            res.end(JSON.stringify({ error: 'Invalid response from Payhip', body: data.substring(0, 200) }));
          }
        } else {
          console.error(`❌ Payhip API error: ${apiRes.statusCode}`);
          res.writeHead(apiRes.statusCode);
          res.end(JSON.stringify({ error: `Payhip API returned ${apiRes.statusCode}`, body: data.substring(0, 200) }));
        }
      });
    }).on('error', (e) => {
      console.error('❌ Proxy request failed:', e.message);
      res.writeHead(500);
      res.end(JSON.stringify({ error: 'Proxy error: ' + e.message }));
    }).end();
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Endpoint not found. Use /sync?key=YOUR_API_KEY' }));
  }
});

server.listen(PORT, () => {
  console.log(`\n✅ Payhip Proxy Server running on http://localhost:${PORT}`);
  console.log(`📍 Endpoint: GET http://localhost:${PORT}/sync?key=YOUR_API_KEY\n`);
});
