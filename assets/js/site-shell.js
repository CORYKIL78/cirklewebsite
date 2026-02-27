/* ============================================================
   SITE SHELL — Injects header, footer, animations, scroll fx
   Loaded on every public page
   ============================================================ */
(function () {
  "use strict";

  /* --- Helpers --- */
  var depth = location.pathname.replace(/^\//, "").split("/").filter(Boolean).length;
  var prefix = depth <= 1 ? "" : "../".repeat(depth - 1);
  function r(p) { return prefix + p; }
  var logoUrl = "https://pe56d.s3.amazonaws.com/o_1iem9s6suksg13at1dfu1ja21e0c1i.png";

  var chevron = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6l4 4 4-4"/></svg>';

  /* --- Header --- */
  var headerEl = document.getElementById("site-header");
  if (headerEl) {
    headerEl.innerHTML = '\
    <header class="site-header" id="mainHeader">\
      <div class="container">\
        <nav class="nav-inner">\
          <a class="nav-brand" href="' + r("") + '">\
            <span class="logo-icon"><img src="' + logoUrl + '" alt="Cirkle logo" loading="eager" decoding="async" /></span> Cirkle Development\
          </a>\
          <div class="nav-links" id="navLinks">\
            <a href="' + r("") + '">Home</a>\
            <div class="nav-dropdown">\
              <button>Resources ' + chevron + '</button>\
              <div class="dropdown-panel">\
                <a href="' + r("resources/cirkleos") + '"><span class="dd-icon">🖥️</span> CirkleOS</a>\
                <a href="' + r("resources/blogs") + '"><span class="dd-icon">📝</span> Blogs</a>\
                <a href="' + r("resources/pal-series") + '"><span class="dd-icon">🤝</span> Pal Series</a>\
                <a href="https://www.roblox.com/games/132122804601498/CD-Product-Hub" target="_blank" rel="noopener"><span class="dd-icon">📦</span> Product Hub</a>\
                <a href="' + r("resources/sentinel-systems") + '"><span class="dd-icon">🛡️</span> Sentinel Security</a>\
              </div>\
            </div>\
            <div class="nav-dropdown">\
              <button>Our Products ' + chevron + '</button>\
              <div class="dropdown-panel">\
                <a href="' + r("products") + '"><span class="dd-icon">🛒</span> All Products</a>\
                <a href="' + r("products") + '#featured"><span class="dd-icon">⭐</span> Featured</a>\
              </div>\
            </div>\
            <div class="nav-dropdown">\
              <button>Corporate ' + chevron + '</button>\
              <div class="dropdown-panel">\
                <a href="' + r("about-us") + '"><span class="dd-icon">🏢</span> About Us</a>\
                <a href="https://allcareers.cirkledevelopment.co.uk/#company/Cirkle%20Development" target="_blank" rel="noopener"><span class="dd-icon">💼</span> Careers</a>\
                <a href="' + r("contact") + '"><span class="dd-icon">✉️</span> Contact</a>\
                <a href="' + r("szimon-ai") + '"><span class="dd-icon">🤖</span> Szimon AI</a>\
              </div>\
            </div>\
          </div>\
          <a class="btn btn-primary btn-sm nav-cta" href="https://my.cirkledevelopment.co.uk" target="_blank" rel="noopener">MyCirkle Login</a>\
          <div class="nav-actions">\
            <a class="nav-icon-btn" href="' + r("account") + '" title="Account" aria-label="Account">\
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/></svg>\
            </a>\
            <button class="nav-icon-btn" id="cartToggle" title="Shopping cart" aria-label="Shopping cart" type="button">\
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6"/></svg>\
              <span class="cart-badge" id="cartCount">0</span>\
            </button>\
            <div class="cart-popup" id="cartPopup" aria-hidden="true">\
              <div class="cart-popup-title">Your Basket</div>\
              <div class="cart-popup-items" id="cartPreviewItems"></div>\
              <a class="btn btn-primary btn-sm cart-popup-btn" href="' + r("checkout") + '">View Basket</a>\
            </div>\
          </div>\
          <button class="mobile-toggle" id="mobileToggle" aria-label="Menu">\
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>\
          </button>\
        </nav>\
      </div>\
    </header>';
  }

  /* --- Footer --- */
  var footerEl = document.getElementById("site-footer");
  if (footerEl) {
    footerEl.innerHTML = '\
    <footer class="site-footer">\
      <div class="container">\
        <div class="footer-grid">\
          <div>\
            <div class="footer-brand"><span class="logo-icon"><img src="' + logoUrl + '" alt="Cirkle logo" loading="lazy" decoding="async" /></span> Cirkle Development</div>\
            <p class="footer-about">Building immersive Roblox experiences, game systems, and developer tools for creators worldwide.</p>\
          </div>\
          <div class="footer-col">\
            <h4>MyCirkle</h4>\
            <a href="' + r("marketing-clients") + '">Marketing Clients</a>\
            <a href="' + r("legal/privacy-policy") + '">Privacy Policy</a>\
            <a href="' + r("legal/terms-of-service") + '">Terms of Service</a>\
          </div>\
          <div class="footer-col">\
            <h4>Company</h4>\
            <a href="https://allcareers.cirkledevelopment.co.uk/#company/Cirkle%20Development" target="_blank" rel="noopener">Careers</a>\
            <a href="' + r("contact") + '">Contact</a>\
          </div>\
          <div class="footer-col">\
            <h4>Products</h4>\
            <a href="' + r("products") + '">Product Store</a>\
            <a href="https://www.roblox.com/games/132122804601498/CD-Product-Hub" target="_blank" rel="noopener">Product Hub</a>\
          </div>\
          <div class="footer-col">\
            <h4>About</h4>\
            <a href="' + r("about-us") + '">About Us</a>\
            <a href="' + r("szimon-ai") + '">Szimon AI</a>\
          </div>\
        </div>\
        <div class="footer-bottom">\
          <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">\
            <span>&copy; ' + new Date().getFullYear() + ' Cirkle Development. All rights reserved.</span>\
            <a href="https://sentinel.cirkledevelopment.co.uk" target="_blank" rel="noopener" style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; background: linear-gradient(135deg, #6d28d9, #a855f7); border-radius: 20px; color: white; text-decoration: none; font-size: 0.85em; font-weight: 600;" title="Protected by Sentinel Security">🛡️ Sentinel Security</a>\
          </div>\
          <a href="' + r("admin-products") + '" class="admin-link" title="Admin Portal">⚙️ Admin</a>\
        </div>\
      </div>\
    </footer>';
  }

  /* --- Scroll: header background --- */
  var header = document.getElementById("mainHeader");
  if (header) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        header.classList.toggle("scrolled", window.scrollY > 40);
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* --- Mobile toggle --- */
  var toggleBtn = document.getElementById("mobileToggle");
  var navLinks = document.getElementById("navLinks");
  function closeMobileMenu() {
    if (!navLinks) return;
    navLinks.classList.remove("mobile-open");
    document.body.classList.remove("mobile-menu-open");
  }
  if (toggleBtn && navLinks) {
    toggleBtn.addEventListener("click", function () {
      var isOpen = navLinks.classList.toggle("mobile-open");
      document.body.classList.toggle("mobile-menu-open", isOpen);
    });

    navLinks.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMobileMenu);
    });

    navLinks.querySelectorAll(".nav-dropdown > button").forEach(function (button) {
      button.addEventListener("click", function (event) {
        if (!navLinks.classList.contains("mobile-open")) return;
        event.preventDefault();
        var parent = button.parentElement;
        var isOpen = parent.classList.contains("mobile-expanded");
        navLinks.querySelectorAll(".nav-dropdown").forEach(function (dd) {
          dd.classList.remove("mobile-expanded");
        });
        if (!isOpen) parent.classList.add("mobile-expanded");
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMobileMenu();
    });

    document.addEventListener("click", function (event) {
      if (!navLinks.classList.contains("mobile-open")) return;
      if (navLinks.contains(event.target) || toggleBtn.contains(event.target)) return;
      closeMobileMenu();
    });
  }

  var cartToggle = document.getElementById("cartToggle");
  var cartPopup = document.getElementById("cartPopup");
  var cartCount = document.getElementById("cartCount");
  var cartPreviewItems = document.getElementById("cartPreviewItems");

  function readCart() {
    try {
      var cart = JSON.parse(localStorage.getItem("cirkle_cart") || "[]");
      return Array.isArray(cart) ? cart : [];
    } catch (e) {
      return [];
    }
  }

  function renderCartPreview() {
    if (!cartCount || !cartPreviewItems) return;
    var cart = readCart();
    cartCount.textContent = String(cart.length);
    if (cart.length === 0) {
      cartPreviewItems.innerHTML = '<p class="cart-empty">Your basket is empty.</p>';
      return;
    }

    var top3 = cart.slice(0, 3);
    cartPreviewItems.innerHTML = top3.map(function (item) {
      var price = parseFloat(item.price || 0);
      var displayPrice = Number.isFinite(price) ? "€" + price.toFixed(2) : "€0.00";
      return '<div class="cart-preview-item"><span class="cart-item-title">' + item.title + '</span><span class="cart-item-price">' + displayPrice + '</span></div>';
    }).join("");
  }

  if (cartToggle && cartPopup) {
    renderCartPreview();

    cartToggle.addEventListener("click", function (event) {
      event.stopPropagation();
      cartPopup.classList.toggle("open");
      cartPopup.setAttribute("aria-hidden", cartPopup.classList.contains("open") ? "false" : "true");
      renderCartPreview();
    });

    document.addEventListener("click", function (event) {
      if (!cartPopup.contains(event.target) && !cartToggle.contains(event.target)) {
        cartPopup.classList.remove("open");
        cartPopup.setAttribute("aria-hidden", "true");
      }
    });

    window.addEventListener("storage", function (event) {
      if (event.key === "cirkle_cart") renderCartPreview();
    });
  }

  /* --- Scroll reveal --- */
  var reveals = document.querySelectorAll(".reveal");
  if (reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* --- Counter animation --- */
  document.querySelectorAll("[data-count]").forEach(function (el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          animateCounter(el, target);
          io2.unobserve(e.target);
        }
      });
    }, { threshold: 0.5 });
    io2.observe(el);
  });

  function animateCounter(el, target) {
    var start = 0;
    var duration = 1500;
    var startTime = null;
    function step(ts) {
      if (!startTime) startTime = ts;
      var progress = Math.min((ts - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target).toLocaleString();
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ========================================
     ANALYTICS TRACKER — page views, country
     ======================================== */
  (function trackView() {
    var AK = "cirkle_analytics_v2";
    try {
      var data = JSON.parse(localStorage.getItem(AK) || "null") || { totalViews: 0, dailyViews: {}, pages: {}, countries: {} };
      var today = new Date().toISOString().split("T")[0];
      var page = location.pathname.replace(/\/$/, "") || "/";

      data.totalViews = (data.totalViews || 0) + 1;
      data.dailyViews = data.dailyViews || {};
      data.dailyViews[today] = (data.dailyViews[today] || 0) + 1;
      data.pages = data.pages || {};
      data.pages[page] = (data.pages[page] || 0) + 1;

      localStorage.setItem(AK, JSON.stringify(data));

      /* Try to detect country (best-effort, non-blocking) */
      if (!sessionStorage.getItem("cirkle_geo_done")) {
        fetch("https://ipapi.co/json/", { mode: "cors" })
          .then(function (r) { return r.json(); })
          .then(function (geo) {
            if (geo && geo.country_name) {
              var d2 = JSON.parse(localStorage.getItem(AK) || "{}");
              d2.countries = d2.countries || {};
              d2.countries[geo.country_name] = (d2.countries[geo.country_name] || 0) + 1;
              localStorage.setItem(AK, JSON.stringify(d2));
            }
            sessionStorage.setItem("cirkle_geo_done", "1");
          })
          .catch(function () { sessionStorage.setItem("cirkle_geo_done", "1"); });
      }
    } catch (e) {}
  })();

})();
