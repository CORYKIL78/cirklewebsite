/* ============================================================
   PRODUCT SYNC - Fetch, cache, and render products from Worker API
   ============================================================ */
(function () {
  "use strict";

  var CACHE_KEY = "cirkle_products_v2";
  var API_URL = "https://cirkle-products-api.marcusray.workers.dev";
  var cachedData = { products: [], lastSyncedAt: null }; // Module-level cache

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
    // Return the module-level cache
    return cachedData;
  }

  function setCache(products) {
    // Store in module-level cache
    cachedData = { products: products, lastSyncedAt: new Date().toISOString() };
    return cachedData;
  }

  async function sync(force) {
    try {
      var res = await fetch(API_URL + "/products", { cache: "no-store" });
      if (!res.ok) throw new Error("Products API returned " + res.status);
      var json = await res.json();
      var rows = Array.isArray(json) ? json : (json.products || json.data || []);
      var normalized = rows.map(normalize).filter(function (p) { return p.id; });
      console.log("Products loaded:", normalized.length);
      return setCache(normalized);
    } catch (e) {
      console.warn("Products sync failed:", e.message);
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

  function showBasketPopup(product) {
    var popup = document.getElementById('basketPopup');
    if (!popup) return;
    
    document.getElementById('basketPopupTitle').textContent = product.title;
    document.getElementById('basketPopupPrice').textContent = product.price;
    document.getElementById('basketPopupImage').src = product.image || '';
    
    popup.classList.add('show');
    
    setTimeout(function() {
      popup.classList.remove('show');
    }, 3000);
  }

  function triggerParcelAnimation(btn, product) {
    var parcel = document.createElement('div');
    parcel.className = 'parcel-animation';
    parcel.textContent = '📦';
    
    var btnRect = btn.getBoundingClientRect();
    var basketRect = document.getElementById('basketPopup').getBoundingClientRect();
    
    var startX = btnRect.left + btnRect.width / 2;
    var startY = btnRect.top + btnRect.height / 2;
    var endX = basketRect.left + basketRect.width / 2;
    var endY = basketRect.top + basketRect.height / 2;
    
    parcel.style.setProperty('--start-x', (startX) + 'px');
    parcel.style.setProperty('--start-y', (startY) + 'px');
    parcel.style.setProperty('--end-x', (endX - startX) + 'px');
    parcel.style.setProperty('--end-y', (endY - startY) + 'px');
    
    document.body.appendChild(parcel);
    
    setTimeout(function() {
      parcel.remove();
    }, 800);
  }

  function updateButtonState(btn, productId, alreadyInCart) {
    if (alreadyInCart) {
      btn.textContent = 'Already in your Basket';
      btn.style.background = '#4a5f7f';
      btn.style.color = '#8fa8c4';
      btn.disabled = true;
    } else {
      btn.textContent = 'Add to Cart';
      btn.style.background = '';
      btn.style.color = '';
      btn.disabled = false;
    }
  }

  function checkProductOwnership(email, productId) {
    if (!email) return Promise.resolve(false);
    return fetch('https://cirkle-products-api.marcusray.workers.dev/check-owned?email=' + encodeURIComponent(email) + '&productId=' + encodeURIComponent(productId))
      .then(function(res) { return res.ok ? res.json() : { owned: false }; })
      .catch(function() { return { owned: false }; });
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
      console.log("Rendering product:", p.title, "Images:", p.productImages ? p.productImages.length : (p.image ? 1 : 0));
      
      // Get all images (support both old single coverImage and new productImages array)
      var images = [];
      if (Array.isArray(p.productImages) && p.productImages.length > 0) {
        images = p.productImages;
      } else if (p.image) {
        images = [p.image];
      }
      
      var imageCount = images.length;
      var firstImage = images.length > 0 ? images[0] : null;
      var hasMultiple = imageCount > 1;
      
      // Create carousel with fade effect
      var carouselHtml = '';
      if (images.length > 0) {
        carouselHtml = '<div style="position:relative;width:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(0,180,255,.1),rgba(16,185,129,.1));border-radius:12px;overflow:hidden">';
        
        // Image container with fade effect
        carouselHtml += '<div style="position:relative;width:100%;height:auto">';
        images.forEach(function(img, idx) {
          carouselHtml += '<img src="' + img + '" alt="' + p.title + '" loading="lazy" data-img-idx="' + idx + '" class="product-carousel-img" style="width:100%;height:auto;display:' + (idx === 0 ? 'block' : 'none') + ';transition:opacity .5s ease;border-radius:12px;object-fit:cover" />';
        });
        carouselHtml += '</div>';
        
        // Image counter for multiple images
        if (hasMultiple) {
          carouselHtml += '<div style="position:absolute;bottom:12px;right:12px;background:rgba(0,0,0,.6);color:#fff;padding:4px 10px;border-radius:20px;font-size:.75rem;font-weight:600">' + (imageCount) + ' images</div>';
        }
        
        carouselHtml += '</div>';
      } else {
        carouselHtml = '<div style="width:100%;height:360px;background:linear-gradient(135deg,rgba(0,180,255,.1),rgba(16,185,129,.1));border-radius:12px;display:flex;align-items:center;justify-content:center;color:#90a4bf;font-size:.9rem">No Image</div>';
      }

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
        '<div class="product-img" onclick="' + (isSoldOut ? '' : 'CirkleProducts.showProductDetail(\'' + encodeURIComponent(p.id) + '\')') + '" style="overflow:hidden;border-radius:12px;margin-bottom:12px;position:relative">' + carouselHtml + statusBadge + '</div>' +
        '<div class="product-body" style="flex-grow:1;display:flex;flex-direction:column">' +
          '<h3 onclick="' + (isSoldOut ? '' : 'CirkleProducts.showProductDetail(\'' + encodeURIComponent(p.id) + '\')') + '" style="cursor:' + (isSoldOut ? 'default' : 'pointer') + ';margin-bottom:8px;color:var(--text)">' + p.title + '</h3>' +
          '<p class="product-price" style="font-size:1.3em;font-weight:600;color:#00d4ff;margin-bottom:12px">' + (p.price || 'See price') + '</p>' +
          '<div class="product-footer" style="display:flex;gap:8px;margin-top:auto">' +
            '<button class="btn btn-primary btn-sm js-add-cart" data-product-id="' + encodeURIComponent(p.id) + '" data-product-title="' + p.title.replace(/"/g, '&quot;') + '" data-product-image="' + (p.image || '').replace(/"/g, '&quot;') + '" data-product-price="' + p.price.replace(/"/g, '&quot;') + '" style="flex:1' + (isSoldOut ? ';opacity:.5;cursor:not-allowed;pointer-events:none' : '') + '">Add to Cart</button>' +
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
      if (window.CIRKLE_PURCHASES_PAUSED) {
        btn.textContent = "Purchases paused";
        btn.disabled = true;
        btn.style.opacity = ".6";
        btn.style.cursor = "not-allowed";
        return;
      }
      // Check if product is already in cart and update button text
      var productId = decodeURIComponent(btn.getAttribute("data-product-id") || "");
      var cart = [];
      try {
        cart = JSON.parse(localStorage.getItem("cirkle_cart") || "[]");
        if (!Array.isArray(cart)) cart = [];
      } catch (e) { cart = []; }
      
      var inCart = cart.some(function(item) { return String(item.id) === String(productId); });
      if (inCart) {
        btn.textContent = 'Already in your Basket';
        btn.style.background = '#4a5f7f';
        btn.style.color = '#8fa8c4';
        btn.disabled = true;
      }
      
      btn.addEventListener("click", function (e) {
        var productId = decodeURIComponent(btn.getAttribute("data-product-id") || "");
        var product = list.find(function (item) { return String(item.id) === String(productId); });
        if (!product) return;
        
        e.preventDefault();
        track(product.id, "add-to-cart");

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
            image: product.image || null,
            checkoutUrl: product.checkoutUrl || ""
          });
          localStorage.setItem("cirkle_cart", JSON.stringify(cart));
          
          // Dispatch custom event for current-tab updates (storage event only fires on other tabs)
          window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { cart: cart } }));
          
          // Trigger parcel animation and basket popup
          triggerParcelAnimation(btn, product);
          showBasketPopup(product);
        }

        updateButtonState(btn, product.id, alreadyInCart);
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

  function nextProductImage() {
    var modal = document.getElementById('productDetailModal');
    if (!modal) return;
    var current = parseInt(modal.dataset.currentImage || 0);
    var total = parseInt(modal.dataset.totalImages || 1);
    var next = (current + 1) % total;
    showProductImage(next);
  }

  function prevProductImage() {
    var modal = document.getElementById('productDetailModal');
    if (!modal) return;
    var current = parseInt(modal.dataset.currentImage || 0);
    var total = parseInt(modal.dataset.totalImages || 1);
    var prev = (current - 1 + total) % total;
    showProductImage(prev);
  }

  function showProductImage(idx) {
    var modal = document.getElementById('productDetailModal');
    if (!modal) return;
    
    var imgs = modal.querySelectorAll('.modal-product-img');
    imgs.forEach(function(img) { img.style.display = 'none'; });
    if (imgs[idx]) {
      imgs[idx].style.display = 'block';
    }
    
    modal.dataset.currentImage = idx;
    var count = modal.querySelector('#imageCount');
    if (count) {
      count.textContent = (idx + 1) + ' / ' + imgs.length;
    }
  }

  window.CirkleProducts = {
    sync: sync,
    getCache: getCache,
    setCache: setCache,
    renderGrid: renderGrid,
    showProductDetail: function(productId) {
      try {
        productId = decodeURIComponent(productId);
        var cache = getCache();
        var product = cache.products.find(function(p) { return String(p.id) === String(productId); });
        if (!product) {
          console.error('[showProductDetail] Product not found:', productId);
          return;
        }
        track(product.id, "click");
      
      // Update URL to reflect product view
      if (window.history && window.history.replaceState) {
        window.history.replaceState({productId: product.id}, '', '/products/' + encodeURIComponent(product.id));
      }
      
      // Get all images
      var images = [];
      if (Array.isArray(product.productImages) && product.productImages.length > 0) {
        images = product.productImages;
      } else if (product.image) {
        images = [product.image];
      }
      
      var modal = document.getElementById('productDetailModal') || createProductModal();
      modal.querySelector('#modalProductTitle').textContent = product.title;
      modal.querySelector('#modalProductPrice').textContent = product.price;
      modal.querySelector('#modalProductDesc').textContent = product.description || 'No description available.';
      modal.querySelector('#modalAddToCart').setAttribute('data-product-id', productId);
      
      // Setup image carousel
      var imageContainer = modal.querySelector('#modalProductImageContainer');
      imageContainer.innerHTML = '';
      
      if (images.length === 0) {
        imageContainer.innerHTML = '<div style="width:100%;height:400px;background:rgba(0,0,0,.3);border-radius:12px;display:flex;align-items:center;justify-content:center;color:#7ea0c3">No Image</div>';
        modal.querySelector('#imageNav').style.display = 'none';
      } else {
        images.forEach(function(img, idx) {
          imageContainer.innerHTML += '<img src="' + img + '" alt="Product image ' + (idx + 1) + '" class="modal-product-img" data-idx="' + idx + '" style="width:100%;height:auto;border-radius:12px;display:' + (idx === 0 ? 'block' : 'none') + ';max-height:500px;object-fit:contain" />';
        });
        
        if (images.length > 1) {
          modal.querySelector('#imageNav').style.display = 'flex';
          modal.querySelector('#imageCount').textContent = '1 / ' + images.length;
          modal.dataset.currentImage = 0;
          modal.dataset.totalImages = images.length;
        } else {
          modal.querySelector('#imageNav').style.display = 'none';
        }
      }
      
      // Update add to cart button state
      var addBtn = modal.querySelector('#modalAddToCart');
      var cart = [];
      try {
        cart = JSON.parse(localStorage.getItem("cirkle_cart") || "[]");
        if (!Array.isArray(cart)) cart = [];
      } catch (e) { cart = []; }
      
      var inCart = cart.some(function(item) { return String(item.id) === String(product.id); });
      
      // Check if product is owned (simple client-side check for now)
      var email = localStorage.getItem('user_email');
      if (inCart) {
        addBtn.textContent = 'Already in your Basket';
        addBtn.style.background = '#4a5f7f';
        addBtn.style.color = '#8fa8c4';
        addBtn.disabled = true;
      } else {
        addBtn.textContent = 'Add to Cart';
        addBtn.style.background = '';
        addBtn.style.color = '';
        addBtn.disabled = false;
      }
      
      modal.classList.add('show');
      } catch (e) {
        console.error('[showProductDetail] Error displaying product:', e);
      }
    }
  };

  function nextProductImage() {
    var modal = document.getElementById('productDetailModal');
    if (!modal) return;
    var current = parseInt(modal.dataset.currentImage || 0);
    var total = parseInt(modal.dataset.totalImages || 1);
    var next = (current + 1) % total;
    showProductImage(next);
  }

  function prevProductImage() {
    var modal = document.getElementById('productDetailModal');
    if (!modal) return;
    var current = parseInt(modal.dataset.currentImage || 0);
    var total = parseInt(modal.dataset.totalImages || 1);
    var prev = (current - 1 + total) % total;
    showProductImage(prev);
  }

  function showProductImage(idx) {
    var modal = document.getElementById('productDetailModal');
    if (!modal) return;
    
    var imgs = modal.querySelectorAll('.modal-product-img');
    imgs.forEach(function(img) { img.style.display = 'none'; });
    if (imgs[idx]) {
      imgs[idx].style.display = 'block';
    }
    
    modal.dataset.currentImage = idx;
    var count = modal.querySelector('#imageCount');
    if (count) {
      count.textContent = (idx + 1) + ' / ' + imgs.length;
    }
  }

  function createProductModal() {
    var modal = document.createElement('div');
    modal.id = 'productDetailModal';
    modal.className = 'product-modal';
    modal.innerHTML = `
      <div class="modal-overlay" onclick="this.parentElement.classList.remove('show')"></div>
      <div class="modal-content">
        <button class="modal-close" onclick="this.closest('.product-modal').classList.remove('show')">✕</button>
        <div class="modal-body">
          <div id="modalProductImageContainer" style="position:relative;width:100%;margin-bottom:20px;border-radius:12px;overflow:hidden;background:#000">
            <!-- Images injected by showProductDetail -->
          </div>
          <div id="imageNav" style="display:none;justify-content:space-between;align-items:center;margin:-35px 0 15px 0;position:relative;z-index:10">
            <button onclick="prevProductImage()" style="background:rgba(0,0,0,.7);color:white;border:none;padding:8px 12px;border-radius:6px;cursor:pointer;font-size:18px;font-weight:bold">❮</button>
            <span id="imageCount" style="color:#7ea0c3;font-weight:bold;font-size:14px">1 / 1</span>
            <button onclick="nextProductImage()" style="background:rgba(0,0,0,.7);color:white;border:none;padding:8px 12px;border-radius:6px;cursor:pointer;font-size:18px;font-weight:bold">❯</button>
          </div>
          <h2 id="modalProductTitle" style="margin-bottom:8px"></h2>
          <p id="modalProductPrice" style="font-size:1.5em;color:#00d4ff;font-weight:600;margin-bottom:16px"></p>
          <p id="modalProductDesc" style="color:var(--muted);line-height:1.6;margin-bottom:20px"></p>
          <button id="modalAddToCart" class="btn btn-primary" style="width:100%;padding:14px">Add to Cart</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    
    // Handle modal close and reset URL
    var closeObserver = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (modal.classList.contains('show') === false) {
          // Modal was closed, reset URL
          if (window.history && window.history.replaceState) {
            window.history.replaceState({}, '', '/products');
          }
        }
      });
    });
    
    closeObserver.observe(modal, { attributes: true, attributeFilter: ['class'] });
    
    modal.querySelector('#modalAddToCart').addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      if (window.CIRKLE_PURCHASES_PAUSED) return;
      
      var productId = decodeURIComponent(this.getAttribute('data-product-id'));
      var cache = getCache();
      var product = cache.products.find(function(p) { return String(p.id) === String(productId); });
      if (!product || this.disabled) return;
      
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
          image: product.image || null,
          checkoutUrl: product.checkoutUrl || ""
        });
        localStorage.setItem("cirkle_cart", JSON.stringify(cart));
        
        // Dispatch custom event for current-tab updates (storage event only fires on other tabs)
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { cart: cart } }));
        
        // Trigger parcel animation and basket popup
        triggerParcelAnimation(this, product);
        showBasketPopup(product);
      }
      
      this.textContent = 'Already in your Basket';
      this.style.background = '#4a5f7f';
      this.style.color = '#8fa8c4';
      this.disabled = true;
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
