/* ============================================================
   SITE SHELL - Injects header, footer, animations, scroll fx
   Loaded on every public page
   ============================================================ */
(function () {
  "use strict";

  /* Temporary purchase pause. Set to false to re-enable checkout. */
  window.CIRKLE_PURCHASES_PAUSED = true;
  var PAUSE_MESSAGE = "Purchases are temporarily paused while we update our payment system. We're sorry for the inconvenience and will be back shortly. Thank you for your patience.";

  /* --- Helpers --- */
  var depth = location.pathname.replace(/^\//, "").split("/").filter(Boolean).length;
  var prefix = depth <= 1 ? "" : "../".repeat(depth - 1);
  function r(p) { return prefix + p; }
  var logoUrl = "/assets/images/tlogo.png";

  var chevron = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6l4 4 4-4"/></svg>';

  /* --- Header --- */
  var headerEl = document.getElementById("site-header");
  if (headerEl) {
    headerEl.innerHTML = '\
    <header class="site-header" id="mainHeader">\
      <div id="announcementBanner" class="announcement-banner" style="display:none;background:linear-gradient(90deg,rgba(0,180,255,.1),rgba(0,100,200,.1));border-bottom:1px solid rgba(0,180,255,.2);padding:12px 20px;text-align:center;color:#00d4ff;font-size:.9rem;font-weight:600">\
        <span id="announcementText"></span>\
      </div>\
      <div class="container">\
        <nav class="nav-inner">\
          <a class="nav-brand" href="' + r("") + '">\
            <span class="logo-icon"><img src="' + logoUrl + '" alt="Cirkle Development" loading="eager" decoding="async" /></span> Cirkle Development\
          </a>\
          <div class="nav-links" id="navLinks">\
            <a href="/">Home</a>\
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
            <a href="' + r("products") + '">Our Products</a>\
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
                        <button class="theme-toggle" id="themeToggle" title="Toggle theme" aria-label="Toggle theme" type="button">\
                          <svg class="theme-toggle-icon" id="themeIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>\
                        </button>\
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
            <div class="footer-brand"><span class="logo-icon"><img src="' + logoUrl + '" alt="Cirkle Development" loading="lazy" decoding="async" /></span> Cirkle Development</div>\
            <p class="footer-about">Building immersive Roblox experiences, game systems, and developer tools for creators worldwide.</p>\
          </div>\
          <div class="footer-col">\
            <h4>MyCirkle</h4>\
            <a href="' + r("marketing-clients") + '">Marketing Clients</a>\
            <a href="' + r("legal/mycirkle-privacy.html") + '">Privacy Policy</a>\
            <a href="' + r("legal/mycirkle-terms.html") + '">Terms of Service</a>\
          </div>\
          <div class="footer-col">\
            <h4>Company</h4>\
            <a href="https://allcareers.cirkledevelopment.co.uk/#company/Cirkle%20Development" target="_blank" rel="noopener">Careers</a>\
            <a href="' + r("contact") + '">Contact</a>\
            <a href="' + r("legal/privacy-policy") + '?scope=account">Online Account Privacy Policy</a>\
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
            <a href="#" id="cookieSettingsLink" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:20px;border:1px solid rgba(255,255,255,.2);color:#cfe2f8;text-decoration:none;font-size:.85em" title="Manage cookie preferences">🍪 Cookie Settings</a>\
          </div>\
          <a href="' + r("admin") + '" class="admin-link" title="Admin Portal">⚙️ Admin</a>\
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

    // Listen for cart updates from product-sync.js (same-tab updates)
    window.addEventListener("cartUpdated", function (event) {
      renderCartPreview();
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
     COOKIE CONSENT + ANALYTICS TRACKER
     ======================================== */
  function hasAnalyticsConsent() {
    return localStorage.getItem("cirkle_cookie_consent_v1") === "accepted";
  }

  function getGaMeasurementId() {
    try {
      if (window.CirkleConfig && typeof window.CirkleConfig.load === "function") {
        var cfg = window.CirkleConfig.load() || {};
        if (cfg.gaMeasurementId) return String(cfg.gaMeasurementId).trim();
      }
    } catch (e) {}
    if (window.CIRKLE_GA_MEASUREMENT_ID) return String(window.CIRKLE_GA_MEASUREMENT_ID).trim();
    return "";
  }

  function loadGoogleAnalytics() {
    var measurementId = getGaMeasurementId();
    if (!measurementId || !/^G-[A-Z0-9]+$/i.test(measurementId)) return;
    if (window.__cirkleGaLoaded) return;
    window.__cirkleGaLoaded = true;

    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    function gtag(){ window.dataLayer.push(arguments); }
    window.gtag = window.gtag || gtag;
    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      anonymize_ip: true,
      page_path: location.pathname
    });
  }

  function setCookieConsent(value) {
    localStorage.setItem("cirkle_cookie_consent_v1", value);
    document.cookie = "cirkle_cookie_consent=" + value + "; Max-Age=" + (60 * 60 * 24 * 365) + "; Path=/; SameSite=Lax";
  }

  function showCookieBanner(forceOpen) {
    if (!forceOpen && localStorage.getItem("cirkle_cookie_consent_v1")) return;
    var existing = document.getElementById("cookieConsentBanner");
    if (existing) return;

    var banner = document.createElement("div");
    banner.id = "cookieConsentBanner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-live", "polite");
    banner.style.cssText = "position:fixed;left:16px;right:16px;bottom:16px;z-index:2000;max-width:760px;margin:0 auto;background:linear-gradient(180deg,rgba(8,20,40,.97),rgba(5,13,26,.98));border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:14px;box-shadow:0 18px 36px rgba(0,0,0,.4);";
    banner.innerHTML = '' +
      '<div style="display:flex;flex-direction:column;gap:10px">' +
      '<div style="color:#d6e7f7;font-weight:700">🍪 Cookie Notice</div>' +
      '<p style="margin:0;color:#9eb8d3;line-height:1.5">We use cookies/local storage to track website views and country-level analytics to improve our services. You can accept or decline analytics cookies.</p>' +
      '<button id="cookieExpandBtn" style="align-self:flex-start;padding:7px 12px;border:1px solid rgba(255,255,255,.2);border-radius:10px;background:rgba(255,255,255,.06);color:#d6e7f7;font-weight:700;cursor:pointer">Show what we collect</button>' +
      '<div id="cookieDetails" style="display:none;border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:10px;background:rgba(255,255,255,.03)">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
          '<div style="border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:8px;background:rgba(16,185,129,.06)">' +
            '<img src="' + r("assets/images/cookie1.jpg") + '" alt="Cookie 1 data" style="width:100%;height:auto;border-radius:8px;margin-bottom:8px" />' +
            '<div style="color:#d1fae5;font-weight:700;font-size:.9rem">Cookie 1: Website Analytics</div>' +
            '<p style="margin:4px 0 0;color:#9eb8d3;font-size:.85rem;line-height:1.4">We collect page views, page path, page title, and visit time.</p>' +
          '</div>' +
          '<div style="border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:8px;background:rgba(59,130,246,.08)">' +
            '<img src="' + r("assets/images/cookie2.jpg") + '" alt="Cookie 2 country data" style="width:100%;height:auto;border-radius:8px;margin-bottom:8px" />' +
            '<div style="color:#dbeafe;font-weight:700;font-size:.9rem">Cookie 2: Country Insights</div>' +
            '<p style="margin:4px 0 0;color:#9eb8d3;font-size:.85rem;line-height:1.4">We collect country-level visit counts (no precise address storage).</p>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button id="cookieAcceptBtn" style="padding:9px 14px;border:none;border-radius:10px;background:linear-gradient(135deg,#10b981,#059669);color:#fff;font-weight:700;cursor:pointer">Accept Cookies</button>' +
      '<button id="cookieDeclineBtn" style="padding:9px 14px;border:1px solid rgba(255,255,255,.2);border-radius:10px;background:rgba(255,255,255,.06);color:#d6e7f7;font-weight:700;cursor:pointer">Decline</button>' +
      '<a href="' + r("legal/privacy-policy") + '" style="padding:9px 14px;border:1px solid rgba(255,255,255,.2);border-radius:10px;color:#bfe2ff;text-decoration:none">Read Privacy Policy</a>' +
      '</div>' +
      '</div>';

    document.body.appendChild(banner);

    var acceptBtn = document.getElementById("cookieAcceptBtn");
    var declineBtn = document.getElementById("cookieDeclineBtn");
    var expandBtn = document.getElementById("cookieExpandBtn");
    var details = document.getElementById("cookieDetails");
    if (expandBtn && details) {
      expandBtn.addEventListener("click", function () {
        var open = details.style.display === "block";
        details.style.display = open ? "none" : "block";
        expandBtn.textContent = open ? "Show what we collect" : "Hide details";
      });
    }
    if (acceptBtn) {
      acceptBtn.addEventListener("click", function () {
        setCookieConsent("accepted");
        banner.remove();
        loadGoogleAnalytics();
        trackView();
      });
    }
    if (declineBtn) {
      declineBtn.addEventListener("click", function () {
        setCookieConsent("declined");
        banner.remove();
      });
    }
  }

  function trackView() {
    if (!hasAnalyticsConsent()) return;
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

      if (window.gtag) {
        window.gtag("event", "page_view", {
          page_path: page,
          page_title: document.title || "",
          page_location: location.href
        });
      }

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
  }

  var cookieSettingsLink = document.getElementById("cookieSettingsLink");
  if (cookieSettingsLink) {
    cookieSettingsLink.addEventListener("click", function (event) {
      event.preventDefault();
      showCookieBanner(true);
    });
  }

  showCookieBanner();
  if (hasAnalyticsConsent()) loadGoogleAnalytics();
  trackView();

})();

  /* ========================================
     THEME TOGGLE - dark/light mode with rotation
     ======================================== */
  (function initTheme() {
    var THEME_KEY = "cirkle_theme_v1";
    var themeToggle = document.getElementById("themeToggle");
    var themeIcon = document.getElementById("themeIcon");
    
    // Load saved theme or default to dark
    var savedTheme = localStorage.getItem(THEME_KEY) || "dark";
    if (savedTheme === "light") {
      document.body.classList.add("light-mode");
      updateIcon(true);
    }
    
    function updateIcon(isLight) {
      if (!themeIcon) return;
      if (isLight) {
        // Sun icon for light mode
        themeIcon.innerHTML = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/>';
      } else {
        // Moon icon for dark mode
        themeIcon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
      }
    }
    
    if (themeToggle) {
      themeToggle.addEventListener("click", function() {
        var isCurrentlyLight = document.body.classList.contains("light-mode");
        
        // Add rotation animation
        themeToggle.classList.add("rotating");
        
        setTimeout(function() {
          if (isCurrentlyLight) {
            document.body.classList.remove("light-mode");
            localStorage.setItem(THEME_KEY, "dark");
            updateIcon(false);
          } else {
            document.body.classList.add("light-mode");
            localStorage.setItem(THEME_KEY, "light");
            updateIcon(true);
          }
          
          setTimeout(function() {
            themeToggle.classList.remove("rotating");
          }, 500);
        }, 100);
      });
    }

    // ===== LOAD ANNOUNCEMENT BANNER =====
    if (window.CIRKLE_PURCHASES_PAUSED) {
      var pauseBanner = document.getElementById("announcementBanner");
      var pauseText = document.getElementById("announcementText");
      if (pauseBanner && pauseText) {
        pauseText.textContent = PAUSE_MESSAGE;
        pauseBanner.style.display = "block";
      }
    } else (function() {
      var apiUrl = (window.CirkleConfig && window.CirkleConfig.API_URL) || 'https://cirkle-products-api.marcusray.workers.dev';
      fetch(apiUrl + '/announcement')
        .then(function(res) { return res.json(); })
        .then(function(announcement) {
          if (announcement && announcement.text) {
            var banner = document.getElementById('announcementBanner');
            var text = document.getElementById('announcementText');
            if (banner && text) {
              text.textContent = announcement.text;
              banner.style.display = 'block';
            }
          }
        })
        .catch(function() {
          // Silently fail if announcement can't be loaded
        });
    })();
})();
