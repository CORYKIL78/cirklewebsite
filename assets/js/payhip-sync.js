/* ============================================================
   PAYHIP SYNC — Fetch, cache, and render products from Payhip
   Uses Payhip API v1 with API key authentication
   ============================================================ */
(function () {
  "use strict";

  var CACHE_KEY = "cirkle_products_v2";
  var CORS_PROXIES = [
    "https://corsproxy.io/?",
    "https://api.allorigins.win/raw?url="
  ];
  var PAYHIP_API = "https://payhip.com/api/v1";

  /* --- Normalize product shape from Payhip API --- */
  function normalize(p) {
    var price = "";
    if (p.price !== undefined && p.price !== null) {
      var cur = (p.currency || "GBP").toUpperCase();
      var sym = cur === "GBP" ? "\u00a3" : cur === "USD" ? "$" : cur === "EUR" ? "\u20ac" : cur + " ";
      var amt = parseFloat(p.price);
      price = amt === 0 ? "Free" : sym + amt.toFixed(2);
    } else if (p.formatted_price) {
      price = p.formatted_price;
    }

    var checkoutUrl = "";
    if (p.checkout_url) checkoutUrl = p.checkout_url;
    else if (p.payhip_url) checkoutUrl = p.payhip_url;
    else if (p.slug) checkoutUrl = "https://payhip.com/b/" + p.slug;
    else if (p.product_link) checkoutUrl = p.product_link;
    else if (p.checkoutUrl) checkoutUrl = p.checkoutUrl;
    else if (p.url) checkoutUrl = p.url;

    return {
      id:          String(p.id || p.product_id || p.slug || p.title || p.name || Math.random()).trim(),
      title:       String(p.name || p.title || "Untitled").trim(),
      description: String(p.description || p.short_description || p.body || "").replace(/<[^>]*>/g, "").trim(),
      price:       price,
      image:       String(p.cover_image || p.image || p.image_url || p.thumbnail || "").trim(),
      checkoutUrl: checkoutUrl,
      sales:       p.sales_count || p.sales || 0,
      currency:    p.currency || "GBP",
      rawPrice:    parseFloat(p.price) || 0,
      createdAt:   p.created_at || p.date || null
    };
  }

  /* --- Cache helpers --- */
  function getCache() {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE_KEY));
      if (c && Array.isArray(c.products)) return c;
    } catch (e) {}
    return { products: [], lastSyncedAt: null };
  }

  function setCache(products) {
    var payload = { products: products, lastSyncedAt: new Date().toISOString() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    return payload;
  }

  /* --- Manual / fallback products --- */
  function getManual() {
    try {
      var m = JSON.parse(localStorage.getItem("cirkle_manual_products_v2"));
      if (Array.isArray(m)) return m.map(normalize).filter(function (p) { return p.id; });
    } catch (e) {}
    return [];
  }

  /* --- Fetch from Payhip API with CORS proxy fallback --- */
  async function fetchPayhipAPI(apiKey) {
    var url = PAYHIP_API + "/product/list";
    var headers = { "payhip-api-key": apiKey };

    console.log("🔄 Attempting Payhip API sync with key:", apiKey.substring(0, 8) + "...");

    /* Try direct first */
    try {
      var res = await fetch(url, { headers: headers, cache: "no-store" });
      if (res.ok) {
        var json = await res.json();
        var prods = Array.isArray(json) ? json : (json.data || json.products || json.items || []);
        console.log("✅ Payhip API success:", prods.length, "products");
        return prods.map(normalize);
      } else {
        console.warn("❌ Payhip API returned status", res.status, "— likely Cloudflare protection or invalid key");
      }
    } catch (e) {
      console.warn("❌ Direct Payhip API call failed (CORS/Cloudflare):", e.message);
    }

    /* Try via CORS proxies */
    for (var i = 0; i < CORS_PROXIES.length; i++) {
      try {
        console.log("🔄 Trying CORS proxy:", CORS_PROXIES[i]);
        var proxyUrl = CORS_PROXIES[i] + encodeURIComponent(url);
        var pRes = await fetch(proxyUrl, {
          headers: { "payhip-api-key": apiKey },
          cache: "no-store"
        });
        if (pRes.ok) {
          var pJson = await pRes.json();
          var pProds = Array.isArray(pJson) ? pJson : (pJson.data || pJson.products || pJson.items || []);
          console.log("✅ Proxy success:", pProds.length, "products");
          return pProds.map(normalize);
        } else {
          console.warn("❌ Proxy returned status", pRes.status);
        }
      } catch (e2) {
        console.warn("❌ Proxy " + CORS_PROXIES[i] + " failed:", e2.message);
      }
    }

    console.warn("⚠️ Payhip API unreachable. Use manual JSON products instead.");
    return null;
  }

  /* --- Fetch from generic feed URL --- */
  async function fetchFeed(url) {
    var res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("Feed " + res.status);
    var json = await res.json();
    var rows = Array.isArray(json) ? json : (json.products || json.data || []);
    return rows.map(normalize).filter(function (p) { return p.id; });
  }

  /* --- Main sync --- */
  async function sync(force) {
    var cfg   = window.CirkleConfig.load();
    var cache = getCache();
    var mins  = Math.max(1, cfg.syncIntervalMinutes || 15);
    var age   = cache.lastSyncedAt ? (Date.now() - new Date(cache.lastSyncedAt).getTime()) / 60000 : Infinity;

    if (!force && cache.products.length > 0 && age < mins) return cache;

    /* Try proxy server first (Node.js backend) */
    if (cfg.payhipApiKey) {
      try {
        console.log("🔄 Trying proxy server...");
        var proxyUrl = "http://localhost:3001/sync?key=" + encodeURIComponent(cfg.payhipApiKey);
        var pRes = await fetch(proxyUrl, { cache: "no-store" });
        if (pRes.ok) {
          var pJson = await pRes.json();
          var fetched = Array.isArray(pJson) ? pJson : (pJson.data || pJson.products || pJson.items || []);
          if (fetched && fetched.length) {
            console.log("✅ Proxy server success:", fetched.length, "products");
            return setCache(fetched.map(normalize));
          }
        } else {
          console.warn("⚠️ Proxy server returned", pRes.status);
        }
      } catch (e) {
        console.warn("⚠️ Proxy server unreachable. Make sure to run: node payhip-proxy.js");
      }
    }

    /* Fall back to Payhip API via CORS proxies (unlikely to work due to Cloudflare) */
    if (cfg.payhipApiKey) {
      try {
        console.log("🔄 Trying Payhip API directly...");
        var fetched = await fetchPayhipAPI(cfg.payhipApiKey);
        if (fetched && fetched.length) return setCache(fetched);
      } catch (e) { console.warn("❌ Payhip API sync failed:", e); }
    }

    /* Try feed URL */
    if (cfg.payhipFeedUrl) {
      try {
        console.log("🔄 Trying feed URL...");
        var feedProducts = await fetchFeed(cfg.payhipFeedUrl);
        if (feedProducts.length) return setCache(feedProducts);
      } catch (e) { console.warn("❌ Feed sync failed:", e); }
    }

    /* Fall back to manual */
    console.log("🔄 Trying manual products...");
    var manual = getManual();
    if (manual.length) {
      console.log("✅ Using manual products:", manual.length, "items");
      return setCache(manual);
    }

    console.warn("⚠️ No products found from any source.");
    return cache;
  }

  /* --- Render product cards into a grid element --- */
  function renderGrid(containerId, products, limit) {
    var el = document.getElementById(containerId);
    if (!el) return;

    var list = limit ? products.slice(0, limit) : products;

    if (!list.length) {
      el.innerHTML = '<div class="content-card" style="text-align:center"><h3>No products yet</h3><p>Products will appear here once synced from Payhip or added via the admin portal.</p></div>';
      return;
    }

    el.innerHTML = list.map(function (p, i) {
      var img = p.image
        ? '<img src="' + p.image + '" alt="' + p.title + '" loading="lazy"/>'
        : '<span class="no-img">No image</span>';

      return '<article class="product-card reveal delay-' + ((i % 5) + 1) + '">' +
        '<div class="product-img">' + img + '</div>' +
        '<div class="product-body">' +
          '<h3>' + p.title + '</h3>' +
          '<p class="product-desc">' + (p.description || 'No description available.') + '</p>' +
          '<div class="product-footer">' +
            '<span class="product-price">' + (p.price || 'See price') + '</span>' +
            '<button class="btn btn-primary btn-sm js-add-cart" data-product-id="' + encodeURIComponent(p.id) + '">Add to Basket</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join("");

    function parsePriceValue(product) {
      if (typeof product.rawPrice === "number" && !isNaN(product.rawPrice)) return product.rawPrice;
      if (typeof product.price === "string") {
        var parsed = parseFloat(product.price.replace(/[^0-9.]/g, ""));
        if (!isNaN(parsed)) return parsed;
      }
      return 0;
    }

    el.querySelectorAll(".js-add-cart").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var productId = decodeURIComponent(btn.getAttribute("data-product-id") || "");
        var product = list.find(function (item) { return String(item.id) === String(productId); });
        if (!product) return;

        var cart = [];
        try {
          cart = JSON.parse(localStorage.getItem("cirkle_cart") || "[]");
          if (!Array.isArray(cart)) cart = [];
        } catch (e) { cart = []; }

        var alreadyInCart = cart.some(function (item) { return String(item.id) === String(product.id); });
        if (!alreadyInCart) {
          cart.push({
            id: String(product.id),
            title: product.title,
            price: parsePriceValue(product).toFixed(2),
            checkoutUrl: product.checkoutUrl || ""
          });
          localStorage.setItem("cirkle_cart", JSON.stringify(cart));
        }

        btn.textContent = alreadyInCart ? "In Basket" : "Added";
        setTimeout(function () {
          btn.textContent = "Add to Basket";
        }, 1000);
      });
    });

    el.querySelectorAll(".reveal").forEach(function (card) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
        });
      }, { threshold: 0.1 });
      io.observe(card);
    });
  }

  /* --- Public API --- */
  window.CirkleProducts = {
    sync: sync,
    getCache: getCache,
    setCache: setCache,
    renderGrid: renderGrid,
    fetchPayhipAPI: fetchPayhipAPI
  };

  /* --- Auto-init on pages that have a product grid --- */
  if (document.getElementById("productsGrid")) {
    sync(false).then(function (cache) {
      renderGrid("productsGrid", cache.products);
      var meta = document.getElementById("syncMeta");
      if (meta) {
        meta.textContent = cache.lastSyncedAt
          ? cache.products.length + " products \u00b7 Last synced " + new Date(cache.lastSyncedAt).toLocaleString()
          : "No sync data yet \u2014 configure in admin and sync.";
      }
    });
  }

  /* Home page: featured products (first 3) */
  if (document.getElementById("featuredGrid")) {
    sync(false).then(function (cache) {
      renderGrid("featuredGrid", cache.products, 3);
    });
  }

})();
