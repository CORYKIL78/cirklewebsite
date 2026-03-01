/* ============================================================
   PRODUCT SYNC - Fetch, cache, and render products from Worker API
   ============================================================ */
(function () {
  "use strict";

  var CACHE_KEY = "cirkle_products_v2";
  var API_URL = "https://cirkle-products-api.marcusray.workers.dev";

  function normalize(p) {
    var amount = parseFloat(p.price);
    var price = Number.isFinite(amount) ? "€" + amount.toFixed(2) : (p.formatted_price || "See price");

    var rawImage = String(p.coverImage || p.cover_image || p.image || p.image_url || p.thumbnail || "").trim();
    
    // Fix base64 images: if it's a long string that doesn't start with http/data:, it's raw base64
    if (rawImage && !rawImage.startsWith('http') && !rawImage.startsWith('data:') && rawImage.length > 200) {
      rawImage = 'data:image/png;base64,' + rawImage;
    }

    return {
      id: String(p.id || p.product_id || p.slug || p.title || p.name || Math.random()).trim(),
      title: String(p.title || p.name || "Untitled").trim(),
      description: String(p.description || p.short_description || p.body || "").replace(/<[^>]*>/g, "").trim(),
      price: price,
      image: rawImage,
      featured: p.featured || false,
      status: String(p.status || "active").trim(),
      inventoryCount: typeof p.inventoryCount === "number" ? p.inventoryCount : null,
      checkoutUrl: "",
      sales: p.sales_count || p.sales || 0,
      currency: p.currency || "EUR",
      rawPrice: Number.isFinite(amount) ? amount : 0,
      createdAt: p.created_at || p.date || null
    };
  }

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

  async function sync(force) {
    var cache = getCache();
    var mins = 2;
    var age = cache.lastSyncedAt ? (Date.now() - new Date(cache.lastSyncedAt).getTime()) / 60000 : Infinity;

    if (!force && cache.products.length > 0 && age < mins) return cache;

    try {
      var res = await fetch(API_URL + "/products", { cache: "no-store" });
      if (!res.ok) throw new Error("Products API returned " + res.status);
      var json = await res.json();
      var rows = Array.isArray(json) ? json : (json.products || json.data || []);
      var normalized = rows.map(normalize).filter(function (p) { return p.id; });
      console.log("Products loaded:", normalized.length, normalized);
      return setCache(normalized);
    } catch (e) {
      console.warn("Products sync failed, using cache:", e.message);
      if (cache.products.length) return cache;
      return { products: [], lastSyncedAt: null };
    }
  }

  function track(productId, event) {
    if (!productId || !event) return;
    fetch(API_URL + "/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: String(productId), event: String(event) })
    }).catch(function () {});
  }

  function renderGrid(containerId, products, limit) {
    var el = document.getElementById(containerId);
    if (!el) return;

    var list = limit ? products.slice(0, limit) : products;

    if (!list.length) {
      el.innerHTML = '<div class="content-card" style="text-align:center"><h3>No products yet</h3><p>Products will appear here once added in the admin portal.</p></div>';
      return;
    }

    el.innerHTML = list.map(function (p, i) {
      console.log("Rendering product:", p.title, "Image:", p.image);
      var img = p.image
        ? '<img src="' + p.image + '" alt="' + p.title + '" loading="lazy" style="width:100%;height:280px;object-fit:cover;border-radius:12px;background:linear-gradient(135deg,rgba(0,180,255,.1),rgba(16,185,129,.1))" />'
        : '<div style="width:100%;height:280px;background:linear-gradient(135deg,rgba(0,180,255,.1),rgba(16,185,129,.1));border-radius:12px;display:flex;align-items:center;justify-content:center;color:#90a4bf;font-size:.9rem">Product Image</div>';

      var statusBadge = '';
      var isSoldOut = p.status === 'sold-out';
      if (p.status === 'sold-out') {
        statusBadge = '<span style="position:absolute;top:12px;right:12px;background:rgba(255,50,50,.9);color:#fff;padding:6px 12px;border-radius:20px;font-size:.75rem;font-weight:600">Sold Out</span>';
      } else if (p.status === 'limited-copies' && typeof p.inventoryCount === 'number') {
        var copies = p.inventoryCount;
        var label = copies === 1 ? 'copy' : 'copies';
        statusBadge = '<span style="position:absolute;top:12px;right:12px;background:rgba(255,165,0,.9);color:#fff;padding:6px 12px;border-radius:20px;font-size:.75rem;font-weight:600">' + copies + ' ' + label + '</span>';
      }

      return '<article class="product-card reveal delay-' + ((i % 5) + 1) + '" style="cursor:pointer;display:flex;flex-direction:column;position:relative' + (isSoldOut ? ';opacity:.7' : '') + '">' +
        '<div class="product-img" onclick="' + (isSoldOut ? '' : 'CirkleProducts.showProductDetail(\'' + encodeURIComponent(p.id) + '\')') + '" style="overflow:hidden;border-radius:12px;margin-bottom:12px;position:relative">' + img + statusBadge + '</div>' +
        '<div class="product-body" style="flex-grow:1;display:flex;flex-direction:column">' +
          '<h3 onclick="' + (isSoldOut ? '' : 'CirkleProducts.showProductDetail(\'' + encodeURIComponent(p.id) + '\')') + '" style="cursor:' + (isSoldOut ? 'default' : 'pointer') + ';margin-bottom:8px;color:var(--text)">' + p.title + '</h3>' +
          '<p class="product-price" style="font-size:1.3em;font-weight:600;color:#00d4ff;margin-bottom:12px">' + (p.price || 'See price') + '</p>' +
          '<div class="product-footer" style="display:flex;gap:8px;margin-top:auto">' +
            '<button class="btn btn-primary btn-sm js-add-cart" data-product-id="' + encodeURIComponent(p.id) + '" style="flex:1' + (isSoldOut ? ';opacity:.5;cursor:not-allowed;pointer-events:none' : '') + '">' + (isSoldOut ? 'Sold Out' : 'Add to Cart') + '</button>' +
            '<button class="btn btn-secondary btn-sm" onclick="' + (isSoldOut ? '' : 'CirkleProducts.showProductDetail(\'' + encodeURIComponent(p.id) + '\'); return false;') + '" style="flex:1' + (isSoldOut ? ';opacity:.5;cursor:not-allowed;pointer-events:none' : '') + '">Details</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join("");

    list.forEach(function (p) {
      track(p.id, "view");
    });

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
        track(product.id, "click");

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

  window.CirkleProducts = {
    sync: sync,
    getCache: getCache,
    setCache: setCache,
    renderGrid: renderGrid,
    showProductDetail: function(productId) {
      productId = decodeURIComponent(productId);
      var cache = getCache();
      var product = cache.products.find(function(p) { return String(p.id) === String(productId); });
      if (!product) return;
      track(product.id, "click");
      
      var modal = document.getElementById('productDetailModal') || createProductModal();
      modal.querySelector('#modalProductTitle').textContent = product.title;
      modal.querySelector('#modalProductImage').src = product.image;
      modal.querySelector('#modalProductPrice').textContent = product.price;
      modal.querySelector('#modalProductDesc').textContent = product.description || 'No description available.';
      modal.querySelector('#modalAddToCart').setAttribute('data-product-id', productId);
      modal.classList.add('show');
    }
  };

  function createProductModal() {
    var modal = document.createElement('div');
    modal.id = 'productDetailModal';
    modal.className = 'product-modal';
    modal.innerHTML = `
      <div class="modal-overlay" onclick="this.parentElement.classList.remove('show')"></div>
      <div class="modal-content">
        <button class="modal-close" onclick="this.closest('.product-modal').classList.remove('show')">✕</button>
        <div class="modal-body">
          <img id="modalProductImage" src="" alt="Product" style="width:100%;height:300px;object-fit:cover;border-radius:12px;margin-bottom:20px"/>
          <h2 id="modalProductTitle" style="margin-bottom:8px"></h2>
          <p id="modalProductPrice" style="font-size:1.5em;color:#00d4ff;font-weight:600;margin-bottom:16px"></p>
          <p id="modalProductDesc" style="color:var(--muted);line-height:1.6;margin-bottom:20px"></p>
          <button id="modalAddToCart" class="btn btn-primary" style="width:100%;padding:14px">Add to Cart</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    
    modal.querySelector('#modalAddToCart').addEventListener('click', function() {
      var productId = decodeURIComponent(this.getAttribute('data-product-id'));
      var cache = getCache();
      var product = cache.products.find(function(p) { return String(p.id) === String(productId); });
      if (!product) return;
      
      var cart = [];
      try {
        cart = JSON.parse(localStorage.getItem("cirkle_cart") || "[]");
        if (!Array.isArray(cart)) cart = [];
      } catch (e) { cart = []; }
      
      function parsePriceValue(product) {
        if (typeof product.rawPrice === "number" && !isNaN(product.rawPrice)) return product.rawPrice;
        if (typeof product.price === "string") {
          var parsed = parseFloat(product.price.replace(/[^0-9.]/g, ""));
          if (!isNaN(parsed)) return parsed;
        }
        return 0;
      }
      
      var alreadyInCart = cart.some(function(item) { return String(item.id) === String(product.id); });
      if (!alreadyInCart) {
        cart.push({
          id: String(product.id),
          title: product.title,
          price: parsePriceValue(product).toFixed(2),
          checkoutUrl: product.checkoutUrl || ""
        });
        localStorage.setItem("cirkle_cart", JSON.stringify(cart));
      }
      
      this.textContent = alreadyInCart ? "In Cart" : "Added!";
      var self = this;
      setTimeout(function() { self.textContent = "Add to Cart"; }, 1000);
      modal.classList.remove('show');
    });
    
    return modal;
  }

  // Test data seeding - for debugging
  window.CirkleProducts.seedTestData = function() {
    var testProducts = [
      {
        id: 'test_1',
        title: 'Test',
        price: '€4.00',
        description: 'Test product',
        image: 'https://placehold.co/640x360/0b1b33/9fd8ff?text=Test+Product+1',
        featured: true,
        status: 'active',
        inventoryCount: null,
        sales: 123,
        currency: 'EUR',
        rawPrice: 4.00,
        createdAt: new Date().toISOString()
      },
      {
        id: 'test_2',
        title: 'Premium Script Pack',
        price: '€19.99',
        description: 'Advanced scripting tools for development',
        image: 'https://placehold.co/640x360/18243b/00d4ff?text=Premium+Scripts',
        featured: true,
        status: 'active',
        inventoryCount: null,
        sales: 45,
        currency: 'EUR',
        rawPrice: 19.99,
        createdAt: new Date().toISOString()
      }
    ];
    setCache(testProducts);
    console.log('Test data seeded:', testProducts);
    return testProducts;
  };

  if (document.getElementById("productsGrid")) {
    sync(false).then(function (cache) {
      renderGrid("productsGrid", cache.products);
      var meta = document.getElementById("syncMeta");
      if (meta) {
        meta.textContent = cache.lastSyncedAt
          ? cache.products.length + " products · Last synced " + new Date(cache.lastSyncedAt).toLocaleString()
          : "No products available yet.";
      }
    });
  }

  if (document.getElementById("featuredGrid")) {
    sync(false).then(function (cache) {
      var featured = cache.products.filter(function(p) { return p.featured === true; });
      if (featured.length > 0) {
        var featuredSection = document.getElementById("featuredSection");
        if (featuredSection) {
          featuredSection.style.display = "block";
        }
        renderGrid("featuredGrid", featured);
      }
    });
  }
})();
