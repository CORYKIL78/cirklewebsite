/* ============================================================
   ADMIN PORTAL — Login, Products, Blogs, Analytics
   Exposes window.CirkleAdmin for onclick handlers
   ============================================================ */
(function () {
  "use strict";

  var AUTH_KEY     = "cirkle_admin_auth_v2";
  var BLOGS_KEY    = "cirkle_blogs_v2";
  var ANALYTICS_KEY = "cirkle_analytics_v2";

  /* --- DOM ref helper --- */
  function $(id) { return document.getElementById(id); }

  /* ========================================
     AUTH — Lock / Unlock
     ======================================== */
  function isUnlocked() { return localStorage.getItem(AUTH_KEY) === "1"; }

  function unlock() {
    var pass = $("adminPass");
    var cfg  = window.CirkleConfig.load();
    if (!pass) return;

    if (pass.value === cfg.adminPassword) {
      localStorage.setItem(AUTH_KEY, "1");
      showDashboard();
    } else {
      var err = $("lockError");
      if (err) { err.style.display = "block"; }
      pass.value = "";
      pass.focus();
    }
  }

  function lock() {
    localStorage.removeItem(AUTH_KEY);
    location.reload();
  }

  function showDashboard() {
    var ls = $("lockScreen");
    var dash = $("adminDash");
    var lockBtn = $("lockBtn");
    if (ls) ls.style.display = "none";
    if (dash) dash.style.display = "block";
    if (lockBtn) lockBtn.style.display = "inline-flex";
    fillSettings();
    refreshOverview();
    refreshProducts();
    refreshBlogs();
    refreshAnalytics();
  }

  /* ========================================
     TABS
     ======================================== */
  function switchTab(tabName) {
    document.querySelectorAll(".admin-tab").forEach(function (t) {
      t.classList.toggle("active", t.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach(function (p) {
      p.classList.toggle("active", p.id === "tab-" + tabName);
    });
  }

  /* Tab click listeners */
  document.querySelectorAll(".admin-tab").forEach(function (tab) {
    tab.addEventListener("click", function () { switchTab(tab.dataset.tab); });
  });

  /* ========================================
     SETTINGS
     ======================================== */
  function fillSettings() {
    var cfg = window.CirkleConfig.load();
    var fields = ["brandName","heroTitle","heroTitleAccent","heroSub","payhipApiKey","payhipShopUrl","syncIntervalMinutes","adminPassword"];
    fields.forEach(function (f) {
      var el = $("cfg_" + f);
      if (el) el.value = cfg[f] || "";
    });
  }

  function saveSettings() {
    var cfg = window.CirkleConfig.load();
    var fields = ["brandName","heroTitle","heroTitleAccent","heroSub","payhipApiKey","payhipShopUrl","syncIntervalMinutes","adminPassword"];
    fields.forEach(function (f) {
      var el = $("cfg_" + f);
      if (el) cfg[f] = f === "syncIntervalMinutes" ? (Number(el.value) || 15) : el.value;
    });
    window.CirkleConfig.save(cfg);
    alert("Settings saved successfully.");
  }

  /* ========================================
     PRODUCT SYNC
     ======================================== */
  function log(msg, type) {
    var logEl = $("syncLog");
    if (!logEl) return;
    logEl.style.display = "block";
    var cls = type === "ok" ? "log-ok" : type === "err" ? "log-err" : type === "warn" ? "log-warn" : "";
    var time = new Date().toLocaleTimeString();
    logEl.innerHTML += '<div class="' + cls + '">[' + time + '] ' + msg + '</div>';
    logEl.scrollTop = logEl.scrollHeight;
  }

  async function syncNow() {
    var logEl = $("syncLog");
    if (logEl) { logEl.innerHTML = ""; logEl.style.display = "block"; }

    var statusEl = $("syncStatus");
    if (statusEl) statusEl.textContent = "Syncing...";

    log("Starting Payhip product sync...", "");
    var cfg = window.CirkleConfig.load();

    if (cfg.payhipApiKey) {
      log("API Key found: " + cfg.payhipApiKey.substring(0, 8) + "...", "");
    } else {
      log("No API key configured!", "err");
    }

    try {
      var cache = await window.CirkleProducts.sync(true);
      if (cache.products && cache.products.length > 0) {
        log("Success! Synced " + cache.products.length + " products.", "ok");
        cache.products.forEach(function (p) {
          log("  \u2714 " + p.title + " — " + p.price, "ok");
        });
      } else {
        log("Sync completed but no products returned.", "warn");
        log("This could mean the API key is invalid or CORS is blocking the request.", "warn");
        log("Try adding products manually using the JSON fallback below.", "warn");
      }

      if (statusEl) {
        statusEl.innerHTML = cache.lastSyncedAt
          ? '<span class="status-dot green"></span>' + cache.products.length + " products \u00b7 Synced " + new Date(cache.lastSyncedAt).toLocaleString()
          : '<span class="status-dot yellow"></span>No products found';
      }

      refreshProducts();
      refreshOverview();
    } catch (e) {
      log("Sync error: " + e.message, "err");
      if (statusEl) statusEl.innerHTML = '<span class="status-dot red"></span>Sync failed: ' + e.message;
    }
  }

  var autoSyncInterval = null;
  function autoSync() {
    var cfg = window.CirkleConfig.load();
    var mins = Math.max(1, cfg.syncIntervalMinutes || 15);

    if (autoSyncInterval) {
      clearInterval(autoSyncInterval);
      autoSyncInterval = null;
      log("Auto-sync disabled.", "warn");
      var ind = $("syncIndicator");
      if (ind) ind.textContent = "";
      return;
    }

    autoSyncInterval = setInterval(function () { syncNow(); }, mins * 60 * 1000);
    log("Auto-sync enabled every " + mins + " minutes.", "ok");
    var ind2 = $("syncIndicator");
    if (ind2) ind2.innerHTML = '<span class="status-dot green"></span>Auto-sync: ' + mins + 'min';

    /* Also sync immediately */
    syncNow();
  }

  function refreshProducts() {
    var cache = window.CirkleProducts.getCache();
    var tbody = $("productTableBody");
    var countEl = $("prodCount");

    if (countEl) countEl.textContent = cache.products.length;

    if (!tbody) return;

    if (!cache.products.length) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#5a7a9a">No products synced yet.</td></tr>';
      return;
    }

    tbody.innerHTML = cache.products.map(function (p) {
      var img = p.image
        ? '<img src="' + p.image + '" alt="' + p.title + '" />'
        : '<span style="color:#3a5070;font-size:.75rem">—</span>';
      return '<tr>' +
        '<td>' + img + '</td>' +
        '<td style="font-weight:600;color:#fff">' + p.title + '</td>' +
        '<td>' + (p.price || 'N/A') + '</td>' +
        '<td><a href="' + p.checkoutUrl + '" target="_blank" style="color:#00b4ff;font-size:.82rem">View \u2197</a></td>' +
      '</tr>';
    }).join("");
  }

  function saveManual() {
    var area = $("manualProducts");
    if (!area) return;
    try {
      var parsed = JSON.parse(area.value || "[]");
      if (!Array.isArray(parsed)) throw new Error("Must be an array");
      localStorage.setItem("cirkle_manual_products_v2", JSON.stringify(parsed));
      alert("Manual products saved (" + parsed.length + " items). Click Sync Now to cache them.");
    } catch (e) {
      alert("Invalid JSON: " + e.message);
    }
  }

  /* ========================================
     BLOGS — CRUD with localStorage
     ======================================== */
  function getBlogs() {
    try {
      var raw = localStorage.getItem(BLOGS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return [];
  }

  function saveBlogs(blogs) {
    localStorage.setItem(BLOGS_KEY, JSON.stringify(blogs));
  }

  function refreshBlogs() {
    var list = $("blogList");
    if (!list) return;

    var blogs = getBlogs();

    if (!blogs.length) {
      list.innerHTML = '<p style="color:#5a7a9a;font-size:.88rem;text-align:center;padding:20px 0">No blog posts yet. Click "New Post" to create one.</p>';
      return;
    }

    list.innerHTML = blogs.map(function (b) {
      var date = b.date ? new Date(b.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "No date";
      return '<div class="blog-item">' +
        '<div class="bi-info">' +
          '<div class="bi-title">' + escHtml(b.title) + '</div>' +
          '<div class="bi-meta">' + date + ' \u00b7 ' + (b.category || 'Uncategorized') + '</div>' +
        '</div>' +
        '<div class="bi-actions">' +
          '<button class="btn btn-ghost btn-sm" style="font-size:.75rem;padding:6px 10px" onclick="CirkleAdmin.editBlog(\'' + b.id + '\')">Edit</button>' +
          '<button class="btn btn-sm" style="background:#ff5c5c20;color:#ff5c5c;border:1px solid #ff5c5c40;font-size:.75rem;padding:6px 10px" onclick="CirkleAdmin.deleteBlog(\'' + b.id + '\')">Delete</button>' +
        '</div>' +
      '</div>';
    }).join("");
  }

  function showBlogForm() {
    var editor = $("blogEditor");
    if (editor) editor.style.display = "block";
    $("blogEditId").value = "";
    $("blogTitle").value = "";
    $("blogCategory").value = "Devlog";
    $("blogContent").value = "";
    $("blogEditorTitle").textContent = "New Blog Post";
    $("blogTitle").focus();
  }

  function hideBlogForm() {
    var editor = $("blogEditor");
    if (editor) editor.style.display = "none";
  }

  function saveBlog() {
    var title   = ($("blogTitle") || {}).value || "";
    var category = ($("blogCategory") || {}).value || "Devlog";
    var content = ($("blogContent") || {}).value || "";
    var editId  = ($("blogEditId") || {}).value || "";

    if (!title.trim()) { alert("Title is required."); return; }
    if (!content.trim()) { alert("Content is required."); return; }

    var blogs = getBlogs();

    if (editId) {
      /* Update existing */
      blogs = blogs.map(function (b) {
        if (b.id === editId) {
          return Object.assign({}, b, { title: title, category: category, content: content, updatedAt: new Date().toISOString() });
        }
        return b;
      });
    } else {
      /* Create new */
      blogs.unshift({
        id: "blog_" + Date.now(),
        title: title,
        category: category,
        content: content,
        date: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }

    saveBlogs(blogs);
    hideBlogForm();
    refreshBlogs();
    refreshOverview();
    alert(editId ? "Blog post updated." : "Blog post published!");
  }

  function editBlog(id) {
    var blogs = getBlogs();
    var blog = blogs.find(function (b) { return b.id === id; });
    if (!blog) return;

    $("blogEditId").value = blog.id;
    $("blogTitle").value = blog.title;
    $("blogCategory").value = blog.category || "Devlog";
    $("blogContent").value = blog.content || "";
    $("blogEditorTitle").textContent = "Edit Blog Post";

    var editor = $("blogEditor");
    if (editor) editor.style.display = "block";
    $("blogTitle").focus();
  }

  function deleteBlog(id) {
    if (!confirm("Delete this blog post? This cannot be undone.")) return;
    var blogs = getBlogs().filter(function (b) { return b.id !== id; });
    saveBlogs(blogs);
    refreshBlogs();
    refreshOverview();
  }

  function escHtml(s) {
    var d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  }

  /* ========================================
     ANALYTICS — Simple page view tracking
     ======================================== */
  function getAnalytics() {
    try {
      var raw = localStorage.getItem(ANALYTICS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { totalViews: 0, dailyViews: {}, pages: {}, countries: {} };
  }

  function saveAnalytics(data) {
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(data));
  }

  function refreshAnalytics() {
    var data = getAnalytics();
    var cache = window.CirkleProducts.getCache();
    var blogs = getBlogs();

    /* Stats */
    var totalEl = $("an-totalviews");
    if (totalEl) totalEl.textContent = (data.totalViews || 0).toLocaleString();

    var today = new Date().toISOString().split("T")[0];
    var todayEl = $("an-today");
    if (todayEl) todayEl.textContent = (data.dailyViews && data.dailyViews[today] || 0).toLocaleString();

    var prodEl = $("an-products");
    if (prodEl) prodEl.textContent = cache.products.length;

    var blogEl = $("an-blogs");
    if (blogEl) blogEl.textContent = blogs.length;

    /* 7-day chart */
    var chartEl = $("viewsChart");
    if (chartEl && data.dailyViews) {
      var days = [];
      for (var i = 6; i >= 0; i--) {
        var d = new Date();
        d.setDate(d.getDate() - i);
        var key = d.toISOString().split("T")[0];
        var label = d.toLocaleDateString("en-GB", { weekday: "short" });
        days.push({ key: key, label: label, count: data.dailyViews[key] || 0 });
      }
      var maxViews = Math.max.apply(null, days.map(function (d) { return d.count; })) || 1;
      chartEl.innerHTML = days.map(function (d) {
        var height = Math.max(4, (d.count / maxViews) * 100);
        return '<div class="bar-col">' +
          '<div style="font-size:.7rem;color:#6b8aaa">' + d.count + '</div>' +
          '<div class="bar" style="height:' + height + 'px"></div>' +
          '<div class="bar-label">' + d.label + '</div>' +
        '</div>';
      }).join("");
    }

    /* Top pages */
    var pagesEl = $("topPages");
    if (pagesEl && data.pages) {
      var pageArr = Object.keys(data.pages).map(function (p) {
        return { page: p, count: data.pages[p] };
      }).sort(function (a, b) { return b.count - a.count; }).slice(0, 10);

      if (pageArr.length) {
        pagesEl.innerHTML = pageArr.map(function (p) {
          return '<li><span>' + p.page + '</span><strong style="color:#fff">' + p.count + '</strong></li>';
        }).join("");
      }
    }

    /* Countries */
    var countryEl = $("countryList");
    if (countryEl && data.countries) {
      var countryArr = Object.keys(data.countries).map(function (c) {
        return { country: c, count: data.countries[c] };
      }).sort(function (a, b) { return b.count - a.count; }).slice(0, 15);

      if (countryArr.length) {
        countryEl.innerHTML = countryArr.map(function (c) {
          return '<li><span>' + c.country + '</span><strong style="color:#fff">' + c.count + '</strong></li>';
        }).join("");
      }
    }
  }

  function clearAnalytics() {
    if (!confirm("Clear all analytics data?")) return;
    localStorage.removeItem(ANALYTICS_KEY);
    refreshAnalytics();
    alert("Analytics cleared.");
  }

  /* ========================================
     OVERVIEW — Quick stats
     ======================================== */
  function refreshOverview() {
    var cache = window.CirkleProducts.getCache();
    var blogs = getBlogs();
    var analytics = getAnalytics();

    var pEl = $("ov-products");
    if (pEl) pEl.textContent = cache.products.length;

    var bEl = $("ov-blogs");
    if (bEl) bEl.textContent = blogs.length;

    var sEl = $("ov-sync");
    if (sEl) sEl.textContent = cache.lastSyncedAt ? new Date(cache.lastSyncedAt).toLocaleTimeString() : "--";

    var vEl = $("ov-visitors");
    if (vEl) vEl.textContent = (analytics.totalViews || 0).toLocaleString();

    var apiEl = $("ov-apikey");
    var cfg = window.CirkleConfig.load();
    if (apiEl && cfg.payhipApiKey) {
      apiEl.textContent = cfg.payhipApiKey.substring(0, 12) + "\u2026";
    }

    /* Load manual products into textarea */
    var manualArea = $("manualProducts");
    if (manualArea) {
      try {
        var m = localStorage.getItem("cirkle_manual_products_v2");
        if (m) manualArea.value = JSON.stringify(JSON.parse(m), null, 2);
      } catch (e) {}
    }
  }

  /* ========================================
     EXPOSE PUBLIC API
     ======================================== */
  window.CirkleAdmin = {
    unlock: unlock,
    lock: lock,
    switchTab: switchTab,
    saveSettings: saveSettings,
    syncNow: syncNow,
    autoSync: autoSync,
    saveManual: saveManual,
    showBlogForm: showBlogForm,
    hideBlogForm: hideBlogForm,
    saveBlog: saveBlog,
    editBlog: editBlog,
    deleteBlog: deleteBlog,
    clearAnalytics: clearAnalytics
  };

  /* ========================================
     INIT
     ======================================== */
  if (isUnlocked()) {
    showDashboard();
  }

})();
