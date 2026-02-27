/* ============================================================
   PRODUCT SYNC — Fetch, cache, and render products from Worker API
   ============================================================ */
(function () {
  "use strict";

  var CACHE_KEY = "cirkle_products_v2";
  var API_URL = "https://cirkle-products-api.marcusray.workers.dev";

  /* --- Normalize product shape from Worker API --- */
  function normalize(p) {
    var amount = parseFloat(p.price);
    var price = Number.isFinite(amount) ? "€" + amount.toFixed(2) : (p.formatted_price || "See price");

    return {
      id:          String(p.id || p.product_id || p.slug || p.title || p.name || Math.random()).trim(),
      title:       String(p.title || p.name || "Untitled").trim(),
      description: String(p.description || p.short_description || p.body || "").replace(/<[^>]*>/g, "").trim(),
      price:       price,
      image:       String(p.coverImage || p.cover_image || p.image || p.image_url || p.thumbnail || "").trim(),
      checkoutUrl: "",
      sales:       p.sales_count || p.sales || 0,
      currency:    p.currency || "EUR",
      rawPrice:    Number.isFinite(amount) ? amount : 0,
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

  /* --- Main sync from Worker API --- */
  async function sync(force) {
    var cache = getCache();
    var mins  = 2;
    var age   = cache.lastSyncedAt ? (Date.now() - new Date(cache.lastSyncedAt).getTime()) / 60000 : Infinity;

    if (!force && cache.products.length > 0 && age < mins) return cache;

    try {
      var res = await fetch(API_URL + "/products", { cache: "no-store" });
      if (!res.ok) throw new Error("Products API returned " + res.status);
      var json = await res.json();
      var rows = Array.isArray(json) ? json : (json.products || json.data || []);
      var normalized = rows.map(normalize).filter(function (p) { return p.id; });
      return setCache(normalized);
    } catch (e) {
      console.warn("Products sync failed, using cache:", e.message);
      if (cache.products.length) return cache;
      return { products: [], lastSyncedAt: null };
    }
  }

  /* --- Render product cards into a grid element --- */
  function renderGrid(containerId, products, limit) {
    var el = document.getElementById(containerId);
    if (!el) return;

    var list = limit ? products.slice(0, limit) : products;

    if (!list.length) {
      el.innerHTML = '<div class="content-card" style="text-align:center"><h3>No products yet</h3><p>Products will appear here once added in the admin portal.</p></div>';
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
    renderGrid: renderGrid
  };

  /* --- Auto-init on pages that have a product grid --- */
  if (document.getElementById("productsGrid")) {
    sync(false).then(function (cache) {
      renderGrid("productsGrid", cache.products);
      var meta = document.getElementById("syncMeta");
      if (meta) {
        meta.textContent = cache.lastSyncedAt
          ? cache.products.length + " products \u00b7 Last synced " + new Date(cache.lastSyncedAt).toLocaleString()
          : "No products available yet.";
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
